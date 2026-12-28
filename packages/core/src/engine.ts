import type {
  CompiledBook,
  CompiledChapter,
  Entity,
  EntityStage,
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
}

export interface ResolvedEntity {
  entity: Entity;
  collected: boolean;
  activeStage: EntityStage;
  discoveredAliases: string[];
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

/**
 * Resolves the active progressive stage for an entity given the reader's progress.
 */
export function resolveEntity(
  entity: Entity,
  chapter: CompiledChapter,
  progress: ReadingProgress,
): ResolvedEntity {
  const orderMap = sceneOrderMap(chapter);
  const collected = progress.collectedIds.includes(entity.id);

  let activeStage = entity.stages[0];
  for (const stage of entity.stages) {
    const unlockIdx = orderMap.get(stage.unlock_at);
    if (unlockIdx !== undefined && unlockIdx <= progress.maxSceneIndex) {
      activeStage = stage;
    }
  }

  const discoveredSurfaces = progress.discoveredSurfaces[entity.id] ?? [];
  const discoveredAliases = Array.from(
    new Set([...discoveredSurfaces.filter((s) => s !== entity.name)]),
  );

  return {
    entity,
    collected,
    activeStage,
    discoveredAliases,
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
  const orderMap = sceneOrderMap(chapter);
  const collectedSet = new Set(progress.collectedIds);

  return book.relations
    .map((relation) => ({
      relation,
      fromIds: Array.isArray(relation.from) ? relation.from : [relation.from],
    }))
    .filter(({ relation, fromIds }) => {
      const unlockIdx = orderMap.get(relation.unlock_at);
      if (unlockIdx === undefined || unlockIdx > progress.maxSceneIndex) {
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
  const orderMap = sceneOrderMap(chapter);
  const collectedSet = new Set(progress.collectedIds);

  return book.map.pins
    .filter((pin) => Boolean(book.entities[pin.entity_id]))
    .map((pin) => {
      const unlockIdx = orderMap.get(pin.unlock_at) ?? Infinity;
      return {
        pin,
        entity: book.entities[pin.entity_id],
        collected: collectedSet.has(pin.entity_id),
        reached: unlockIdx <= progress.maxSceneIndex,
      };
    });
}
