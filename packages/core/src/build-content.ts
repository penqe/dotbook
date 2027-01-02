import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import YAML from "yaml";
import {
  BookMetaSchema,
  ChapterSchema,
  EntitiesFileSchema,
  GraphLayoutSchema,
  MapCoordsSchema,
  RelationsFileSchema,
  type BookManifest,
  type BookManifestEntry,
  type BookMeta,
  type CompiledBook,
  type CompiledChapter,
  type Entity,
  type GraphLayout,
  type InlineToken,
  type LowerTierConfig,
  type LowerTierModeOption,
} from "./schema.js";
import { extractEntityIds, parseKentenText } from "./parser.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");
const defaultContentsDir = path.join(repoRoot, "contents");
const defaultOutputDir = path.join(repoRoot, "app/src/generated");

async function readYaml<T>(filePath: string): Promise<T> {
  const raw = await fs.readFile(filePath, "utf8");
  return YAML.parse(raw) as T;
}

async function readJson<T>(filePath: string): Promise<T> {
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw) as T;
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function inferLowerTierConfig(
  meta: BookMeta,
  chapters: CompiledChapter[],
): LowerTierConfig {
  if (meta.lower_tier) {
    const hasDefault = meta.lower_tier.modes.some(
      (mode) => mode.id === meta.lower_tier?.default_mode,
    );
    if (!hasDefault) {
      throw new Error(
        `Book "${meta.book_id}" lower_tier.default_mode "${meta.lower_tier.default_mode}" does not match any declared mode`,
      );
    }
    return meta.lower_tier;
  }

  let hasReading = false;
  let hasOriginal = false;
  let hasCommentary = false;

  for (const ch of chapters) {
    for (const scene of ch.scenes) {
      if (scene.readingTokens?.length) hasReading = true;
      if (scene.originalTokens?.length) hasOriginal = true;
      if (scene.commentaryTokens?.length) hasCommentary = true;
    }
  }

  const modes: LowerTierModeOption[] = [];
  if (hasReading) {
    modes.push({
      id: "reading",
      label: "書き下し",
      kind: "parallel",
      source: "original_reading",
      style: "classic",
    });
  }
  if (hasOriginal) {
    modes.push({
      id: "kanbun",
      label: "原文",
      kind: "parallel",
      source: "original",
      style: "classic",
    });
  }
  if (hasCommentary) {
    modes.push({
      id: "commentary",
      label: "解説・心理メモ",
      kind: "commentary",
      source: "commentary",
      style: "note",
    });
  }
  modes.push({
    id: "off",
    label: "1段集中",
    kind: "off",
    source: "none",
  });

  return {
    label:
      hasReading || hasOriginal
        ? `${meta.title}（下段）の表示`
        : "下段テキストの表示",
    default_mode: modes[0].id,
    modes,
  };
}

function recordSurfaces(
  tokens: InlineToken[],
  knownSurfaces: Record<string, string[]>,
) {
  for (const token of tokens) {
    if (token.type !== "kenten") continue;
    const list = knownSurfaces[token.entityId] ?? [];
    if (!list.includes(token.surface)) {
      list.push(token.surface);
      knownSurfaces[token.entityId] = list;
    }
  }
}

