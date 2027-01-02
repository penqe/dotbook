import { useCallback, useMemo, useState } from "react";
import type {
  CompiledBook,
  CompiledChapter,
  ReadingProgress,
} from "@dotbook/core";
import { resolveEntity } from "@dotbook/core";
import type { BookProgressState } from "../lib/storage";

export interface LoreModalState {
  entityId: string;
  isNew: boolean;
  isNewAlias: boolean;
  surface: string | null;
}

interface UseLoreCollectionOptions {
  activeBook: CompiledBook | null;
  chapter: CompiledChapter | null;
  readingProgress: ReadingProgress;
  collectedSet: ReadonlySet<string>;
  updateCurrentBookProgress: (
    updater: (prev: BookProgressState) => BookProgressState,
  ) => void;
}

/**
 * Manages LORE entity acquisition from kenten taps, alias discovery tracking,
 * and AcquireModal inspection state.
 */
export function useLoreCollection({
  activeBook,
  chapter,
  readingProgress,
  collectedSet,
  updateCurrentBookProgress,
}: UseLoreCollectionOptions) {
  const [modalState, setModalState] = useState<LoreModalState | null>(null);

  const collectFromText = useCallback(
    (entityId: string, surface: string) => {
      const isNew = !collectedSet.has(entityId);
      const existingSurfaces = readingProgress.discoveredSurfaces[entityId] ?? [];
      const isNewAlias = !isNew && !existingSurfaces.includes(surface);

      updateCurrentBookProgress((prev) => {
        const nextCollected = prev.collectedIds.includes(entityId)
          ? prev.collectedIds
          : [...prev.collectedIds, entityId];
        const currentSurfaces = prev.discoveredSurfaces[entityId] ?? [];
        const nextSurfaces = currentSurfaces.includes(surface)
          ? currentSurfaces
          : [...currentSurfaces, surface];

        return {
          ...prev,
          collectedIds: nextCollected,
          discoveredSurfaces: {
            ...prev.discoveredSurfaces,
            [entityId]: nextSurfaces,
          },
          lastReadAt: Date.now(),
        };
      });
      setModalState({ entityId, isNew, isNewAlias, surface });
    },
    [collectedSet, readingProgress.discoveredSurfaces, updateCurrentBookProgress],
  );

  const inspectEntity = useCallback((entityId: string) => {
    setModalState({
      entityId,
      isNew: false,
      isNewAlias: false,
      surface: null,
    });
  }, []);

  const closeModal = useCallback(() => {
    setModalState(null);
  }, []);

  const resolvedModalEntity = useMemo(() => {
    if (!modalState || !activeBook || !chapter) return null;
    const entity = activeBook.entities[modalState.entityId];
    if (!entity) return null;
    return resolveEntity(entity, chapter, readingProgress, activeBook);
  }, [modalState, activeBook, chapter, readingProgress]);

  return {
    modalState,
    resolvedModalEntity,
    collectFromText,
    inspectEntity,
    closeModal,
  };
}
