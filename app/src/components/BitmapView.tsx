import { useEffect, useRef, useState } from "react";
import type { BlockStage } from "@dotbook/core";
import {
  renderPuppetryFrame,
  STAGE_H,
  STAGE_W,
} from "../stage/stageEngine";
import { PixelIcon } from "./PixelIcon";

interface BitmapViewProps {
  choreography: string;
  stage?: BlockStage;
  alt: string;
  title: string;
  chapterNumber?: number;
  sceneOrder: number;
  totalScenes: number;
  sceneEntityIds: string[];
  collectedIds: Set<string>;
  isFtueActive?: boolean;
  onOpenMenu?: () => void;
}

/**
 * bitmap-view console:
 * - Center: 224x128 (28x16 tiles of 8x8px), strict 512-color (RGB 8-step),
 *   2:1 isometric voxel block diorama with back-to-front buildup wipe & 16x24px SD puppetry
 *   with jagged bitmap-font stage title overlaid inside the viewport
 * - Left bezel: per-scene LORE collection gauge slots
 * - Right bezel: scene counter (tappable for scene menu), play/pause toggle & 512C lamp
 */
export function BitmapView({
  choreography,
  stage,
  alt,
  title,
  chapterNumber = 1,
  sceneOrder,
  totalScenes,
  sceneEntityIds,
  collectedIds,
  isFtueActive = false,
  onOpenMenu,
}: BitmapViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (!playing || prefersReduced) {
      // Render peak narrative post-buildup frame when paused or reduced-motion is active
      renderPuppetryFrame(ctx, choreography, 5200, stage);
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      renderPuppetryFrame(ctx, choreography, now - start, stage);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [choreography, stage, playing]);

  const collectedInScene = sceneEntityIds.filter((id) =>
    collectedIds.has(id),
  ).length;
  const allCollected =
    sceneEntityIds.length > 0 && collectedInScene === sceneEntityIds.length;

  return (
    <figure className="bitmap-view" aria-label={alt}>
      <div className="bitmap-console">
        {/* Left 8-bit gauge panel: LORE collection slots */}
        <div
          className={`bitmap-side bitmap-side-left${isFtueActive ? " is-ftue" : ""}`}
          aria-label={`この場面の LORE ${collectedInScene} / ${sceneEntityIds.length}`}
        >
          <span className="side-label">LORE</span>
          <div className="side-slots">
            {sceneEntityIds.map((id) => {
              const done = collectedIds.has(id);
              return (
                <span
                  key={id}
                  className={`side-slot${done ? " done" : ""}`}
                  aria-hidden="true"
                />
              );
            })}
          </div>
          <span className={`side-count${allCollected ? " all-done" : ""}`}>
            {collectedInScene}/{sceneEntityIds.length}
          </span>
        </div>

        {/* Center 224x128 (28x16 8px tiles) 512-color RPG puppetry stage */}
        <div className="bitmap-screen">
          <canvas
            ref={canvasRef}
            className="bitmap-canvas"
            width={STAGE_W}
            height={STAGE_H}
            role="img"
            aria-label={alt}
          />
          <figcaption className="bitmap-stage-title">
            <span className="bitmap-stage-title-text">{title}</span>
          </figcaption>
        </div>

        {/* Right 8-bit gauge panel: scene counter, play/pause & 512C lamp */}
        <div className="bitmap-side bitmap-side-right">
          <span className="side-label">CH.{chapterNumber}</span>
          <button
            type="button"
            className="side-scene-btn"
            aria-label={`場面 ${sceneOrder} / ${totalScenes}（タップで場面選択）`}
            onClick={onOpenMenu}
          >
            <span className="side-scene-num">
              {String(sceneOrder).padStart(2, "0")}
              <small>/{String(totalScenes).padStart(2, "0")}</small>
            </span>
          </button>
          <button
            type="button"
            className="side-play-btn"
            aria-label={playing ? "操演を一時停止" : "操演を再生"}
            onClick={() => setPlaying((p) => !p)}
          >
            <PixelIcon name={playing ? "pause" : "play"} size={12} />
          </button>
          <span className="side-lamp-row" aria-hidden="true">
            <span className="side-led" />
            <span>512C</span>
          </span>
        </div>
      </div>
    </figure>
  );
}