export async function compileBook(bookDir: string): Promise<CompiledBook> {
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

  const graphLayoutPath = path.join(bookDir, "graph-layout.json");
  let graphLayout: GraphLayout | undefined;
  if (await fileExists(graphLayoutPath)) {
    const graphLayoutRaw = await readJson(graphLayoutPath);
    graphLayout = GraphLayoutSchema.parse(graphLayoutRaw);
  }

  const chapters: CompiledChapter[] = [];
  const validSceneIds = new Set<string>();
  const bookCollectibleSet = new Set<string>();
  const bookCollectibles: string[] = [];
  const knownSurfaces: Record<string, string[]> = {};

  for (const chapterFile of meta.chapters) {
    const chapterRaw = await readYaml(path.join(bookDir, chapterFile));
    const chapter = ChapterSchema.parse(chapterRaw);

    const chapterCollectibleSet = new Set<string>();
    const chapterCollectibles: string[] = [];

    const compiledScenes = chapter.scenes.map((scene) => {
      validSceneIds.add(scene.id);
      const modernTokens = parseKentenText(scene.modern);
      const originalTokens = scene.original
        ? parseKentenText(scene.original)
        : undefined;
      const readingTokens = scene.original_reading
        ? parseKentenText(scene.original_reading)
        : undefined;
      const commentaryTokens = scene.commentary
        ? parseKentenText(scene.commentary)
        : undefined;

      let lowerTextTokens: Record<string, InlineToken[]> | undefined;
      const extraLowerTokenFlat: InlineToken[] = [];
      if (scene.lower_texts) {
        lowerTextTokens = {};
        for (const [key, text] of Object.entries(scene.lower_texts)) {
          const parsed = parseKentenText(text);
          lowerTextTokens[key] = parsed;
          extraLowerTokenFlat.push(...parsed);
        }
      }

      const allSceneTokens: InlineToken[] = [
        ...modernTokens,
        ...(originalTokens ?? []),
        ...(readingTokens ?? []),
        ...(commentaryTokens ?? []),
        ...extraLowerTokenFlat,
      ];
      recordSurfaces(allSceneTokens, knownSurfaces);

      const sceneEntityIds = extractEntityIds(allSceneTokens);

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
        if (!bookCollectibleSet.has(entityId)) {
          bookCollectibleSet.add(entityId);
          bookCollectibles.push(entityId);
        }
      }

      if (scene.art.cast) {
        const seenCast = new Set<string>();
        for (const castId of scene.art.cast) {
          if (seenCast.has(castId)) {
            throw new Error(
              `Duplicate cast entity "${castId}" in ${chapterFile} (${scene.id})`,
            );
          }
          seenCast.add(castId);
          const castEntity = entities[castId];
          if (!castEntity) {
            throw new Error(
              `Unknown cast entity "${castId}" in ${chapterFile} (${scene.id})`,
            );
          }
          const isActorRole = castEntity.roles.some(
            (role) => role === "person" || role === "deity" || role === "creature",
          );
          if (!isActorRole) {
            throw new Error(
              `Cast entity "${castId}" in ${chapterFile} (${scene.id}) must have a person, deity, or creature role`,
            );
          }
        }
      }

      if (scene.art.setting) {
        const settingEntity = entities[scene.art.setting];
        if (!settingEntity) {
          throw new Error(
            `Unknown setting entity "${scene.art.setting}" in ${chapterFile} (${scene.id})`,
          );
        }
        if (!settingEntity.roles.includes("place")) {
          throw new Error(
            `Setting entity "${scene.art.setting}" in ${chapterFile} (${scene.id}) must have the "place" role`,
          );
        }
      }

      return {
        ...scene,
        modernTokens,
        originalTokens,
        readingTokens,
        commentaryTokens,
        lowerTextTokens,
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
        throw new Error(
          `Relation "${rel.id}" references unknown source entity "${id}"`,
        );
      }
    }
    if (!entities[rel.to]) {
      throw new Error(
        `Relation "${rel.id}" references unknown target entity "${rel.to}"`,
      );
    }
    if (!validSceneIds.has(rel.unlock_at)) {
      throw new Error(
        `Relation "${rel.id}" references unknown scene "${rel.unlock_at}"`,
      );
    }
  }

  for (const pin of map.pins) {
    if (!entities[pin.entity_id]) {
      throw new Error(`Map pin references unknown entity "${pin.entity_id}"`);
    }
    if (!validSceneIds.has(pin.unlock_at)) {
      throw new Error(
        `Map pin for "${pin.entity_id}" references unknown scene "${pin.unlock_at}"`,
      );
    }
  }

  if (graphLayout) {
    for (const entityId of Object.keys(graphLayout.nodes)) {
      if (!entities[entityId]) {
        throw new Error(
          `Graph layout references unknown entity "${entityId}"`,
        );
      }
    }
  }

  const lowerTier = inferLowerTierConfig(meta, chapters);

  return {
    meta: {
      ...meta,
      lower_tier: lowerTier,
    },
    chapters,
    entities,
    entityOrder,
    relations,
    graphLayout,
    map,
    collectibleEntityIds: bookCollectibles,
    knownSurfaces,
  };
}

function buildManifestEntry(compiled: CompiledBook): BookManifestEntry {
  const totalScenes = compiled.chapters.reduce(
    (sum, ch) => sum + ch.scenes.length,
    0,
  );
  return {
    book_id: compiled.meta.book_id,
    series: compiled.meta.series,
    title: compiled.meta.title,
    subtitle: compiled.meta.subtitle,
    tagline: compiled.meta.tagline,
    author: compiled.meta.author,
    era: compiled.meta.era,
    accent_color: compiled.meta.accent_color,
    order: compiled.meta.order,
    lower_tier: compiled.meta.lower_tier,
    mapTheme: compiled.map.theme,
    mapTitle: compiled.map.title,
    chapterCount: compiled.chapters.length,
    totalScenes,
    totalCollectibles: compiled.collectibleEntityIds.length,
    chapters: compiled.chapters.map((ch) => ({
      chapter_id: ch.chapter_id,
      number: ch.number,
      title: ch.title,
      subtitle: ch.subtitle,
      estimated_minutes: ch.estimated_minutes,
      sceneCount: ch.scenes.length,
      collectibleCount: ch.collectibleEntityIds.length,
    })),
    dataFile: `./${compiled.meta.book_id}.json`,
  };
}

