import { useCallback, useEffect, useMemo, useState } from "react";
import { getBookIds, getBookManifest } from "./lib/library";
import { useBookProgress } from "./hooks/useBookProgress";
import { useLoreCollection } from "./hooks/useLoreCollection";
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

export function App() {
  const manifest = useMemo(() => getBookManifest(), []);
  const bookIds = useMemo(() => getBookIds(), []);

  const [viewMode, setViewMode] = useState<ViewMode>("reader");
  const [collectionTab, setCollectionTab] = useState<CollectionTab>("dex");
  const [mobilePane, setMobilePane] = useState<MobilePane>("reader");
  const [menuOpen, setMenuOpen] = useState(false);
  const [ftueDismissed, setFtueDismissed] = useState(false);

  const handleBookSwitched = useCallback(() => {
    setMenuOpen(false);
    setFtueDismissed(false);
    setMobilePane("reader");
    setViewMode("reader");
  }, []);

  const {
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
  } = useBookProgress(manifest, bookIds, handleBookSwitched);

  const {
    modalState,
    resolvedModalEntity,
    collectFromText,
    inspectEntity,
    closeModal,
  } = useLoreCollection({
    activeBook,
    chapter,
    readingProgress,
    collectedSet,
    updateCurrentBookProgress,
  });

  // Dismiss any open LORE modal when switching books (including browser back/forward)
  useEffect(() => {
    closeModal();
  }, [activeBookId, closeModal]);

  useEffect(() => {
    if (viewMode === "bookshelf") {
      document.title = "dotbook — 本棚";
    } else if (activeBook && chapter) {
      document.title = `dotbook — ${activeBook.meta.title}・第${chapter.number}章 ${chapter.title}`;
    } else if (activeEntry) {
      document.title = `dotbook — ${activeEntry.title}`;
    }
  }, [viewMode, activeBook, chapter, activeEntry]);

  const handleSelectChapter = (chapterId: string) => {
    selectChapter(chapterId);
    setMobilePane("reader");
  };

  const handleReset = () => {
    resetProgress();
    setFtueDismissed(false);
    closeModal();
  };

  const showLoreFtue =
    viewMode === "reader" &&
    activeBook !== null &&
    readingProgress.collectedIds.length === 0 &&
    !ftueDismissed &&
    !menuOpen &&
    !modalState;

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
            onSelectBook={selectBook}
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
                onSelectScene={selectScene}
                onNextChapter={
                  nextChapter
                    ? () => {
                        const target = activeBook.chapters[chapterIndex + 1];
                        if (target) handleSelectChapter(target.chapter_id);
                      }
                    : undefined
                }
                onSelectEntity={collectFromText}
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
                onInspectEntity={inspectEntity}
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
            onClose={closeModal}
          />

          <MenuModal
            open={menuOpen}
            book={activeBook}
            chapter={chapter}
            bookCount={manifest.books.length}
            sceneIndex={sceneIndex}
            maxSceneIndex={readingProgress.maxSceneIndex}
            lowerTierMode={lowerTierMode}
            onChangeLowerTierMode={changeLowerTierMode}
            onSelectChapter={handleSelectChapter}
            onSelectScene={selectScene}
            onOpenBookshelf={() => setViewMode("bookshelf")}
            onReset={handleReset}
            onClose={() => setMenuOpen(false)}
          />
        </>
      )}
    </div>
  );
}
