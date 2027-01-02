import { useEffect, useRef } from "react";
import {
  renderSpecimenFrame,
  SPECIMEN_H,
  SPECIMEN_W,
} from "../stage/specimenRenderer";

interface SpecimenViewProps {
  entityId: string;
  roles?: readonly string[];
  locked?: boolean;
  scale?: 2 | 3;
  animated?: boolean;
  celebrate?: boolean;
  className?: string;
}

/**
 * Miniature isometric diorama specimen canvas matching BitmapView's 512-color
 * voxel blocks and 16x24 character sprites at exact integer pixel scaling.
 */
export function SpecimenView({
  entityId,
  roles,
  locked = false,
  scale = 2,
  animated = false,
  celebrate = false,
  className,
}: SpecimenViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const shouldAnimate = animated && !locked && !reduceMotion;

    renderSpecimenFrame(ctx, {
      entityId,
      roles,
      locked,
      elapsedMs: 0,
      celebrate,
    });

    if (!shouldAnimate) return;

    let rafId = 0;
    const start = performance.now();
    let lastDraw = 0;

    const tick = (now: number) => {
      // Lightweight ~8fps cadence matches BitmapView's crisp retro step feel
      if (now - lastDraw >= 120) {
        lastDraw = now;
        renderSpecimenFrame(ctx, {
          entityId,
          roles,
          locked,
          elapsedMs: now - start,
          celebrate,
        });
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [entityId, roles, locked, animated, celebrate]);

  return (
    <canvas
      ref={canvasRef}
      width={SPECIMEN_W}
      height={SPECIMEN_H}
      aria-hidden="true"
      className={className ? `specimen-canvas ${className}` : "specimen-canvas"}
      style={{
        width: SPECIMEN_W * scale,
        height: SPECIMEN_H * scale,
      }}
    />
  );
}
