import { useCallback, useEffect, useMemo, useState } from "react";
import type { BookManifest, CompiledBook } from "@dotbook/core";
import { resolveLowerTierMode } from "@dotbook/core";
import { getManifestEntry, loadBook } from "../lib/library";
import {
  createInitialBookProgress,
  loadActiveBookId,
  loadBookProgress,
  resolveActiveChapter,
  saveActiveBookId,
  saveBookProgress,
  toReadingProgress,
  type BookProgressState,
} from "../lib/storage";
import { readBookIdFromUrl, useBookUrlSync } from "./useBookUrlSync";

interface ProgressRecord {
  bookId: string;
  state: BookProgressState;
}

function initProgressRecord(bookId: string): ProgressRecord {
  const entry = getManifestEntry(bookId);
  const defaultChapterId = entry?.chapters[0]?.chapter_id ?? "";
  const defaultLowerMode = entry?.lower_tier.default_mode;
  return {
    bookId,
    state: loadBookProgress(bookId, defaultChapterId, defaultLowerMode),
  };
}

/**
 * Manages active book loading, per-book reading progress persistence,
 * chapter/scene navigation, lower-tier mode state, and URL `?book=` sync.
 */
export function useBookProgress(
  manifest: BookManifest,
  bookIds: string[],
  onBookSwitched?: () => void,
) {
  const [activeBookId, setActiveBookId] = useState<string>(
    () => readBookIdFromUrl(bookIds) ?? loadActiveBookId(bookIds),
  );
  const [book, setBook] = useState<CompiledBook | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [progressRecord, setProgressRecord] = useState<ProgressRecord>(() =>
    initProgressRecord(readBookIdFromUrl(bookIds) ?? loadActiveBookId(bookIds)),
  );

  // Load active book bundle from auto-generated multi-book registry
  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    loadBook(activeBookId)
      .then((loaded) => {
        if (!cancelled) {
          setBook(loaded);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "作品の読み込みに失敗しました",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeBookId]);

  // Persist active book ID and per-book progress atomically
  useEffect(() => {
    saveActiveBookId(activeBookId);
  }, [activeBookId]);

  useEffect(() => {
    saveBookProgress(progressRecord.bookId, progressRecord.state);
  }, [progressRecord]);

  const activeEntry = useMemo(
    () => getManifestEntry(activeBookId) ?? manifest.books[0],
    [activeBookId, manifest.books],
  );

  const isBookSynced = book !== null && book.meta.book_id === activeBookId;
  const activeBook = isBookSynced ? book : null;

  const chapter = useMemo(() => {
    if (!activeBook) return null;
    return resolveActiveChapter(
      activeBook,
      progressRecord.bookId === activeBookId
        ? progressRecord.state.activeChapterId
        : undefined,
    );
  }, [activeBook, activeBookId, progressRecord]);

  const chapterIndex = useMemo(() => {
    if (!activeBook || !chapter) return 0;
    const idx = activeBook.chapters.findIndex(
      (c) => c.chapter_id === chapter.chapter_id,
    );
    return idx >= 0 ? idx : 0;
  }, [activeBook, chapter]);

  const nextChapter = useMemo(() => {
    if (!activeBook) return null;
    const next = activeBook.chapters[chapterIndex + 1];
    return next ? { number: next.number, title: next.title } : null;
  }, [activeBook, chapterIndex]);

  const sceneIndex = useMemo(() => {
    if (!chapter) return 0;
    const raw =
      progressRecord.bookId === activeBookId
        ? progressRecord.state.activeSceneIndex
        : 0;
    return Math.max(0, Math.min(chapter.scenes.length - 1, raw));
  }, [chapter, activeBookId, progressRecord]);

  const readingProgress = useMemo(() => {
    if (!chapter || progressRecord.bookId !== activeBookId) {
      return {
        maxSceneIndex: 0,
        collectedIds: [],
        discoveredSurfaces: {},
        maxSceneByChapter: {},
      };
    }
    return toReadingProgress(progressRecord.state, chapter.chapter_id);
  }, [chapter, activeBookId, progressRecord]);

  const collectedSet = useMemo(
    () => new Set(readingProgress.collectedIds),
    [readingProgress.collectedIds],
  );

  const lowerTierMode = useMemo(() => {
    const config = activeBook?.meta.lower_tier ?? activeEntry.lower_tier;
    const preferred =
      progressRecord.bookId === activeBookId
        ? progressRecord.state.lowerTierMode
        : undefined;
    return resolveLowerTierMode(config, preferred);
  }, [activeBook, activeEntry, activeBookId, progressRecord]);

  const updateCurrentBookProgress = useCallback(
    (updater: (prev: BookProgressState) => BookProgressState) => {
      setProgressRecord((prev) => {
        const base =
          prev.bookId === activeBookId
            ? prev.state
            : initProgressRecord(activeBookId).state;
        return {
          bookId: activeBookId,
          state: updater(base),
        };
      });
    },
    [activeBookId],
  );

  const selectBook = useCallback(
    (nextBookId: string, targetChapterId?: string) => {
      const entry = getManifestEntry(nextBookId);
      if (!entry) return;

      const defaultChapterId = entry.chapters[0]?.chapter_id ?? "";
      const loadedState = loadBookProgress(
        nextBookId,
        defaultChapterId,
        entry.lower_tier.default_mode,
      );

      const nextState: BookProgressState = targetChapterId
        ? {
            ...loadedState,
            activeChapterId: targetChapterId,
            activeSceneIndex:
              loadedState.activeChapterId === targetChapterId
                ? loadedState.activeSceneIndex
                : 0,
            maxSceneByChapter: {
              ...loadedState.maxSceneByChapter,
              [targetChapterId]:
                loadedState.maxSceneByChapter[targetChapterId] ?? 0,
            },
            lastReadAt: Date.now(),
          }
        : {
            ...loadedState,
            lastReadAt: Date.now(),
          };

      setActiveBookId(nextBookId);
      setProgressRecord({ bookId: nextBookId, state: nextState });
      onBookSwitched?.();
    },
    [onBookSwitched],
  );

  useBookUrlSync({
    activeBookId,
    validBookIds: bookIds,
    onExternalBookChange: (nextBookId) => selectBook(nextBookId),
  });

  const selectChapter = useCallback(
    (chapterId: string) => {
      if (!activeBook) return;
      const target = activeBook.chapters.find((c) => c.chapter_id === chapterId);
      if (!target) return;
      updateCurrentBookProgress((prev) => ({
        ...prev,
        activeChapterId: target.chapter_id,
        activeSceneIndex: 0,
        maxSceneByChapter: {
          ...prev.maxSceneByChapter,
          [target.chapter_id]: prev.maxSceneByChapter[target.chapter_id] ?? 0,
        },
        lastReadAt: Date.now(),
      }));
    },
    [activeBook, updateCurrentBookProgress],
  );

  const selectScene = useCallback(
    (nextIndex: number) => {
      if (!chapter) return;
      const clamped = Math.max(0, Math.min(chapter.scenes.length - 1, nextIndex));
      updateCurrentBookProgress((prev) => {
        const prevMax = prev.maxSceneByChapter[chapter.chapter_id] ?? 0;
        return {
          ...prev,
          activeChapterId: chapter.chapter_id,
          activeSceneIndex: clamped,
          maxSceneByChapter: {
            ...prev.maxSceneByChapter,
            [chapter.chapter_id]: Math.max(prevMax, clamped),
          },
          lastReadAt: Date.now(),
        };
      });
    },
    [chapter, updateCurrentBookProgress],
  );

  const changeLowerTierMode = useCallback(
    (modeId: string) => {
      updateCurrentBookProgress((prev) => ({
        ...prev,
        lowerTierMode: modeId,
      }));
    },
    [updateCurrentBookProgress],
  );

  const resetProgress = useCallback(() => {
    const defaultChapterId =
      activeBook?.chapters[0]?.chapter_id ??
      activeEntry?.chapters[0]?.chapter_id ??
      "";
    const defaultLowerMode =
      activeBook?.meta.lower_tier.default_mode ??
      activeEntry?.lower_tier.default_mode;
    setProgressRecord({
      bookId: activeBookId,
      state: createInitialBookProgress(defaultChapterId, defaultLowerMode),
    });
  }, [activeBook, activeBookId, activeEntry]);

  const totalCollectibles =
    activeBook?.collectibleEntityIds.length ??
    activeEntry?.totalCollectibles ??
    0;
  const collectedRatio =
    totalCollectibles > 0
      ? Math.min(
          100,
          Math.round((readingProgress.collectedIds.length / totalCollectibles) * 100),
        )
      : 0;

  return {
    activeBookId,
    activeEntry,
    activeBook,
    loadError,
    chapter,
    chapterIndex,
    nextChapter,
    sceneIndex,
    readingProgress,
    collectedSet,
    lowerTierMode,
    totalCollectibles,
    collectedRatio,
    updateCurrentBookProgress,
    selectBook,
    selectChapter,
    selectScene,
    changeLowerTierMode,
    resetProgress,
  };
}
