import type { BookManifestEntry, MapTheme } from "@dotbook/core";
import { getBookProgressSummary } from "../lib/storage";
import { PixelIcon } from "./PixelIcon";

interface BookshelfViewProps {
  books: BookManifestEntry[];
  activeBookId: string;
  onSelectBook: (bookId: string, chapterId?: string) => void;
  onClose?: () => void;
}

const MAP_THEME_LABELS: Record<MapTheme, string> = {
  archipelago: "海と島の地図",
  snow_town: "雪と石畳の街",
  parchment: "古地図",
  forest_realm: "森と渓谷",
};

export function BookshelfView({
  books,
  activeBookId,
  onSelectBook,
  onClose,
}: BookshelfViewProps) {
  return (
    <section
      className="bookshelf-shell"
      aria-labelledby="bookshelf-heading"
    >
      <div className="pixel-box bookshelf-banner">
        <div className="bookshelf-banner-copy">
          <div className="bookshelf-kicker">
            <PixelIcon name="bookshelf" size={16} />
            <span>SERIES LIBRARY</span>
          </div>
          <h2 id="bookshelf-heading" className="bookshelf-heading">
            dotbook 本棚
          </h2>
          <p className="bookshelf-lead">
            読みたい作品や章をえらんで開こう。LORE 採集・呼び名コレクション・しろちずの進捗は作品ごとに自動で保存されます。
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            className="bookshelf-back-btn"
            onClick={onClose}
          >
            <PixelIcon name="nav_book" size={14} />
            <span>よんでいた本にもどる</span>
          </button>
        )}
      </div>

      <div className="bookshelf-grid" role="list" aria-label="収録作品一覧">
        {books.map((entry) => {
          const summary = getBookProgressSummary(entry);
          const isCurrent = entry.book_id === activeBookId;
          const accent = entry.accent_color ?? "#c94a38";
          const modeLabels = entry.lower_tier.modes
            .map((m) => m.label)
            .join(" / ");

          return (
            <article
              key={entry.book_id}
              role="listitem"
              className={`pixel-box shelf-card${isCurrent ? " is-current" : ""}`}
              style={{ ["--book-accent" as string]: accent }}
            >
              <div className="shelf-card-spine" aria-hidden="true" />
              <div className="shelf-card-body">
                <div className="shelf-card-top">
                  <div className="shelf-card-meta-row">
                    {entry.era && (
                      <span className="shelf-chip">{entry.era}</span>
                    )}
                    <span className="shelf-chip">
                      {MAP_THEME_LABELS[entry.mapTheme] ?? entry.mapTitle}
                    </span>
                    {isCurrent && (
                      <span className="shelf-now-badge">読書中</span>
                    )}
                  </div>

                  <h3 className="shelf-book-title">{entry.title}</h3>
                  <p className="shelf-book-subtitle">{entry.subtitle}</p>
                  {entry.author && (
                    <p className="shelf-book-author">{entry.author}</p>
                  )}
                </div>

                <p className="shelf-book-tagline">{entry.tagline}</p>

                <div className="shelf-feature-row" aria-label="下段モード対応">
                  <PixelIcon name="note" size={12} />
                  <span>下段モード：{modeLabels}</span>
                </div>

                {/* Independent per-book progress bar */}
                <div className="shelf-progress-box">
                  <div className="shelf-progress-head">
                    <span>
                      LORE {summary.collectedCount} / {summary.totalCollectibles}
                    </span>
                    <span className="shelf-progress-pct">{summary.ratio}%</span>
                  </div>
                  <div className="shelf-progress-track" aria-hidden="true">
                    <div
                      className="shelf-progress-fill"
                      style={{ width: `${summary.ratio}%` }}
                    />
                  </div>
                  {summary.discoveredSurfaceCount > 0 && (
                    <p className="shelf-progress-sub">
                      <PixelIcon name="alias" size={11} />
                      <span>
                        採集した呼び名 {summary.discoveredSurfaceCount} 種
                      </span>
                    </p>
                  )}
                </div>

                {/* Chapter picker */}
                <div className="shelf-chapters">
                  <p className="shelf-chapters-label">
                    収録章（全{entry.chapterCount}章・{entry.totalScenes}場面）
                  </p>
                  <div className="shelf-chapter-list">
                    {entry.chapters.map((ch) => {
                      const isActiveCh =
                        isCurrent && ch.chapter_id === summary.activeChapterId;
                      return (
                        <button
                          key={ch.chapter_id}
                          type="button"
                          className={`shelf-chapter-btn${isActiveCh ? " is-active" : ""}`}
                          onClick={() =>
                            onSelectBook(entry.book_id, ch.chapter_id)
                          }
                        >
                          <span className="shelf-chapter-num">
                            第{ch.number}章
                          </span>
                          <span className="shelf-chapter-title">{ch.title}</span>
                          <span className="shelf-chapter-meta">
                            {ch.sceneCount}場面
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="shelf-card-actions">
                  <button
                    type="button"
                    className="shelf-open-btn"
                    onClick={() => onSelectBook(entry.book_id)}
                  >
                    <PixelIcon name="nav_book" size={14} />
                    <span>
                      {isCurrent
                        ? "つづきをよむ"
                        : summary.hasStarted
                          ? "つづきからひらく"
                          : "この本をよみはじめる"}
                    </span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
