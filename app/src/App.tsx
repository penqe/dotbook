import { useEffect, useMemo, useState } from "react";
import type { CompiledBook } from "@dotbook/core";
import { resolveEntity, resolveLowerTierMode } from "@dotbook/core";
import {
  getBookIds,
  getBookManifest,
  getManifestEntry,
  loadBook,
} from "./lib/library";
import {
  createInitialBookProgress,
  loadActiveBookId,
  loadBookProgress,
  resolveActiveChapter,
  saveActiveBookId,
  saveBookProgress,
  toReadingProgress,
  type BookProgressState,
} from "./lib/storage";
import { SceneReader } from "./components/SceneReader";
import {
  CollectionPanel,
  type CollectionTab,
} from "./components/CollectionPanel";
import { AcquireModal } from "./components/AcquireModal";
import { MenuModal } from "./components/MenuModal";
import { BookshelfView } from "./components/BookshelfView";
import { PixelIcon } from "./components/PixelIcon";

type MobilePane = "reader" | CollectionTab;
type ViewMode = "reader" | "bookshelf";

interface ProgressRecord {
  bookId: string;
  state: BookProgressState;
}

interface ModalState {
  entityId: string;
  isNew: boolean;
  isNewAlias: boolean;
  surface: string | null;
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

export function App() {
  const manifest = useMemo(() => getBookManifest(), []);
  const bookIds = useMemo(() => getBookIds(), []);

  const [activeBookId, setActiveBookId] = useState<string>(() =>
    loadActiveBookId(bookIds),
  );
  const [book, setBook] = useState<CompiledBook | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [progressRecord, setProgressRecord] = useState<ProgressRecord>(() =>
    initProgressRecord(loadActiveBookId(bookIds)),
  );
  const [viewMode, setViewMode] = useState<ViewMode>("reader");
  const [collectionTab, setCollectionTab] = useState<CollectionTab>("dex");
  const [mobilePane, setMobilePane] = useState<MobilePane>("reader");
  const [menuOpen, setMenuOpen] = useState(false);
  const [ftueDismissed, setFtueDismissed] = useState(false);
  const [modalState, setModalState] = useState<ModalState | null>(null);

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

  useEffect(() => {
    if (viewMode === "bookshelf") {
      document.title = "dotbook — 本棚";
    } else if (activeBook && chapter) {
      document.title = `dotbook — ${activeBook.meta.title}・第${chapter.number}章 ${chapter.title}`;
    } else if (activeEntry) {
      document.title = `dotbook — ${activeEntry.title}`;
    }
  }, [viewMode, activeBook, chapter, activeEntry]);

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

  const updateCurrentBookProgress = (
    updater: (prev: BookProgressState) => BookProgressState,
  ) => {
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
  };

  const handleSelectBook = (nextBookId: string, targetChapterId?: string) => {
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
            [targetChapterId]: loadedState.maxSceneByChapter[targetChapterId] ?? 0,
          },
          lastReadAt: Date.now(),
        }
      : {
          ...loadedState,
          lastReadAt: Date.now(),
        };

