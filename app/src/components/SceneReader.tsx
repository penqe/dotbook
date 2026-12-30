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
  const activeDriverRef = useRef<"modern" | "original" | null>(null);
  const unlockTimerRef = useRef<number | null>(null);
  const programmaticTargetRef = useRef<{
    modern: number | null;
    original: number | null;
  }>({ modern: null, original: null });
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

  const scheduleDriverRelease = () => {
    if (unlockTimerRef.current !== null) {
      window.clearTimeout(unlockTimerRef.current);
    }
    unlockTimerRef.current = window.setTimeout(() => {
      activeDriverRef.current = null;
      programmaticTargetRef.current.modern = null;
      programmaticTargetRef.current.original = null;
      unlockTimerRef.current = null;
    }, 180);
  };

  const claimScrollDriver = (source: "modern" | "original") => {
    activeDriverRef.current = source;
    programmaticTargetRef.current[source] = null;
    scheduleDriverRelease();
  };

  const syncScroll = (source: "modern" | "original") => {
    if (!showLowerTier) return;
    const other: "modern" | "original" =
      source === "modern" ? "original" : "modern";
    const fromEl =
      source === "modern" ? modernScrollRef.current : originalScrollRef.current;
    const toEl =
      source === "modern" ? originalScrollRef.current : modernScrollRef.current;
    if (!fromEl || !toEl) return;

    // Ignore scroll events fired as a synthetic echo of our own programmatic assignment
    const expected = programmaticTargetRef.current[source];
    if (expected !== null && Math.abs(fromEl.scrollLeft - expected) <= 3) {
      programmaticTargetRef.current[source] = null;
      return;
    }

    // Never let the follower pane push back on the pane the user is actively scrolling
    if (activeDriverRef.current && activeDriverRef.current !== source) {
      return;
    }
    activeDriverRef.current = source;
    scheduleDriverRelease();

    const fromMax = fromEl.scrollWidth - fromEl.clientWidth;
    const toMax = toEl.scrollWidth - toEl.clientWidth;
    if (fromMax <= 0 || toMax <= 0) return;

    const ratio = Math.min(
      1,
      Math.max(0, Math.abs(fromEl.scrollLeft) / fromMax),
    );
    const targetLeft = Math.round(-(ratio * toMax));
    if (Math.abs(toEl.scrollLeft - targetLeft) >= 2) {
      programmaticTargetRef.current[other] = targetLeft;
      toEl.scrollLeft = targetLeft;
    }
  };

  useEffect(() => {
    activeDriverRef.current = null;
    programmaticTargetRef.current = { modern: null, original: null };
    if (modernScrollRef.current) modernScrollRef.current.scrollLeft = 0;
    if (originalScrollRef.current) originalScrollRef.current.scrollLeft = 0;
  }, [chapter.chapter_id, sceneIndex]);

  // Keep lower tier scroll aligned with upper tier when switching display modes
  useEffect(() => {
    if (showLowerTier) {
      activeDriverRef.current = "modern";
      syncScroll("modern");
    }
  }, [lowerTierMode.id, showLowerTier]);

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current !== null) {
        window.clearTimeout(unlockTimerRef.current);
      }
    };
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
            onPointerDown={() => claimScrollDriver("modern")}
            onTouchStart={() => claimScrollDriver("modern")}
            onWheel={() => claimScrollDriver("modern")}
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
              onPointerDown={() => claimScrollDriver("original")}
              onTouchStart={() => claimScrollDriver("original")}
              onWheel={() => claimScrollDriver("original")}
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
