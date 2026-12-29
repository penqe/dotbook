import { useEffect, useRef } from "react";
import type { CompiledChapter, CompiledScene } from "@dotbook/core";
import { BitmapView } from "./BitmapView";
import { KentenText } from "./KentenText";
import { PixelIcon } from "./PixelIcon";
import type { OriginalDisplayMode } from "./MenuModal";

interface SceneReaderProps {
  chapter: CompiledChapter;
  sceneIndex: number;
  collectedIds: Set<string>;
  originalMode: OriginalDisplayMode;
  showLoreFtue: boolean;
  onDismissLoreFtue: () => void;
  onSelectScene: (index: number) => void;
  onSelectEntity: (entityId: string, surface: string) => void;
  onOpenMenu: () => void;
  onOpenDex: () => void;
}

export function SceneReader({
  chapter,
  sceneIndex,
  collectedIds,
  originalMode,
  showLoreFtue,
  onDismissLoreFtue,
  onSelectScene,
  onSelectEntity,
  onOpenMenu,
  onOpenDex,
}: SceneReaderProps) {
  const modernScrollRef = useRef<HTMLDivElement>(null);
  const originalScrollRef = useRef<HTMLDivElement>(null);
  const syncingSourceRef = useRef<"modern" | "original" | null>(null);
  const rafUnlockRef = useRef<number>(0);
  const scene: CompiledScene = chapter.scenes[sceneIndex];
  const prevScene = sceneIndex > 0 ? chapter.scenes[sceneIndex - 1] : null;
  const nextScene =
    sceneIndex < chapter.scenes.length - 1
      ? chapter.scenes[sceneIndex + 1]
      : null;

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

    const ratio = Math.min(
      1,
      Math.max(0, Math.abs(fromEl.scrollLeft) / fromMax),
    );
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
      <BitmapView
        choreography={scene.art.choreography ?? `kuniumi-0${scene.order}`}
        alt={scene.art.alt}
        title={scene.title}
        sceneOrder={scene.order}
        totalScenes={chapter.scenes.length}
        sceneEntityIds={scene.entityIds}
        collectedIds={collectedIds}
        isFtueActive={showLoreFtue}
        onOpenMenu={onOpenMenu}
      />

      {showLoreFtue && (
        <aside
          className="ftue-guide"
          role="region"
          aria-label="LORE採集ガイド"
        >
          <span className="ftue-guide-icon" aria-hidden="true">
            <PixelIcon name="tap_hand" size={14} />
          </span>
          <p className="ftue-guide-text">
            <span className="ftue-guide-badge">LORE</span>
            <span>
              光ることばをタップすると、神さま・島・ことばを図鑑に採集できます
            </span>
          </p>
          <button
            type="button"
            className="ftue-guide-close"
            aria-label="採集ガイドをとじる"
            onClick={onDismissLoreFtue}
          >
            <PixelIcon name="close" size={12} />
          </button>
        </aside>
      )}

      <div className="reader-body">
        {/* Stacked vertical-rl parallel stage: Top = Modern, Bottom = Original Kojiki */}
        <div className="parallel-stage" aria-label="現代文と原文の縦組み対照">
          <div
            ref={modernScrollRef}
            className="vertical-tier tier-modern"
            aria-label="現代文（縦組み）"
            onScroll={() => syncScroll("modern")}
          >
            {prevScene && (
              <button
                type="button"
                className="scroll-edge-nav prev"
                aria-label={`まえの場面へ: ${prevScene.title}`}
                onClick={() => onSelectScene(sceneIndex - 1)}
              >
                <PixelIcon name="arrow_right" size={12} />
                <span className="scroll-edge-label">まえの場面</span>
              </button>
            )}

            <p className="vertical-prose prose-modern">
              <KentenText
                tokens={scene.modernTokens}
                collectedIds={collectedIds}
                highlightFirstUncollected={showLoreFtue}
                onSelectEntity={onSelectEntity}
              />
            </p>

            {nextScene ? (
              <button
                type="button"
                className="scroll-edge-nav next"
                aria-label={`つぎの場面へ: ${nextScene.title}`}
                onClick={() => onSelectScene(sceneIndex + 1)}
              >
                <span className="scroll-edge-label">つぎの場面へ</span>
                <span className="scroll-edge-sub">{nextScene.title}</span>
                <PixelIcon name="arrow_left" size={12} />
              </button>
            ) : (
              <button
                type="button"
                className="scroll-edge-nav next is-finish"
                aria-label="第1章おわり・ずかんを見る"
                onClick={onOpenDex}
              >
                <span className="scroll-edge-label">第1章おわり</span>
                <span className="scroll-edge-sub">ずかんを見る</span>
                <PixelIcon name="nav_dex" size={14} />
              </button>
            )}
          </div>

          <div
            ref={originalScrollRef}
            className="vertical-tier tier-original"
            aria-label="古事記 原文（縦組み）"
            onScroll={() => syncScroll("original")}
          >
            {originalMode === "kanbun" || !scene.readingTokens ? (
              <p className="vertical-prose prose-original">
                <KentenText
                  tokens={scene.originalTokens}
                  collectedIds={collectedIds}
                  onSelectEntity={onSelectEntity}
                />
              </p>
            ) : (
              <p className="vertical-prose prose-reading">
                <KentenText
                  tokens={scene.readingTokens}
                  collectedIds={collectedIds}
                  onSelectEntity={onSelectEntity}
                />
              </p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
