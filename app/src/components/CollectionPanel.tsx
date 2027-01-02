import type { KeyboardEvent } from "react";
import type {
  CompiledBook,
  CompiledChapter,
  ReadingProgress,
} from "@dotbook/core";
import { getMapPinStates, getVisibleRelations } from "@dotbook/core";
import { EntityDex } from "./EntityDex";
import { RelationGraph } from "./RelationGraph";
import { BlankMap } from "./BlankMap";
import { PixelIcon } from "./PixelIcon";

export type CollectionTab = "dex" | "graph" | "map";

interface CollectionPanelProps {
  activeTab: CollectionTab;
  onChangeTab: (tab: CollectionTab) => void;
  book: CompiledBook;
  chapter: CompiledChapter;
  progress: ReadingProgress;
  onInspectEntity: (entityId: string) => void;
}

const TAB_ORDER: CollectionTab[] = ["dex", "graph", "map"];

export function CollectionPanel({
  activeTab,
  onChangeTab,
  book,
  chapter,
  progress,
  onInspectEntity,
}: CollectionPanelProps) {
  const collectedSet = new Set(progress.collectedIds);
  const chapterCollectedCount = chapter.collectibleEntityIds.filter((id) =>
    collectedSet.has(id),
  ).length;
  const relationCount = getVisibleRelations(book, chapter, progress).length;
  const mapCount = getMapPinStates(book, chapter, progress).filter(
    (p) => p.collected,
  ).length;

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = TAB_ORDER.indexOf(activeTab);
    if (e.key === "ArrowRight") {
      e.preventDefault();
      onChangeTab(TAB_ORDER[(idx + 1) % TAB_ORDER.length]);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      onChangeTab(TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length]);
    }
  };

  return (
    <section
      className="pixel-box collection-panel"
      aria-label="採集コレクションと世界観"
    >
      <div
        className="tablist"
        role="tablist"
        aria-label="コレクション表示切替"
        onKeyDown={handleKeyDown}
      >
        <button
          type="button"
          id="tab-dex"
          role="tab"
          className="tab-btn"
          aria-selected={activeTab === "dex"}
          tabIndex={activeTab === "dex" ? 0 : -1}
          onClick={() => onChangeTab("dex")}
        >
          <PixelIcon name="nav_dex" size={16} />
          <span>ずかん</span>
          <span className="tab-count">
            {chapterCollectedCount}/{chapter.collectibleEntityIds.length}
          </span>
        </button>

        <button
          type="button"
          id="tab-graph"
          role="tab"
          className="tab-btn"
          aria-selected={activeTab === "graph"}
          tabIndex={activeTab === "graph" ? 0 : -1}
          onClick={() => onChangeTab("graph")}
        >
          <PixelIcon name="nav_graph" size={16} />
          <span>そうかんず</span>
          <span className="tab-count">{relationCount}</span>
        </button>

        <button
          type="button"
          id="tab-map"
          role="tab"
          className="tab-btn"
          aria-selected={activeTab === "map"}
          tabIndex={activeTab === "map" ? 0 : -1}
          onClick={() => onChangeTab("map")}
        >
          <PixelIcon name="nav_map" size={16} />
          <span>しろちず</span>
          <span className="tab-count">
            {mapCount}/{book.map.pins.length}
          </span>
        </button>
      </div>

      <div
        role="tabpanel"
        aria-labelledby="tab-dex"
        hidden={activeTab !== "dex"}
      >
        <div className="tabpanel-inner">
          <EntityDex
            book={book}
            chapter={chapter}
            progress={progress}
            onInspectEntity={onInspectEntity}
          />
        </div>
      </div>

      <div
        role="tabpanel"
        aria-labelledby="tab-graph"
        hidden={activeTab !== "graph"}
      >
        <div className="tabpanel-inner">
          <RelationGraph
            book={book}
            chapter={chapter}
            progress={progress}
            onInspectEntity={onInspectEntity}
          />
        </div>
      </div>

      <div
        role="tabpanel"
        aria-labelledby="tab-map"
        hidden={activeTab !== "map"}
      >
        <div className="tabpanel-inner">
          <BlankMap
            book={book}
            chapter={chapter}
            progress={progress}
            onInspectEntity={onInspectEntity}
          />
        </div>
      </div>
    </section>
  );
}
