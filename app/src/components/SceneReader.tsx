import { useEffect, useMemo, useRef } from "react";
import type {
  CompiledChapter,
  CompiledScene,
  LowerTierModeOption,
} from "@dotbook/core";
import { getLowerTierTokens } from "@dotbook/core";
import { BitmapView } from "./BitmapView";
import { KentenText } from "./KentenText";
import { LoreCoachmark } from "./LoreCoachmark";
import { PixelIcon } from "./PixelIcon";

interface SceneReaderProps {
  chapter: CompiledChapter;
  sceneIndex: number;
  collectedIds: Set<string>;
  discoveredSurfaces: Record<string, string[]>;
  lowerTierMode: LowerTierModeOption;
  nextChapter?: { number: number; title: string } | null;
  showLoreFtue: boolean;
  onDismissLoreFtue: () => void;
  onSelectScene: (index: number) => void;
  onNextChapter?: () => void;
  onSelectEntity: (entityId: string, surface: string) => void;
  onOpenMenu: () => void;
  onOpenDex: () => void;
}

export function SceneReader({
  chapter,
  sceneIndex,
  collectedIds,
  discoveredSurfaces,
  lowerTierMode,
  nextChapter = null,
  showLoreFtue,
  onDismissLoreFtue,
  onSelectScene,
  onNextChapter,
  onSelectEntity,
  onOpenMenu,
  onOpenDex,
}: SceneReaderProps) {
  const modernScrollRef = useRef<HTMLDivElement>(null);
  const originalScrollRef = useRef<HTMLDivElement>(null);
  const syncingSourceRef = useRef<"modern" | "original" | null>(null);
  const rafUnlockRef = useRef<number>(0);
  const scene: CompiledScene =
    chapter.scenes[sceneIndex] ?? chapter.scenes[0];
  const prevScene = sceneIndex > 0 ? chapter.scenes[sceneIndex - 1] : null;
  const nextScene =
    sceneIndex < chapter.scenes.length - 1
      ? chapter.scenes[sceneIndex + 1]
      : null;

  const lowerTokens = useMemo(
    () => getLowerTierTokens(scene, lowerTierMode),
    [scene, lowerTierMode],
  );
  const showLowerTier = lowerTierMode.kind !== "off" && lowerTokens !== null;
  const isCommentary = lowerTierMode.kind === "commentary";

  const ftueTarget = useMemo(() => {
    if (!showLoreFtue) return null;
    for (const token of scene.modernTokens) {
      if (token.type === "kenten" && !collectedIds.has(token.entityId)) {
        return { entityId: token.entityId, surface: token.surface };
      }
    }
    return null;
  }, [showLoreFtue, scene.modernTokens, collectedIds]);

  const syncScroll = (source: "modern" | "original") => {
    if (!showLowerTier) return;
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
  }, [chapter.chapter_id, sceneIndex]);

  // Keep lower tier scroll aligned with upper tier when switching display modes
  useEffect(() => {
    if (showLowerTier) {
      syncScroll("modern");
    }
  }, [lowerTierMode.id, showLowerTier]);

  useEffect(() => {
    return () => cancelAnimationFrame(rafUnlockRef.current);
  }, []);

  const lowerProseClass = (() => {
    if (isCommentary || lowerTierMode.style === "note") {
      return "vertical-prose prose-commentary";
    }
    if (lowerTierMode.style === "modern") {
      return "vertical-prose prose-modern";
    }
    if (lowerTierMode.source === "original" || lowerTierMode.id === "kanbun") {
      return "vertical-prose prose-original";
    }
    return "vertical-prose prose-reading";
  })();

  return (
    <article className="pixel-box reader-card" aria-label="絵物語ビューア">
      <BitmapView
        choreography={scene.art.choreography ?? `kuniumi-0${scene.order}`}
        stage={scene.art.stage}
        alt={scene.art.alt}
        title={scene.title}
        chapterNumber={chapter.number}
        sceneOrder={scene.order}
        totalScenes={chapter.scenes.length}
        sceneEntityIds={scene.entityIds}
        collectedIds={collectedIds}
        isFtueActive={showLoreFtue}
        onOpenMenu={onOpenMenu}
      />

      <div className="reader-body">
        {/* Stacked vertical-rl stage: Top = Main story, Bottom = Configurable lower tier (parallel / commentary / off) */}
        <div
          className={`parallel-stage${showLowerTier ? "" : " is-single-tier"}`}
          aria-label={
            showLowerTier
              ? `本文と${lowerTierMode.label}の縦組み表示`
              : "本文（1段集中・縦組み）"
          }
        >
          <div
            ref={modernScrollRef}
            className={`vertical-tier tier-modern${showLowerTier ? "" : " is-single-tier"}`}
            aria-label="本文（縦組み）"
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
                discoveredSurfaces={discoveredSurfaces}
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
            ) : nextChapter && onNextChapter ? (
              <button
                type="button"
                className="scroll-edge-nav next is-finish"
                aria-label={`第${nextChapter.number}章へ: ${nextChapter.title}`}
                onClick={onNextChapter}
              >
                <span className="scroll-edge-label">
                  第{nextChapter.number}章へ
                </span>
                <span className="scroll-edge-sub">{nextChapter.title}</span>
                <PixelIcon name="arrow_left" size={12} />
              </button>
            ) : (
              <button
                type="button"
                className="scroll-edge-nav next is-finish"
                aria-label={`第${chapter.number}章おわり・ずかんを見る`}
                onClick={onOpenDex}
              >
                <span className="scroll-edge-label">
                  第{chapter.number}章おわり
                </span>
                <span className="scroll-edge-sub">ずかんを見る</span>
                <PixelIcon name="nav_dex" size={14} />
              </button>
            )}
          </div>

          {showLowerTier && lowerTokens && (
            <div
              ref={originalScrollRef}
              className={`vertical-tier tier-original${isCommentary ? " tier-commentary" : ""}`}
              aria-label={`${lowerTierMode.label}（縦組み）`}
              onScroll={() => syncScroll("original")}
            >
              {isCommentary && (
                <div className="tier-mode-tag" aria-hidden="true">
                  <PixelIcon name="note" size={12} />
                  <span>{lowerTierMode.label}</span>
                </div>
              )}
              <p className={lowerProseClass}>
                <KentenText
                  tokens={lowerTokens}
                  collectedIds={collectedIds}
                  discoveredSurfaces={discoveredSurfaces}
                  onSelectEntity={onSelectEntity}
                />
              </p>
            </div>
          )}
        </div>
      </div>
      <LoreCoachmark
        active={showLoreFtue}
        containerRef={modernScrollRef}
        targetEntityId={ftueTarget?.entityId ?? null}
        targetSurface={ftueTarget?.surface ?? null}
        onCollectTarget={onSelectEntity}
        onDismiss={onDismissLoreFtue}
      />
    </article>
  );
}