    setActiveBookId(nextBookId);
    setProgressRecord({ bookId: nextBookId, state: nextState });
    setModalState(null);
    setMenuOpen(false);
    setFtueDismissed(false);
    setMobilePane("reader");
    setViewMode("reader");
  };

  const handleSelectChapter = (chapterId: string) => {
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
    setMobilePane("reader");
  };

  const handleSelectScene = (nextIndex: number) => {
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
  };

  const handleChangeLowerTierMode = (modeId: string) => {
    updateCurrentBookProgress((prev) => ({
      ...prev,
      lowerTierMode: modeId,
    }));
  };

  const handleCollectFromText = (entityId: string, surface: string) => {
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
  };

  const handleInspectEntity = (entityId: string) => {
    setModalState({
      entityId,
      isNew: false,
      isNewAlias: false,
      surface: null,
    });
  };

  const handleReset = () => {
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
    setFtueDismissed(false);
    setModalState(null);
  };

  const showLoreFtue =
    viewMode === "reader" &&
    activeBook !== null &&
    readingProgress.collectedIds.length === 0 &&
    !ftueDismissed &&
    !menuOpen &&
    !modalState;

  const resolvedModalEntity = useMemo(() => {
    if (!modalState || !activeBook || !chapter) return null;
    const entity = activeBook.entities[modalState.entityId];
    if (!entity) return null;
    return resolveEntity(entity, chapter, readingProgress, activeBook);
  }, [modalState, activeBook, chapter, readingProgress]);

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

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand-group">
            <h1 className="brand-title">
              <button
                type="button"
                className="brand-btn"
                aria-label="dotbook 本棚をひらく"
                onClick={() =>
                  setViewMode((v) =>
                    v === "bookshelf" ? "reader" : "bookshelf",
                  )
                }
              >
                <span className="brand-dot" aria-hidden="true" />
                <span>dotbook</span>
              </button>
            </h1>

            <button
              type="button"
              className={`bookshelf-nav-btn${viewMode === "bookshelf" ? " is-active" : ""}`}
              aria-pressed={viewMode === "bookshelf"}
              onClick={() =>
                setViewMode((v) => (v === "bookshelf" ? "reader" : "bookshelf"))
              }
            >
              <PixelIcon name="bookshelf" size={14} />
              <span>本棚</span>
              {manifest.books.length > 1 && (
                <span className="bookshelf-nav-count">
                  {manifest.books.length}
                </span>
              )}
            </button>

            {viewMode === "reader" && activeEntry && (
              <span className="chapter-label">
                {activeBook ? activeBook.meta.title : activeEntry.title}
                {chapter
                  ? `・第${chapter.number}章「${chapter.title}」`
                  : ""}
              </span>
            )}
          </div>

          <div className="header-progress">
            {viewMode === "reader" && (
              <>
                <div className="progress-pill" aria-label="LORE 採集進捗">
                  <span>
                    LORE {readingProgress.collectedIds.length}/
                    {totalCollectibles}
                  </span>
                  <span className="progress-bar-track" aria-hidden="true">
                    <span
                      className="progress-bar-fill"
                      style={{ width: `${collectedRatio}%` }}
                    />
                  </span>
                </div>
                <button
                  type="button"
                  className="menu-btn"
                  aria-label="メニュー・設定"
                  onClick={() => setMenuOpen(true)}
                >
                  <PixelIcon name="menu" size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {viewMode === "bookshelf" ? (
        <main className="bookshelf-main">
          <BookshelfView
            books={manifest.books}
            activeBookId={activeBookId}
            onSelectBook={handleSelectBook}
            onClose={() => setViewMode("reader")}
          />
        </main>
      ) : loadError ? (
        <main className="bookshelf-main">
          <div className="pixel-box loading-card" role="alert">
            <p className="loading-title">読み込みエラー</p>
            <p className="loading-desc">{loadError}</p>
            <button
              type="button"
              className="shelf-open-btn"
              onClick={() => setViewMode("bookshelf")}
            >
              本棚へもどる
            </button>
          </div>
        </main>
      ) : !activeBook || !chapter ? (
        <main className="bookshelf-main">
          <div className="pixel-box loading-card" role="status">
            <p className="loading-title">NOW LOADING...</p>
            <p className="loading-desc">
              {activeEntry?.title ?? "dotbook"} をひらいています
            </p>
          </div>
        </main>
      ) : (
        <>
          <main className="workspace">
            <div className={mobilePane === "reader" ? "" : "pane-hidden-mobile"}>
              <SceneReader
                chapter={chapter}
                sceneIndex={sceneIndex}
                collectedIds={collectedSet}
                discoveredSurfaces={readingProgress.discoveredSurfaces}
                lowerTierMode={lowerTierMode}
                nextChapter={nextChapter}
                showLoreFtue={showLoreFtue}
                onDismissLoreFtue={() => setFtueDismissed(true)}
                onSelectScene={handleSelectScene}
                onNextChapter={
                  nextChapter
                    ? () => {
                        const target = activeBook.chapters[chapterIndex + 1];
                        if (target) handleSelectChapter(target.chapter_id);
                      }
                    : undefined
                }
                onSelectEntity={handleCollectFromText}
                onOpenMenu={() => setMenuOpen(true)}
                onOpenDex={() => {
                  setCollectionTab("dex");
                  setMobilePane("dex");
                }}
              />
            </div>

            <div className={mobilePane !== "reader" ? "" : "pane-hidden-mobile"}>
              <CollectionPanel
                activeTab={collectionTab}
                onChangeTab={(tab) => {
                  setCollectionTab(tab);
                  if (mobilePane !== "reader") setMobilePane(tab);
                }}
                book={activeBook}
                chapter={chapter}
                progress={readingProgress}
                onInspectEntity={handleInspectEntity}
              />
            </div>
          </main>

          <nav className="mobile-nav" aria-label="アプリメニュー">
            <button
              type="button"
              className="mobile-nav-btn"
              aria-current={mobilePane === "reader" ? "page" : undefined}
              onClick={() => setMobilePane("reader")}
            >
              <PixelIcon name="nav_book" size={18} />
              <span>よむ</span>
            </button>
            <button
              type="button"
              className="mobile-nav-btn"
              aria-current={mobilePane === "dex" ? "page" : undefined}
              onClick={() => {
                setCollectionTab("dex");
                setMobilePane("dex");
              }}
            >
              <PixelIcon name="nav_dex" size={18} />
              <span>ずかん</span>
            </button>
            <button
              type="button"
              className="mobile-nav-btn"
              aria-current={mobilePane === "graph" ? "page" : undefined}
              onClick={() => {
                setCollectionTab("graph");
                setMobilePane("graph");
              }}
            >
              <PixelIcon name="nav_graph" size={18} />
              <span>そうかんず</span>
            </button>
            <button
              type="button"
              className="mobile-nav-btn"
              aria-current={mobilePane === "map" ? "page" : undefined}
              onClick={() => {
                setCollectionTab("map");
                setMobilePane("map");
              }}
            >
              <PixelIcon name="nav_map" size={18} />
              <span>しろちず</span>
            </button>
          </nav>

          <AcquireModal
            resolved={resolvedModalEntity}
            isNewDiscovery={modalState?.isNew ?? false}
            isNewAlias={modalState?.isNewAlias ?? false}
            discoveredSurface={modalState?.surface ?? null}
            onClose={() => setModalState(null)}
          />

          <MenuModal
            open={menuOpen}
            book={activeBook}
            chapter={chapter}
            bookCount={manifest.books.length}
            sceneIndex={sceneIndex}
            maxSceneIndex={readingProgress.maxSceneIndex}
            lowerTierMode={lowerTierMode}
            onChangeLowerTierMode={handleChangeLowerTierMode}
            onSelectChapter={handleSelectChapter}
            onSelectScene={handleSelectScene}
            onOpenBookshelf={() => setViewMode("bookshelf")}
            onReset={handleReset}
            onClose={() => setMenuOpen(false)}
          />
        </>
      )}
    </div>
  );
}
