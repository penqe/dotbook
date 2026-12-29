import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { PixelIcon } from "./PixelIcon";

interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface BubblePlacement {
  left: number;
  top: number;
  width: number;
  arrow: "right" | "up" | "down";
  arrowOffset: number;
}

interface LoreCoachmarkProps {
  active: boolean;
  containerRef: React.RefObject<HTMLElement | null>;
  targetEntityId: string | null;
  targetSurface: string | null;
  onCollectTarget: (entityId: string, surface: string) => void;
  onDismiss: () => void;
}

const PAD_X = 4;
const PAD_Y = 4;
const GAP = 14;
const MARGIN = 12;

export function LoreCoachmark({
  active,
  containerRef,
  targetEntityId,
  targetSurface,
  onCollectTarget,
  onDismiss,
}: LoreCoachmarkProps) {
  const maskId = useId();
  const titleId = useId();
  const [rects, setRects] = useState<SpotlightRect[]>([]);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });

  const measure = useCallback(() => {
    if (!active || typeof window === "undefined") {
      setRects([]);
      return;
    }
    const container = containerRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(
      '[data-ftue-target="true"]',
    );
    if (!target) {
      setRects([]);
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rawRects = Array.from(target.getClientRects()).filter(
      (r) => r.width > 1 && r.height > 1,
    );

    const nextRects: SpotlightRect[] = rawRects.map((r) => {
      const left = Math.max(2, r.left - PAD_X);
      const top = Math.max(2, r.top - PAD_Y);
      const right = Math.min(vw - 2, r.right + PAD_X);
      const bottom = Math.min(vh - 2, r.bottom + PAD_Y);
      return {
        left,
        top,
        width: Math.max(8, right - left),
        height: Math.max(8, bottom - top),
      };
    });

    setViewport({ w: vw, h: vh });
    setRects(nextRects);
  }, [active, containerRef]);

  useEffect(() => {
    if (!active) {
      setRects([]);
      return;
    }

    const rafId = requestAnimationFrame(measure);
    const onUpdate = () => measure();

    window.addEventListener("resize", onUpdate);
    window.addEventListener("scroll", onUpdate, true);

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(onUpdate)
        : null;
    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    }

    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) measure();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onUpdate);
      window.removeEventListener("scroll", onUpdate, true);
      window.removeEventListener("keydown", onKeyDown);
      observer?.disconnect();
    };
  }, [active, containerRef, measure, onDismiss, targetEntityId]);

  if (
    !active ||
    !targetEntityId ||
    !targetSurface ||
    rects.length === 0 ||
    viewport.w === 0 ||
    typeof document === "undefined"
  ) {
    return null;
  }

  // Compute union bounding box across wrapped vertical-rl columns
  const unionLeft = Math.min(...rects.map((r) => r.left));
  const unionTop = Math.min(...rects.map((r) => r.top));
  const unionRight = Math.max(...rects.map((r) => r.left + r.width));
  const unionBottom = Math.max(...rects.map((r) => r.top + r.height));
  const primaryRect = rects[0];

  const bubbleWidth = Math.min(252, viewport.w - MARGIN * 2);
  const estBubbleHeight = 138;

  const placement: BubblePlacement = (() => {
    // Prefer placing the bubble to the left of the spotlight (natural for vertical-rl right-to-left reading)
    const spaceLeft = unionLeft - GAP - MARGIN;
    if (spaceLeft >= Math.min(210, bubbleWidth)) {
      const width = Math.min(bubbleWidth, spaceLeft);
      const left = Math.max(MARGIN, unionLeft - GAP - width);
      const idealTop = primaryRect.top + primaryRect.height * 0.25 - 32;
      const top = Math.max(
        MARGIN,
        Math.min(viewport.h - estBubbleHeight - MARGIN, idealTop),
      );
      const targetCenterY = primaryRect.top + Math.min(primaryRect.height / 2, 48);
      const arrowOffset = Math.max(
        18,
        Math.min(estBubbleHeight - 24, targetCenterY - top),
      );
      return { left, top, width, arrow: "right", arrowOffset };
    }

    // Fallback: below spotlight
    if (unionBottom + GAP + estBubbleHeight + MARGIN <= viewport.h) {
      const left = Math.max(
        MARGIN,
        Math.min(
          viewport.w - bubbleWidth - MARGIN,
          (unionLeft + unionRight) / 2 - bubbleWidth / 2,
        ),
      );
      const arrowOffset = Math.max(
        20,
        Math.min(bubbleWidth - 20, (unionLeft + unionRight) / 2 - left),
      );
      return {
        left,
        top: unionBottom + GAP,
        width: bubbleWidth,
        arrow: "up",
        arrowOffset,
      };
    }

    // Fallback: above spotlight
    const left = Math.max(
      MARGIN,
      Math.min(
        viewport.w - bubbleWidth - MARGIN,
        (unionLeft + unionRight) / 2 - bubbleWidth / 2,
      ),
    );
    const arrowOffset = Math.max(
      20,
      Math.min(bubbleWidth - 20, (unionLeft + unionRight) / 2 - left),
    );
    return {
      left,
      top: Math.max(MARGIN, unionTop - GAP - estBubbleHeight),
      width: bubbleWidth,
      arrow: "down",
      arrowOffset,
    };
  })();

  const handleTrigger = () => {
    onCollectTarget(targetEntityId, targetSurface);
  };

  return createPortal(
    <div className="coachmark-layer" role="presentation">
      {/* Full-viewport dimmed backdrop with sharp spotlight cutouts for each wrapped line */}
      <svg
        className="coachmark-backdrop"
        width={viewport.w}
        height={viewport.h}
        viewBox={`0 0 ${viewport.w} ${viewport.h}`}
        aria-hidden="true"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="white" />
            {rects.map((r, i) => (
              <rect
                key={i}
                x={r.left}
                y={r.top}
                width={r.width}
                height={r.height}
                rx="2"
                fill="black"
              />
            ))}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={viewport.w}
          height={viewport.h}
          fill="rgba(14, 17, 24, 0.74)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Interactive hotspots directly over the spotlighted LORE text columns */}
      {rects.map((r, i) => (
        <button
          key={i}
          type="button"
          className="coachmark-hotspot"
          style={{
            left: `${r.left}px`,
            top: `${r.top}px`,
            width: `${r.width}px`,
            height: `${r.height}px`,
          }}
          aria-label={`「${targetSurface}」をタップしてLOREを採集`}
          onClick={handleTrigger}
        />
      ))}

      {/* 8-bit RPG callout bubble pointing to the spotlighted LORE */}
      <div
        className={`coachmark-bubble arrow-${placement.arrow}`}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        style={{
          left: `${placement.left}px`,
          top: `${placement.top}px`,
          width: `${placement.width}px`,
          ["--arrow-offset" as string]: `${placement.arrowOffset}px`,
        }}
      >
        <div className="coachmark-head">
          <span className="coachmark-hand" aria-hidden="true">
            <PixelIcon name="tap_hand" size={14} />
          </span>
          <h2 id={titleId} className="coachmark-title">
            LORE をみつけよう！
          </h2>
        </div>

        <p className="coachmark-body">
          光ることばをタップすると、登場人物・場所・ことばを<strong>ずかん</strong>に採集できます。
        </p>

        <div className="coachmark-foot">
          <span className="coachmark-cta">▶ 光ることばをタップ！</span>
          <button
            type="button"
            className="coachmark-skip"
            onClick={onDismiss}
          >
            スキップ
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