function generateLibraryModule(books: CompiledBook[]): string {
  const loaderEntries = books
    .map(
      (b) =>
        `  ${JSON.stringify(b.meta.book_id)}: () =>\n    import(${JSON.stringify(`./${b.meta.book_id}.json`)}).then((m) => m.default as unknown as CompiledBook),`,
    )
    .join("\n");

  return [
    "// Auto-generated by @dotbook/core build-content.ts. Do not edit manually.",
    'import type { BookManifest, CompiledBook } from "@dotbook/core";',
    'import manifestJson from "./manifest.json";',
    "",
    "export const BOOK_MANIFEST = manifestJson as unknown as BookManifest;",
    "",
    "export const BOOK_LOADERS: Record<string, () => Promise<CompiledBook>> = {",
    loaderEntries,
    "};",
    "",
  ].join("\n");
}

export async function buildContent(
  contentsDir: string = defaultContentsDir,
  outputDir: string = defaultOutputDir,
): Promise<{ books: CompiledBook[]; manifest: BookManifest }> {
  await fs.mkdir(outputDir, { recursive: true });
  const entries = await fs.readdir(contentsDir, { withFileTypes: true });
  const candidateDirs = entries.filter(
    (entry) => entry.isDirectory() && !entry.name.startsWith("."),
  );

  const compiledBooks: CompiledBook[] = [];
  const seenBookIds = new Set<string>();

  for (const dir of candidateDirs) {
    const fullDir = path.join(contentsDir, dir.name);
    if (!(await fileExists(path.join(fullDir, "book.yaml")))) {
      continue;
    }
    const compiled = await compileBook(fullDir);
    if (seenBookIds.has(compiled.meta.book_id)) {
      throw new Error(`Duplicate book_id "${compiled.meta.book_id}" found in contents/`);
    }
    seenBookIds.add(compiled.meta.book_id);
    compiledBooks.push(compiled);
  }

  compiledBooks.sort((a, b) => {
    const orderDiff =
      (a.meta.order ?? Number.MAX_SAFE_INTEGER) -
      (b.meta.order ?? Number.MAX_SAFE_INTEGER);
    if (orderDiff !== 0) return orderDiff;
    return a.meta.book_id.localeCompare(b.meta.book_id);
  });

  // Remove stale compiled book JSON files
  const existingFiles = await fs.readdir(outputDir);
  const expectedFiles = new Set([
    "manifest.json",
    "library.ts",
    ...compiledBooks.map((b) => `${b.meta.book_id}.json`),
  ]);
  for (const file of existingFiles) {
    if (file.endsWith(".json") && !expectedFiles.has(file)) {
      await fs.unlink(path.join(outputDir, file));
    }
  }

  for (const compiled of compiledBooks) {
    const outPath = path.join(outputDir, `${compiled.meta.book_id}.json`);
    await fs.writeFile(outPath, JSON.stringify(compiled, null, 2), "utf8");
    console.log(
      `[dotbook] Compiled ${compiled.meta.book_id}: ${compiled.chapters.length} chapter(s), ${compiled.entityOrder.length} entities, ${compiled.relations.length} relations, ${compiled.map.pins.length} map pins -> ${path.relative(repoRoot, outPath)}`,
    );
  }

  const manifest: BookManifest = {
    generatedAt: new Date().toISOString(),
    books: compiledBooks.map(buildManifestEntry),
  };

  const manifestPath = path.join(outputDir, "manifest.json");
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");

  const libraryPath = path.join(outputDir, "library.ts");
  await fs.writeFile(libraryPath, generateLibraryModule(compiledBooks), "utf8");

  console.log(
    `[dotbook] Generated manifest (${manifest.books.length} book(s)) -> ${path.relative(repoRoot, manifestPath)}`,
  );

  return { books: compiledBooks, manifest };
}

const isCliEntry =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCliEntry) {
  buildContent().catch((error) => {
    console.error("[dotbook] Content build failed:", error);
    process.exit(1);
  });
}
