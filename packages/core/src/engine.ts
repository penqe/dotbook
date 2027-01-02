import type {
  CompiledBook,
  CompiledChapter,
  CompiledScene,
  Entity,
  EntityStage,
  InlineToken,
  LowerTierConfig,
  LowerTierModeOption,
  MapPin,
  Relation,
} from "./schema.js";

export interface ReadingProgress {
  /** Highest scene index reached in the active chapter (0-based). */
  maxSceneIndex: number;
  /** Entity IDs collected by tapping kenten marks. */
  collectedIds: string[];
  /** Surface forms actually encountered/tapped per entity ID (for alias collection). */
  discoveredSurfaces: Record<string, string[]>;
  /** Optional per-chapter highest scene indices for multi-chapter books. */
  maxSceneByChapter?: Record<string, number>;
}

export interface AliasCollectionEntry {
  label: string;
  discovered: boolean;
  isPrimary: boolean;
}

export interface ResolvedEntity {
  entity: Entity;
  collected: boolean;
  activeStage: EntityStage;
  discoveredSurfaces: string[];
  discoveredAliases: string[];
  /** Collectible calling names that actually appear as tappable kenten tokens. */
  aliasCollection: AliasCollectionEntry[];
  /** Additional declared aliases not appearing as tappable tokens in this book (informational). */
  extraAliases: string[];
  discoveredAliasCount: number;
  totalAliasCount: number;
}

export interface VisibleRelation {
  relation: Relation;
  fromIds: string[];
}

function sceneOrderMap(chapter: CompiledChapter): Map<string, number> {
  const map = new Map<string, number>();
  chapter.scenes.forEach((scene, idx) => {
    map.set(scene.id, idx);
  });
  return map;
}

function isSceneReached(
  sceneId: string,
  chapter: CompiledChapter,
  progress: ReadingProgress,
  book?: CompiledBook,
): boolean {
  const activeMap = sceneOrderMap(chapter);
  const activeIdx = activeMap.get(sceneId);
  const activeMax = Math.max(
    progress.maxSceneIndex,
    progress.maxSceneByChapter?.[chapter.chapter_id] ?? -1,
  );
  if (activeIdx !== undefined) {
    return activeIdx <= activeMax;
  }

  if (book && progress.maxSceneByChapter) {
    for (const ch of book.chapters) {
      const idx = ch.scenes.findIndex((s) => s.id === sceneId);
      if (idx !== -1) {
        const chMax = progress.maxSceneByChapter[ch.chapter_id];
        return chMax !== undefined && idx <= chMax;
      }
    }
  }

  return false;
}

/**
 * Resolves the active progressive stage and alias/calling-name collection
 * for an entity given the reader's progress.
 */
export function resolveEntity(
  entity: Entity,
  chapter: CompiledChapter,
  progress: ReadingProgress,
  book?: CompiledBook,
): ResolvedEntity {
  const collected = progress.collectedIds.includes(entity.id);

  let activeStage = entity.stages[0];
  for (const stage of entity.stages) {
    if (isSceneReached(stage.unlock_at, chapter, progress, book)) {
      activeStage = stage;
    }
  }

  const rawDiscovered = progress.discoveredSurfaces[entity.id] ?? [];
  const discoveredSurfaces =
    collected && rawDiscovered.length === 0 ? [entity.name] : rawDiscovered;
  const discoveredSet = new Set(discoveredSurfaces);

  const discoveredAliases = Array.from(
    new Set(discoveredSurfaces.filter((s) => s !== entity.name)),
  );

  // Build collectible pool strictly from obtainable kenten surfaces in the book
  // (plus any already-discovered surfaces) so 100% completion is always achievable.
  const obtainableLabels: string[] = [];
  const seenObtainable = new Set<string>();
  const addObtainable = (label: string) => {
    const trimmed = label.trim();
    if (!trimmed || seenObtainable.has(trimmed)) return;
    seenObtainable.add(trimmed);
    obtainableLabels.push(trimmed);
  };

  const bookSurfaces = book?.knownSurfaces?.[entity.id];
  if (bookSurfaces && bookSurfaces.length > 0) {
    for (const surface of bookSurfaces) addObtainable(surface);
  } else {
    addObtainable(entity.name);
    for (const alias of entity.aliases) addObtainable(alias);
  }
  for (const surface of discoveredSurfaces) addObtainable(surface);

  const aliasCollection: AliasCollectionEntry[] = obtainableLabels.map(
    (label) => ({
      label,
      discovered: discoveredSet.has(label),
      isPrimary: label === entity.name,
    }),
  );

  // Retain any non-occurring declared aliases as informational reference names
  const extraAliases: string[] = [];
  for (const alias of entity.aliases) {
    const trimmed = alias.trim();
    if (trimmed && !seenObtainable.has(trimmed)) {
      extraAliases.push(trimmed);
    }
  }

  const discoveredAliasCount = aliasCollection.filter(
    (entry) => entry.discovered,
  ).length;

  return {
    entity,
    collected,
    activeStage,
    discoveredSurfaces,
    discoveredAliases,
    aliasCollection,
    extraAliases,
    discoveredAliasCount,
    totalAliasCount: aliasCollection.length,
  };
}

