import { useEffect, useRef } from "react";
import type { CompiledChapter } from "@dotbook/core";
import { PixelIcon } from "./PixelIcon";

export type OriginalDisplayMode = "kanbun" | "reading";

interface MenuModalProps {
  open: boolean;
  chapter: CompiledChapter;
  sceneIndex: number;
  maxSceneIndex: number;
  originalMode: OriginalDisplayMode;
  onChangeOriginalMode: (mode: OriginalDisplayMode) => void;
  onSelectScene: (index: number) => void;
  onReset: () => void;
  onClose: () => void;
}

export function MenuModal({
  open,
  chapter,
  sceneIndex,
  maxSceneIndex,
  originalMode,
  onChangeOriginalMode,
  onSelectScene,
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

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className="acquire-dialog menu-dialog"
      closedby="any"
      aria-labelledby="menu-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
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
        <section className="menu-section" aria-label="原文表示切替">
          <h3 className="menu-section-title">古事記（下段）の表示</h3>
          <div className="menu-mode-switch" role="group" aria-label="原文表示切替">
            <button
              type="button"
              className="menu-mode-btn"
              aria-pressed={originalMode === "kanbun"}
              onClick={() => onChangeOriginalMode("kanbun")}
            >
              原文（漢文）
            </button>
            <button
              type="button"
              className="menu-mode-btn"
              aria-pressed={originalMode === "reading"}
              onClick={() => onChangeOriginalMode("reading")}
            >
              書き下し
            </button>
          </div>
        </section>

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
            はじめから（進捗リセット）
          </button>
          <button type="button" className="dialog-ok-btn" onClick={onClose}>
            とじる
          </button>
        </div>
      </div>
    </dialog>
  );
}
