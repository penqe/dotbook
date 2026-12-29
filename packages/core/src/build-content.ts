import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import {
  BookMetaSchema,
  ChapterSchema,
  EntitiesFileSchema,
  MapCoordsSchema,
  RelationsFileSchema,
  type CompiledBook,
  type CompiledChapter,
  type Entity,
} from "./schema.js";
import { extractEntityIds, parseKentenText } from "./parser.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");
const contentsDir = path.join(repoRoot, "contents");
const outputDir = path.join(repoRoot, "app/src/generated");

async function readYaml<T>(filePath: string): Promise<T> {
  const raw = await fs.readFile(filePath, "utf8");
  return YAML.parse(raw) as T;
}

async function readJson<T>(filePath: string): Promise<T> {
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw) as T;
}

async function compileBook(bookDir: string): Promise<CompiledBook> {
  const metaRaw = await readYaml(path.join(bookDir, "book.yaml"));
  const meta = BookMetaSchema.parse(metaRaw);

  const entitiesRaw = await readYaml(path.join(bookDir, "entities.yaml"));
  const { entities: entityList } = EntitiesFileSchema.parse(entitiesRaw);

  const entities: Record<string, Entity> = {};
  const entityOrder: string[] = [];
  for (const entity of entityList) {
    if (entities[entity.id]) {
      throw new Error(`Duplicate entity ID: ${entity.id}`);
    }
    entities[entity.id] = entity;
    entityOrder.push(entity.id);
  }

  const relationsRaw = await readYaml(path.join(bookDir, "relations.yaml"));
  const { relations } = RelationsFileSchema.parse(relationsRaw);

  const mapRaw = await readJson(path.join(bookDir, "map-coords.json"));
  const map = MapCoordsSchema.parse(mapRaw);

  const chapters: CompiledChapter[] = [];
  const validSceneIds = new Set<string>();

  for (const chapterFile of meta.chapters) {
    const chapterRaw = await readYaml(path.join(bookDir, chapterFile));
    const chapter = ChapterSchema.parse(chapterRaw);

    const chapterCollectibleSet = new Set<string>();
    const chapterCollectibles: string[] = [];

    const compiledScenes = chapter.scenes.map((scene) => {
      validSceneIds.add(scene.id);
      const modernTokens = parseKentenText(scene.modern);
      const originalTokens = parseKentenText(scene.original);
      const readingTokens = scene.original_reading
        ? parseKentenText(scene.original_reading)
        : undefined;
      const sceneEntityIds = extractEntityIds([
        ...modernTokens,
        ...originalTokens,
        ...(readingTokens ?? []),
      ]);

      for (const entityId of sceneEntityIds) {
        if (!entities[entityId]) {
          throw new Error(
            `Unknown entity "${entityId}" referenced in ${chapterFile} (${scene.id})`,
          );
        }
        if (!chapterCollectibleSet.has(entityId)) {
          chapterCollectibleSet.add(entityId);
          chapterCollectibles.push(entityId);
        }
      }

      return {
        ...scene,
        modernTokens,
        originalTokens,
        readingTokens,
        entityIds: sceneEntityIds,
      };
    });

    chapters.push({
      ...chapter,
      scenes: compiledScenes,
      collectibleEntityIds: chapterCollectibles,
    });
  }

  // Referential integrity checks for relations and map pins
  for (const rel of relations) {
    const fromIds = Array.isArray(rel.from) ? rel.from : [rel.from];
    for (const id of fromIds) {
      if (!entities[id]) {
        throw new Error(`Relation "${rel.id}" references unknown source entity "${id}"`);
      }
    }
    if (!entities[rel.to]) {
      throw new Error(`Relation "${rel.id}" references unknown target entity "${rel.to}"`);
    }
    if (!validSceneIds.has(rel.unlock_at)) {
      throw new Error(`Relation "${rel.id}" references unknown scene "${rel.unlock_at}"`);
    }
  }

  for (const pin of map.pins) {
    if (!entities[pin.entity_id]) {
      throw new Error(`Map pin references unknown entity "${pin.entity_id}"`);
    }
    if (!validSceneIds.has(pin.unlock_at)) {
      throw new Error(`Map pin for "${pin.entity_id}" references unknown scene "${pin.unlock_at}"`);
    }
  }

  return {
    meta,
    chapters,
    entities,
    entityOrder,
    relations,
    map,
  };
}

async function main() {
  await fs.mkdir(outputDir, { recursive: true });
  const entries = await fs.readdir(contentsDir, { withFileTypes: true });
  const bookDirs = entries.filter((entry) => entry.isDirectory());

  for (const dir of bookDirs) {
    const fullDir = path.join(contentsDir, dir.name);
    const compiled = await compileBook(fullDir);
    const outPath = path.join(outputDir, `${compiled.meta.book_id}.json`);
    await fs.writeFile(outPath, JSON.stringify(compiled, null, 2), "utf8");
    console.log(
      `[dotbook] Compiled ${compiled.meta.book_id}: ${compiled.chapters.length} chapter(s), ${compiled.entityOrder.length} entities, ${compiled.relations.length} relations, ${compiled.map.pins.length} map pins -> ${path.relative(repoRoot, outPath)}`,
    );
  }
}

main().catch((error) => {
  console.error("[dotbook] Content build failed:", error);
  process.exit(1);
});
