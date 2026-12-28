import { useEffect, useRef, useState } from "react";
import type { CompiledChapter, CompiledScene } from "@dotbook/core";
import { BitmapView } from "./BitmapView";
import { KentenText } from "./KentenText";
import { PixelIcon } from "./PixelIcon";

interface SceneReaderProps {
  chapter: CompiledChapter;
  sceneIndex: number;
  maxSceneIndex: number;
  collectedIds: Set<string>;
  onSelectScene: (index: number) => void;
  onSelectEntity: (entityId: string, surface: string) => void;
}

export function SceneReader({
  chapter,
  sceneIndex,
  maxSceneIndex,
  collectedIds,
  onSelectScene,
  onSelectEntity,
}: SceneReaderProps) {
  const [originalMode, setOriginalMode] = useState<"kanbun" | "reading">(
    "kanbun",
  );
  const modernScrollRef = useRef<HTMLDivElement>(null);
  const originalScrollRef = useRef<HTMLDivElement>(null);
  const syncingSourceRef = useRef<"modern" | "original" | null>(null);
  const rafUnlockRef = useRef<number>(0);
  const scene: CompiledScene = chapter.scenes[sceneIndex];

  const syncScroll = (source: "modern" | "original") => {
    if (syncingSourceRef.current && syncingSourceRef.current !== source) {
      return;
    }
    const fromEl =
      source === "modern" ? modernScrollRef.current : originalScrollRef.current;
    const toEl =
      source === "modern" ? originalScrollRef.current : modernScrollRef.current;
    if (!fromEl || !toEl) return;

    const fromMax = fromEl.scrollWidth - fromEl.clientWidth;
    const toMax = toEl.scrollWidth - toEl.clientWidth;
    if (fromMax <= 0 || toMax <= 0) return;

    const ratio = Math.min(1, Math.max(0, Math.abs(fromEl.scrollLeft) / fromMax));
    syncingSourceRef.current = source;
    toEl.scrollLeft = -(ratio * toMax);

    cancelAnimationFrame(rafUnlockRef.current);
    rafUnlockRef.current = requestAnimationFrame(() => {
      syncingSourceRef.current = null;
    });
  };

  useEffect(() => {
    if (modernScrollRef.current) modernScrollRef.current.scrollLeft = 0;
    if (originalScrollRef.current) originalScrollRef.current.scrollLeft = 0;
  }, [sceneIndex]);

  // Keep original/reading scroll aligned with modern tier when toggling mode
  useEffect(() => {
    syncScroll("modern");
  }, [originalMode]);

  useEffect(() => {
    return () => cancelAnimationFrame(rafUnlockRef.current);
  }, []);

  return (
    <article className="pixel-box reader-card" aria-label="絵物語ビューア">
      <div className="scene-header">
        <span className="scene-step-badge">
          SCENE {scene.order} / {chapter.scenes.length}
        </span>
        <h2 className="scene-title">{scene.title}</h2>
      </div>

      <BitmapView
        choreography={scene.art.choreography ?? `kuniumi-0${scene.order}`}
        alt={scene.art.alt}
        caption={scene.art.caption}
        sceneOrder={scene.order}
        totalScenes={chapter.scenes.length}
        sceneEntityIds={scene.entityIds}
        collectedIds={collectedIds}
      />

      <div className="reader-body">
        {/* Stacked vertical-rl parallel stage: Top = Modern, Bottom = Original Kojiki */}
        <div className="parallel-stage" aria-label="現代文と原文の縦組み対照">
          <div className="tier-bar">
            <span className="tier-badge modern">現代文</span>
            <span className="tier-hint">光る LORE をタップで採集</span>
          </div>
          <div
            ref={modernScrollRef}
            className="vertical-tier tier-modern"
            aria-label="現代文（縦組み）"
            onScroll={() => syncScroll("modern")}
          >
            <p className="vertical-prose prose-modern">
              <KentenText
                tokens={scene.modernTokens}
                collectedIds={collectedIds}
                onSelectEntity={onSelectEntity}
              />
            </p>
          </div>

          <div className="tier-bar tier-bar-original">
            <span className="tier-badge original">古事記・原文</span>
            {scene.original_reading && (
              <div className="mode-switch" role="group" aria-label="原文表示切替">
                <button
                  type="button"
                  className="mode-btn"
                  aria-pressed={originalMode === "kanbun"}
                  onClick={() => setOriginalMode("kanbun")}
                >
                  原文
                </button>
                <button
                  type="button"
                  className="mode-btn"
                  aria-pressed={originalMode === "reading"}
                  onClick={() => setOriginalMode("reading")}
                >
                  書き下し
                </button>
              </div>
            )}
          </div>
          <div
            ref={originalScrollRef}
            className="vertical-tier tier-original"
            aria-label="古事記 原文（縦組み）"
            onScroll={() => syncScroll("original")}
          >
            {originalMode === "kanbun" ? (
              <p className="vertical-prose prose-original">
                <KentenText
                  tokens={scene.originalTokens}
                  collectedIds={collectedIds}
                  onSelectEntity={onSelectEntity}
                />
              </p>
            ) : (
              <p className="vertical-prose prose-reading">
                {scene.original_reading}
              </p>
            )}
          </div>
        </div>
      </div>

      <footer className="scene-footer">
        <button
          type="button"
          className={`nav-btn${sceneIndex < chapter.scenes.length - 1 ? " primary" : ""}`}
          disabled={sceneIndex === chapter.scenes.length - 1}
          onClick={() => onSelectScene(sceneIndex + 1)}
        >
          <PixelIcon name="arrow_left" size={14} />
          <span>つぎへ</span>
        </button>

        <div className="scene-dots" aria-label="シーン移動（右から左へ進みます）">
          {chapter.scenes.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className={`scene-dot${
                idx === sceneIndex
                  ? " active"
                  : idx <= maxSceneIndex
                    ? " visited"
                    : ""
              }`}
              aria-label={`シーン${s.order}: ${s.title}`}
              aria-current={idx === sceneIndex ? "step" : undefined}
              onClick={() => onSelectScene(idx)}
            />
          ))}
        </div>

        <button
          type="button"
          className="nav-btn"
          disabled={sceneIndex === 0}
          onClick={() => onSelectScene(sceneIndex - 1)}
        >
          <span>まえへ</span>
          <PixelIcon name="arrow_right" size={14} />
        </button>
      </footer>
    </article>
  );
}
