import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { compileBook } from "../packages/core/src/build-content.ts";
import { BOOK_STAGE_PLUGINS } from "../app/src/stage/books/registry.ts";
import { ISO_SPRITES } from "../app/src/stage/isoSprites.ts";
import {
  ENTITY_TO_SPRITE,
  SPRITE_TO_ENTITY,
} from "../app/src/stage/spriteRegistry.ts";
import { ENTITY_SPECIMENS } from "../app/src/stage/specimenRenderer.ts";
import {
  hasRegisteredStage,
  resolveBlockStage,
} from "../app/src/stage/stageEngine.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const contentsDir = path.join(repoRoot, "contents");

async function discoverBookDirs(): Promise<string[]> {
  const entries = await fs.readdir(contentsDir, { withFileTypes: true });
  const dirs: string[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(contentsDir, entry.name);
    try {
      await fs.access(path.join(candidate, "book.yaml"));
      dirs.push(candidate);
    } catch {
      // Skip non-book folders
    }
  }
  return dirs.sort();
}

test("BOOK_STAGE_PLUGINS registers unique per-book stage plugins", () => {
  const seenIds = new Set<string>();
  for (const plugin of BOOK_STAGE_PLUGINS) {
    assert.ok(
      !seenIds.has(plugin.bookId),
      `Duplicate BookStagePlugin registered for "${plugin.bookId}"`,
    );
    seenIds.add(plugin.bookId);
    assert.ok(
      Object.keys(plugin.stages).length > 0,
      `BookStagePlugin "${plugin.bookId}" must register at least one stage`,
    );
  }
  assert.ok(BOOK_STAGE_PLUGINS.length >= 2);
});

test("spriteRegistry maps 1-to-1 with ISO_SPRITES and ENTITY_SPECIMENS", () => {
  for (const [entityId, spriteId] of Object.entries(ENTITY_TO_SPRITE)) {
    assert.ok(
      ISO_SPRITES[spriteId],
      `ENTITY_TO_SPRITE["${entityId}"] -> "${spriteId}" is missing from ISO_SPRITES`,
    );
    assert.equal(
      SPRITE_TO_ENTITY[spriteId],
      entityId,
      `SPRITE_TO_ENTITY["${spriteId}"] must reverse-map to "${entityId}"`,
    );

    const specimen = ENTITY_SPECIMENS[entityId];
    assert.ok(
      specimen && specimen.kind === "character",
      `ENTITY_SPECIMENS["${entityId}"] must be a character diorama specimen`,
    );
    assert.equal(
      specimen.spriteId,
      spriteId,
      `ENTITY_SPECIMENS["${entityId}"].spriteId must equal BitmapView sprite "${spriteId}"`,
    );
  }
});

test("all books' BitmapView stages match scene YAML cast, prose, alt text, and LORE specimens", async () => {
  const bookDirs = await discoverBookDirs();
  assert.ok(bookDirs.length >= 2, "Expected at least 2 books in contents/");

  for (const bookDir of bookDirs) {
    const book = await compileBook(bookDir);
    const bookLabel = book.meta.book_id;

    // Pre-collect place names to strip before scanning alt text for stray character names
    const placeNames = Object.values(book.entities)
      .filter((e) => e.roles.includes("place"))
      .flatMap((e) => [e.name, ...e.aliases])
      .sort((a, b) => b.length - a.length);

    const actorCapableEntities = Object.values(book.entities).filter((e) =>
      Boolean(ENTITY_TO_SPRITE[e.id]),
    );

    for (const chapter of book.chapters) {
      for (const scene of chapter.scenes) {
        const sceneRef = `${bookLabel}/${chapter.chapter_id}/${scene.id}`;

        // 1. Stage must resolve without silent fallback
        if (!scene.art.stage) {
          assert.ok(
            scene.art.choreography && hasRegisteredStage(scene.art.choreography),
            `${sceneRef}: art.choreography "${scene.art.choreography ?? ""}" is not registered in STAGE_REGISTRY`,
          );
        }
        const stage = resolveBlockStage(
          scene.art.choreography ?? "",
          scene.art.stage,
        );

        // 2. Every stage actor must resolve cleanly to a valid sprite + entity in this book
        const stageActorEntityIds: string[] = [];
        for (const actor of stage.actors) {
          assert.ok(
            ISO_SPRITES[actor.sprite],
            `${sceneRef}: stage actor sprite "${actor.sprite}" is missing from ISO_SPRITES`,
          );

          const resolvedEntityId =
            actor.entityId ?? SPRITE_TO_ENTITY[actor.sprite];
          assert.ok(
            resolvedEntityId,
            `${sceneRef}: stage actor sprite "${actor.sprite}" has no entityId or spriteRegistry mapping`,
          );
          assert.ok(
            book.entities[resolvedEntityId],
            `${sceneRef}: stage actor entity "${resolvedEntityId}" does not exist in ${bookLabel}/entities.yaml`,
          );
          assert.equal(
            ENTITY_TO_SPRITE[resolvedEntityId],
            actor.sprite,
            `${sceneRef}: stage actor sprite "${actor.sprite}" conflicts with ENTITY_TO_SPRITE["${resolvedEntityId}"]`,
          );

          stageActorEntityIds.push(resolvedEntityId);
        }

        const stageCastSet = new Set(stageActorEntityIds);

        // 3. Scene YAML must declare art.cast and match stage actors 1-to-1
        assert.ok(
          Array.isArray(scene.art.cast),
          `${sceneRef}: scene.art.cast must be declared to lock storyboard cast against BitmapView`,
        );
        const declaredCastSet = new Set(scene.art.cast);
        assert.deepEqual(
          [...stageCastSet].sort(),
          [...declaredCastSet].sort(),
          `${sceneRef}: BitmapView actors [${[...stageCastSet].sort().join(", ")}] do not match scene.art.cast [${[...declaredCastSet].sort().join(", ")}]`,
        );

        // 4. Narrative grounding: when modern prose tags actor-capable characters,
        //    every actor on stage must actually appear in modern prose
        const modernActorIds = new Set(
          scene.modernTokens
            .filter((tok) => tok.type === "kenten")
            .map((tok) => tok.entityId)
            .filter((id) => Boolean(ENTITY_TO_SPRITE[id])),
        );
        if (modernActorIds.size > 0) {
          for (const actorEntityId of stageCastSet) {
            assert.ok(
              modernActorIds.has(actorEntityId),
              `${sceneRef}: stage actor "${actorEntityId}" is not mentioned in scene.modern (tagged characters: [${[...modernActorIds].join(", ")}])`,
            );
          }
        }

        // 5. Alt-text coherence: art.alt must not mention an actor-capable character
        //    who is absent from stage/art.cast (after ignoring place names like "カテリーナの館")
        let scrubbedAlt = scene.art.alt;
        for (const placeName of placeNames) {
          if (placeName.length >= 2) {
            scrubbedAlt = scrubbedAlt.split(placeName).join(" ");
          }
        }
        for (const entity of actorCapableEntities) {
          if (declaredCastSet.has(entity.id)) continue;
          const names = [entity.name, ...entity.aliases].filter(
            (n) => n.length >= 2,
          );
          const strayMention = names.find((name) => scrubbedAlt.includes(name));
          assert.equal(
            strayMention,
            undefined,
            `${sceneRef}: art.alt mentions "${strayMention}" (${entity.id}), who is NOT in art.cast [${[...declaredCastSet].join(", ")}]`,
          );
        }
      }
    }
  }
});
