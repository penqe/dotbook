import { useEffect, useRef } from "react";
import type {
  CompiledBook,
  CompiledChapter,
  LowerTierModeOption,
} from "@dotbook/core";
import { PixelIcon } from "./PixelIcon";

interface MenuModalProps {
  open: boolean;
  book: CompiledBook;
  chapter: CompiledChapter;
  bookCount: number;
  sceneIndex: number;
  maxSceneIndex: number;
  lowerTierMode: LowerTierModeOption;
  onChangeLowerTierMode: (modeId: string) => void;
  onSelectChapter: (chapterId: string) => void;
  onSelectScene: (index: number) => void;
  onOpenBookshelf: () => void;
  onReset: () => void;
  onClose: () => void;
}

export function MenuModal({
  open,
  book,
  chapter,
  bookCount,
  sceneIndex,
  maxSceneIndex,
  lowerTierMode,
  onChangeLowerTierMode,
  onSelectChapter,
  onSelectScene,
  onOpenBookshelf,
  onReset,
  onClose,
}: MenuModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback light-dismiss for browsers without native <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const onClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isInside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!isInside) {
        dialog.close();
      }
    };

    dialog.addEventListener("click", onClick);
    return () => dialog.removeEventListener("click", onClick);
  }, [open]);

  if (!open) return null;

  const lowerTierConfig = book.meta.lower_tier;

  return (
    <dialog
      ref={dialogRef}
      className="acquire-dialog menu-dialog"
      aria-labelledby="menu-dialog-title"
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="dialog-header">
        <span id="menu-dialog-title" className="dialog-banner">
          <PixelIcon name="menu" size={14} />
          <span>メニュー・設定</span>
        </span>
        <button
          type="button"
          className="dialog-close"
          aria-label="とじる"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div className="dialog-body menu-dialog-body">
        <section className="menu-section" aria-label="本棚・作品切替">
          <div className="menu-book-banner">
            <div className="menu-book-info">
              <span className="menu-book-name">{book.meta.title}</span>
              <span className="menu-book-sub">{book.meta.subtitle}</span>
            </div>
            <button
              type="button"
              className="menu-shelf-btn"
              onClick={() => {
                onClose();
                onOpenBookshelf();
              }}
            >
              <PixelIcon name="bookshelf" size={13} />
              <span>本棚（{bookCount}冊）</span>
            </button>
          </div>
        </section>

        {lowerTierConfig.modes.length > 1 && (
          <section
            className="menu-section"
            aria-label={lowerTierConfig.label}
          >
            <h3 className="menu-section-title">{lowerTierConfig.label}</h3>
            <div
              className="menu-mode-switch"
              role="group"
              aria-label={lowerTierConfig.label}
              style={{
                gridTemplateColumns: `repeat(${lowerTierConfig.modes.length}, minmax(0, 1fr))`,
              }}
            >
              {lowerTierConfig.modes.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className="menu-mode-btn"
                  aria-pressed={lowerTierMode.id === mode.id}
                  onClick={() => onChangeLowerTierMode(mode.id)}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </section>
        )}

        {book.chapters.length > 1 && (
          <section className="menu-section" aria-label="章をえらぶ">
            <h3 className="menu-section-title">
              章をえらぶ（全{book.chapters.length}章）
            </h3>
            <div className="menu-chapter-list">
              {book.chapters.map((ch) => {
                const isCurrentCh = ch.chapter_id === chapter.chapter_id;
                return (
                  <button
                    key={ch.chapter_id}
                    type="button"
                    className={`menu-scene-item${isCurrentCh ? " is-current" : ""}`}
                    aria-current={isCurrentCh ? "page" : undefined}
                    onClick={() => {
                      onSelectChapter(ch.chapter_id);
                      onClose();
                    }}
                  >
                    <span className="menu-scene-num">第{ch.number}章</span>
                    <span className="menu-scene-title">{ch.title}</span>
                    {isCurrentCh && <span className="menu-scene-now">NOW</span>}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="menu-section" aria-label="場面をえらぶ">
          <h3 className="menu-section-title">
            場面をえらぶ（第{chapter.number}章 {chapter.title}）
          </h3>
          <div className="menu-scene-list">
            {chapter.scenes.map((s, idx) => {
              const isCurrent = idx === sceneIndex;
              const isVisited = idx <= maxSceneIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`menu-scene-item${isCurrent ? " is-current" : ""}${isVisited ? " is-visited" : ""}`}
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => {
                    onSelectScene(idx);
                    onClose();
                  }}
                >
                  <span className="menu-scene-num">
                    {String(s.order).padStart(2, "0")}
                  </span>
                  <span className="menu-scene-title">{s.title}</span>
                  {isCurrent && <span className="menu-scene-now">NOW</span>}
                </button>
              );
            })}
          </div>
        </section>

        <div className="menu-footer-actions">
          <button
            type="button"
            className="menu-reset-btn"
            onClick={() => {
              onReset();
              onClose();
            }}
          >
            この本の進捗リセット
          </button>
          <button type="button" className="dialog-ok-btn" onClick={onClose}>
            とじる
          </button>
        </div>
      </div>
    </dialog>
  );
}
