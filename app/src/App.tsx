import { useEffect, useMemo, useState } from "react";
import type { CompiledBook, ReadingProgress } from "@dotbook/core";
import { resolveEntity } from "@dotbook/core";
import kojikiData from "./generated/kojiki.json";
import { SceneReader } from "./components/SceneReader";
import {
  CollectionPanel,
  type CollectionTab,
} from "./components/CollectionPanel";
import { AcquireModal } from "./components/AcquireModal";
import { MenuModal, type OriginalDisplayMode } from "./components/MenuModal";
import { PixelIcon } from "./components/PixelIcon";

const STORAGE_KEY = "dotbook:kojiki:01:progress:v1";

const book = kojikiData as unknown as CompiledBook;
const chapter = book.chapters[0];

const INITIAL_PROGRESS: ReadingProgress = {
  maxSceneIndex: 0,
  collectedIds: [],
  discoveredSurfaces: {},
};

function loadProgress(): ReadingProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<ReadingProgress>;
    return {
      maxSceneIndex:
        typeof parsed.maxSceneIndex === "number" ? parsed.maxSceneIndex : 0,
      collectedIds: Array.isArray(parsed.collectedIds)
        ? parsed.collectedIds
        : [],
      discoveredSurfaces:
        parsed.discoveredSurfaces &&
        typeof parsed.discoveredSurfaces === "object"
          ? parsed.discoveredSurfaces
          : {},
    };
  } catch {
    return INITIAL_PROGRESS;
  }
}

type MobilePane = "reader" | CollectionTab;

export function App() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [progress, setProgress] = useState<ReadingProgress>(loadProgress);
  const [collectionTab, setCollectionTab] = useState<CollectionTab>("dex");
  const [mobilePane, setMobilePane] = useState<MobilePane>("reader");
  const [originalMode, setOriginalMode] =
    useState<OriginalDisplayMode>("reading");
  const [menuOpen, setMenuOpen] = useState(false);
  const [ftueDismissed, setFtueDismissed] = useState(false);
  const [modalState, setModalState] = useState<{
    entityId: string;
    isNew: boolean;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [progress]);

  const collectedSet = useMemo(
    () => new Set(progress.collectedIds),
    [progress.collectedIds],
  );

  const handleSelectScene = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(chapter.scenes.length - 1, nextIndex));
    setSceneIndex(clamped);
    setProgress((prev) => ({
      ...prev,
      maxSceneIndex: Math.max(prev.maxSceneIndex, clamped),
    }));
  };

  const handleCollectFromText = (entityId: string, surface: string) => {
    const isNew = !collectedSet.has(entityId);
    setProgress((prev) => {
      const nextCollected = prev.collectedIds.includes(entityId)
        ? prev.collectedIds
        : [...prev.collectedIds, entityId];
      const existingSurfaces = prev.discoveredSurfaces[entityId] ?? [];
      const nextSurfaces = existingSurfaces.includes(surface)
        ? existingSurfaces
        : [...existingSurfaces, surface];

      return {
        ...prev,
        collectedIds: nextCollected,
        discoveredSurfaces: {
          ...prev.discoveredSurfaces,
          [entityId]: nextSurfaces,
        },
      };
    });
    setModalState({ entityId, isNew });
  };

  const handleInspectEntity = (entityId: string) => {
    setModalState({ entityId, isNew: false });
  };

  const handleReset = () => {
    setSceneIndex(0);
    setProgress(INITIAL_PROGRESS);
    setFtueDismissed(false);
    setModalState(null);
  };

  const showLoreFtue =
    progress.collectedIds.length === 0 &&
    !ftueDismissed &&
    !menuOpen &&
    !modalState;

  const resolvedModalEntity = useMemo(() => {
    if (!modalState) return null;
    const entity = book.entities[modalState.entityId];
    if (!entity) return null;
    return resolveEntity(entity, chapter, progress);
  }, [modalState, progress]);

  const totalCollectibles = chapter.collectibleEntityIds.length;
  const collectedRatio =
    totalCollectibles > 0
      ? Math.round((progress.collectedIds.length / totalCollectibles) * 100)
      : 0;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand-group">
            <h1 className="brand-title">
              <span className="brand-dot" aria-hidden="true" />
              dotbook
            </h1>
            <span className="chapter-label">
              {book.meta.title}・第{chapter.number}章「{chapter.title}」
            </span>
          </div>

          <div className="header-progress">
            <div className="progress-pill" aria-label="LORE 採集進捗">
              <span>
                LORE {progress.collectedIds.length}/{totalCollectibles}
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
          </div>
        </div>
      </header>

      <main className="workspace">
        <div className={mobilePane === "reader" ? "" : "pane-hidden-mobile"}>
          <SceneReader
            chapter={chapter}
            sceneIndex={sceneIndex}
            collectedIds={collectedSet}
            originalMode={originalMode}
            showLoreFtue={showLoreFtue}
            onDismissLoreFtue={() => setFtueDismissed(true)}
            onSelectScene={handleSelectScene}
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
            book={book}
            chapter={chapter}
            progress={progress}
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
        onClose={() => setModalState(null)}
      />

      <MenuModal
        open={menuOpen}
        chapter={chapter}
        sceneIndex={sceneIndex}
        maxSceneIndex={progress.maxSceneIndex}
        originalMode={originalMode}
        onChangeOriginalMode={setOriginalMode}
        onSelectScene={handleSelectScene}
        onReset={handleReset}
        onClose={() => setMenuOpen(false)}
      />
    </div>
  );
}