/**
 * Returns genealogy/world relations whose unlock scene has been reached
 * AND whose endpoint entities have been collected by the reader.
 */
export function getVisibleRelations(
  book: CompiledBook,
  chapter: CompiledChapter,
  progress: ReadingProgress,
): VisibleRelation[] {
  const collectedSet = new Set(progress.collectedIds);

  return book.relations
    .map((relation) => ({
      relation,
      fromIds: Array.isArray(relation.from) ? relation.from : [relation.from],
    }))
    .filter(({ relation, fromIds }) => {
      if (!isSceneReached(relation.unlock_at, chapter, progress, book)) {
        return false;
      }
      const hasAnyFrom = fromIds.some((id) => collectedSet.has(id));
      const hasTo = collectedSet.has(relation.to);
      return hasAnyFrom && hasTo;
    });
}

/**
 * Returns map pins with their unlock/collected visibility state.
 */
export function getMapPinStates(
  book: CompiledBook,
  chapter: CompiledChapter,
  progress: ReadingProgress,
): Array<{
  pin: MapPin;
  entity: Entity;
  collected: boolean;
  reached: boolean;
}> {
  const collectedSet = new Set(progress.collectedIds);

  return book.map.pins
    .filter((pin) => Boolean(book.entities[pin.entity_id]))
    .map((pin) => ({
      pin,
      entity: book.entities[pin.entity_id],
      collected: collectedSet.has(pin.entity_id),
      reached: isSceneReached(pin.unlock_at, chapter, progress, book),
    }));
}

/**
 * Resolves the active lower-tier display mode for a book, falling back to the
 * book's configured default_mode (or first mode) if the preferred ID is missing.
 */
export function resolveLowerTierMode(
  config: LowerTierConfig,
  preferredModeId?: string,
): LowerTierModeOption {
  if (preferredModeId) {
    const match = config.modes.find((m) => m.id === preferredModeId);
    if (match) return match;
  }
  return (
    config.modes.find((m) => m.id === config.default_mode) ?? config.modes[0]
  );
}

/**
 * Extracts the compiled token stream for a scene given the active lower-tier mode.
 * Returns null when the mode is "off" or the scene has no text for that track.
 */
export function getLowerTierTokens(
  scene: CompiledScene,
  mode: LowerTierModeOption,
): InlineToken[] | null {
  if (mode.kind === "off" || mode.source === "none") {
    return null;
  }

  if (mode.track_key && scene.lowerTextTokens?.[mode.track_key]) {
    return scene.lowerTextTokens[mode.track_key];
  }

  const source =
    mode.source ??
    (mode.kind === "commentary"
      ? "commentary"
      : mode.id === "reading"
        ? "original_reading"
        : "original");

  switch (source) {
    case "original_reading":
      return scene.readingTokens ?? scene.originalTokens ?? null;
    case "original":
      return scene.originalTokens ?? scene.readingTokens ?? null;
    case "commentary":
      return scene.commentaryTokens ?? scene.lowerTextTokens?.commentary ?? null;
    default:
      return null;
  }
}
