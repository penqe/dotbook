import type {
  BookManifestEntry,
  CompiledBook,
  ReadingProgress,
} from "@dotbook/core";

const ACTIVE_BOOK_KEY = "dotbook:active-book:v1";
const LEGACY_KOJIKI_KEY = "dotbook:kojiki:01:progress:v1";

export interface BookProgressState {
  activeChapterId: string;
  activeSceneIndex: number;
  maxSceneByChapter: Record<string, number>;
  collectedIds: string[];
  discoveredSurfaces: Record<string, string[]>;
  lowerTierMode?: string;
  lastReadAt?: number;
}

export interface BookProgressSummary {
  collectedCount: number;
  totalCollectibles: number;
  ratio: number;
  hasStarted: boolean;
  activeChapterId: string;
  activeChapterNumber: number;
  activeSceneIndex: number;
  discoveredSurfaceCount: number;
  lastReadAt?: number;
}

export function getBookStorageKey(bookId: string): string {
  return `dotbook:book:${bookId}:progress:v2`;
}

export function createInitialBookProgress(
  defaultChapterId: string,
  defaultLowerTierMode?: string,
): BookProgressState {
  return {
    activeChapterId: defaultChapterId,
    activeSceneIndex: 0,
    maxSceneByChapter: defaultChapterId ? { [defaultChapterId]: 0 } : {},
    collectedIds: [],
    discoveredSurfaces: {},
    lowerTierMode: defaultLowerTierMode,
  };
}

function sanitizeBookProgress(
  raw: Partial<BookProgressState> | null | undefined,
  defaultChapterId: string,
  defaultLowerTierMode?: string,
): BookProgressState {
  const activeChapterId =
    typeof raw?.activeChapterId === "string" && raw.activeChapterId.length > 0
      ? raw.activeChapterId
      : defaultChapterId;

  const activeSceneIndex =
    typeof raw?.activeSceneIndex === "number" && raw.activeSceneIndex >= 0
      ? Math.floor(raw.activeSceneIndex)
      : 0;

  const maxSceneByChapter: Record<string, number> = {};
  if (raw?.maxSceneByChapter && typeof raw.maxSceneByChapter === "object") {
    for (const [k, v] of Object.entries(raw.maxSceneByChapter)) {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        maxSceneByChapter[k] = Math.floor(v);
      }
    }
  }
  if (activeChapterId && maxSceneByChapter[activeChapterId] === undefined) {
    maxSceneByChapter[activeChapterId] = activeSceneIndex;
  }

  const collectedIds = Array.isArray(raw?.collectedIds)
    ? raw.collectedIds.filter((id): id is string => typeof id === "string")
    : [];

  const discoveredSurfaces: Record<string, string[]> = {};
  if (raw?.discoveredSurfaces && typeof raw.discoveredSurfaces === "object") {
    for (const [entityId, surfaces] of Object.entries(raw.discoveredSurfaces)) {
      if (Array.isArray(surfaces)) {
        discoveredSurfaces[entityId] = surfaces.filter(
          (s): s is string => typeof s === "string",
        );
      }
    }
  }

  return {
    activeChapterId,
    activeSceneIndex,
    maxSceneByChapter,
    collectedIds,
    discoveredSurfaces,
    lowerTierMode:
      typeof raw?.lowerTierMode === "string"
        ? raw.lowerTierMode
        : defaultLowerTierMode,
    lastReadAt:
      typeof raw?.lastReadAt === "number" ? raw.lastReadAt : undefined,
  };
}

/**
 * Loads per-book reading progress from localStorage.
 * Automatically migrates legacy single-book Kojiki v1 progress when present.
 */
export function loadBookProgress(
  bookId: string,
  defaultChapterId: string,
  defaultLowerTierMode?: string,
): BookProgressState {
  try {
    const raw = localStorage.getItem(getBookStorageKey(bookId));
    if (raw) {
      return sanitizeBookProgress(
        JSON.parse(raw) as Partial<BookProgressState>,
        defaultChapterId,
        defaultLowerTierMode,
      );
    }

    // Backwards-compatible migration from v1 Kojiki storage key
    if (bookId === "kojiki") {
      const legacyRaw = localStorage.getItem(LEGACY_KOJIKI_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as Partial<ReadingProgress>;
        const maxIdx =
          typeof legacy.maxSceneIndex === "number" ? legacy.maxSceneIndex : 0;
        const migrated = sanitizeBookProgress(
          {
            activeChapterId: defaultChapterId,
            activeSceneIndex: 0,
            maxSceneByChapter: { [defaultChapterId]: maxIdx },
            collectedIds: Array.isArray(legacy.collectedIds)
              ? legacy.collectedIds
              : [],
            discoveredSurfaces: legacy.discoveredSurfaces ?? {},
            lowerTierMode: defaultLowerTierMode,
          },
          defaultChapterId,
          defaultLowerTierMode,
        );
        saveBookProgress(bookId, migrated);
        return migrated;
      }
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }
  return createInitialBookProgress(defaultChapterId, defaultLowerTierMode);
}

export function saveBookProgress(bookId: string, state: BookProgressState) {
  try {
    localStorage.setItem(getBookStorageKey(bookId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function loadActiveBookId(validBookIds: string[]): string {
  // Optional URL query/hash override (?book=karamazov or #book=karamazov)
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("book");
    if (fromQuery && validBookIds.includes(fromQuery)) {
      return fromQuery;
    }
    const hashMatch = window.location.hash.match(/book=([a-z0-9_-]+)/i);
    if (hashMatch && validBookIds.includes(hashMatch[1])) {
      return hashMatch[1];
    }
  }

  try {
    const stored = localStorage.getItem(ACTIVE_BOOK_KEY);
    if (stored && validBookIds.includes(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage errors
  }

  return validBookIds[0] ?? "kojiki";
}

export function saveActiveBookId(bookId: string) {
  try {
    localStorage.setItem(ACTIVE_BOOK_KEY, bookId);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Adapts persisted per-book progress state into @dotbook/core ReadingProgress
 * for a given active chapter.
 */
export function toReadingProgress(
  state: BookProgressState,
  chapterId: string,
): ReadingProgress {
  return {
    maxSceneIndex: Math.max(
      state.maxSceneByChapter[chapterId] ?? 0,
      state.activeChapterId === chapterId ? state.activeSceneIndex : 0,
    ),
    collectedIds: state.collectedIds,
    discoveredSurfaces: state.discoveredSurfaces,
    maxSceneByChapter: state.maxSceneByChapter,
  };
}

/**
 * Computes a lightweight progress summary for Bookshelf cards directly from
 * manifest metadata + localStorage without loading full book JSONs.
 */
export function getBookProgressSummary(
  entry: BookManifestEntry,
): BookProgressSummary {
  const firstChapter = entry.chapters[0];
  const defaultChapterId = firstChapter?.chapter_id ?? "";
  const state = loadBookProgress(
    entry.book_id,
    defaultChapterId,
    entry.lower_tier.default_mode,
  );

  const activeChapter =
    entry.chapters.find((c) => c.chapter_id === state.activeChapterId) ??
    firstChapter;

  const collectedCount = state.collectedIds.length;
  const totalCollectibles = entry.totalCollectibles;
  const ratio =
    totalCollectibles > 0
      ? Math.min(100, Math.round((collectedCount / totalCollectibles) * 100))
      : 0;

  const maxSceneReached = Object.values(state.maxSceneByChapter).reduce(
    (max, n) => Math.max(max, n),
    0,
  );
  const discoveredSurfaceCount = Object.values(
    state.discoveredSurfaces,
  ).reduce((sum, list) => sum + list.length, 0);

  return {
    collectedCount,
    totalCollectibles,
    ratio,
    hasStarted:
      collectedCount > 0 ||
      maxSceneReached > 0 ||
      state.activeSceneIndex > 0 ||
      Boolean(state.lastReadAt),
    activeChapterId: activeChapter?.chapter_id ?? defaultChapterId,
    activeChapterNumber: activeChapter?.number ?? 1,
    activeSceneIndex: state.activeSceneIndex,
    discoveredSurfaceCount,
    lastReadAt: state.lastReadAt,
  };
}

/**
 * Resolves the active chapter inside a compiled book given a chapter ID.
 */
export function resolveActiveChapter(
  book: CompiledBook,
  chapterId?: string,
) {
  return (
    book.chapters.find((c) => c.chapter_id === chapterId) ?? book.chapters[0]
  );
}
