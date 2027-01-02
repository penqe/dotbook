import type { BackdropMood, StageEffect, WaterReflectionPreset } from "@dotbook/core";
import { PAL512 } from "../blockCatalog";
import { px } from "../isoPrimitives";
import { STAGE_H, STAGE_W } from "./metrics";

const BAYER2 = [
  [0.125, 0.625],
  [0.875, 0.375],
] as const;

function bayer2(x: number, y: number): number {
  return BAYER2[y & 1][x & 1];
}

interface WaterReflectionPalette {
  horizonOuter: string;
  horizonInner: string;
  horizonOrb: string;
  outer: string;
  mid: string;
  core: string;
  spark: string;
}

function resolveWaterReflectionPreset(
  preset: WaterReflectionPreset | undefined,
  mood: BackdropMood,
): Exclude<WaterReflectionPreset, "auto"> {
  if (preset && preset !== "auto") return preset;
  if (mood === "ocean_dusk") return "dusk";
  if (mood === "ocean_dawn") return "dawn";
  if (mood === "snow_night") return "moon";
  return "day";
}

function getWaterReflectionPalette(
  preset: Exclude<WaterReflectionPreset, "auto">,
): WaterReflectionPalette {
  switch (preset) {
    case "dusk":
      return {
        horizonOuter: PAL512.duskGlow,
        horizonInner: PAL512.duskWave,
        horizonOrb: PAL512.duskAmber,
        outer: PAL512.duskGlow,
        mid: PAL512.duskAmber,
        core: PAL512.windowGlow,
        spark: PAL512.goldLight,
      };
    case "dawn":
      return {
        horizonOuter: PAL512.dawnBlush,
        horizonInner: PAL512.dawnGold,
        horizonOrb: PAL512.goldLight,
        outer: PAL512.dawnBlush,
        mid: PAL512.dawnGold,
        core: PAL512.goldLight,
        spark: PAL512.white,
      };
    case "moon":
      return {
        horizonOuter: PAL512.moonHalo,
        horizonInner: PAL512.cloudLine,
        horizonOrb: PAL512.snowLeft,
        outer: PAL512.cloudLine,
        mid: PAL512.snowRight,
        core: PAL512.snowLeft,
        spark: PAL512.white,
      };
    case "day":
    default:
      return {
        horizonOuter: PAL512.seaMid,
        horizonInner: PAL512.seaLight,
        horizonOrb: PAL512.seaFoam,
        outer: PAL512.seaLight,
        mid: PAL512.seaFoam,
        core: PAL512.snowLeft,
        spark: PAL512.white,
      };
  }
}

/**
 * Draws a reusable 512-color isometric sun/moon glitter path ("光の道") on water.
 * - Anchors the light source on the horizon with an optional wide, dithered horizon glow.
 * - Projects perspective-foreshortened 1px horizontal shimmer scanlines: tightly packed
 *   and narrow near the horizon, progressively widening with darker water troughs and
 *   fragmented horizontal wave-crest dashes toward the foreground.
 * - Synchronizes horizontal sway, dash breathing, and sparkle drift with the 6-tick wave cycle.
 * - Produces a balanced, natural still composition at any tick (including reduced-motion).
 */
export function drawWaterReflection(
  ctx: CanvasRenderingContext2D,
  eff: Extract<StageEffect, { type: "water_reflection" }>,
  mood: BackdropMood,
  tick: number,
) {
  if (eff.enabled === false) return;

  const resolvedPreset = resolveWaterReflectionPreset(eff.preset, mood);
  const pal = getWaterReflectionPalette(resolvedPreset);
  const sourceX = Math.max(
    0,
    Math.min(STAGE_W - 1, Math.round(eff.sourceX ?? STAGE_W / 2)),
  );
  const defaultHorizonY = mood === "snow_night" ? 72 : 14;
  const horizonY = Math.max(
    0,
    Math.min(STAGE_H - 8, Math.round(eff.horizonY ?? defaultHorizonY)),
  );
  const endY = Math.max(
    horizonY + 8,
    Math.min(STAGE_H, Math.round(eff.endY ?? STAGE_H)),
  );
  const intensity = Math.max(0.4, Math.min(1.6, eff.intensity ?? 1));
  const showGlow = eff.horizonGlow !== false;

  const flushRun = (y: number, runX: number, runW: number, col: string | null) => {
    if (col && runW > 0) {
      px(ctx, runX, y, runW, 1, col);
    }
  };

  // A. Wide, low-profile dithered horizon afterglow above the waterline
  if (showGlow && horizonY >= 4) {
    const glowH = Math.min(horizonY, Math.round(9 * intensity));
    const glowRx = Math.max(16, Math.round(46 * intensity));
    const rimRx = Math.max(5, Math.round(11 * intensity));
    const xStart = Math.max(0, Math.floor(sourceX - glowRx));
    const xEnd = Math.min(STAGE_W - 1, Math.ceil(sourceX + glowRx));

    for (let y = horizonY - glowH; y < horizonY; y++) {
      const distFromHorizon = horizonY - 1 - y; // 0 right on waterline
      const ny = distFromHorizon / Math.max(1, glowH);
      let runCol: string | null = null;
      let runStart = xStart;

      for (let x = xStart; x <= xEnd; x++) {
        const dx = Math.abs(x - sourceX);
        const dist = Math.hypot(dx / glowRx, Math.pow(ny, 0.85) * 1.12);
        const falloff = 1 - dist;
        let col: string | null = null;

        if (distFromHorizon === 0 && dx <= rimRx * 0.45) {
          col = pal.core;
        } else if (distFromHorizon <= 1 && dx <= rimRx * (1 - distFromHorizon * 0.35)) {
          col =
            dx / rimRx + (bayer2(x, y) - 0.5) * 0.28 < 0.72
              ? pal.horizonOrb
              : pal.horizonInner;
        } else if (falloff > 0) {
          const dithered = falloff + (bayer2(x, y) - 0.5) * 0.36;
          if (dithered > 0.64) {
            col = pal.horizonInner;
          } else if (dithered > 0.3) {
            col = pal.horizonOuter;
          }
        }

        if (col !== runCol) {
          flushRun(y, runStart, x - runStart, runCol);
          runCol = col;
          runStart = x;
        }
      }
      flushRun(y, runStart, xEnd + 1 - runStart, runCol);
    }
  }

  // Helper to draw a graded 1px horizontal shimmer dash (outer -> mid -> core -> spark)
  const drawShimmerDash = (
    y: number,
    centerX: number,
    halfW: number,
    peakLevel: number, // 1=outer, 2=mid, 3=core, 4=spark
    sparkOffsetPx: number,
  ) => {
    const hw = Math.floor(halfW);
    if (hw < 0) return;
    const x0 = Math.max(0, Math.round(centerX - hw));
    const x1 = Math.min(STAGE_W - 1, Math.round(centerX + hw));
    if (x0 > x1) return;

    const span = Math.max(1, hw);
    let runCol: string | null = null;
    let runStart = x0;

    for (let x = x0; x <= x1; x++) {
      const u = Math.abs(x - centerX) / span; // 0 at dash center, 1 at ends
      let level = 0;

      if (peakLevel >= 4 && Math.abs(x - (centerX + sparkOffsetPx)) <= Math.max(0.6, hw * 0.2)) {
        level = 4;
      } else if (peakLevel >= 3 && u <= 0.45) {
        level = 3;
      } else if (peakLevel >= 2 && u <= 0.78) {
        level = 2;
      } else if (u <= 1.0) {
        level = 1;
      }

      // Soften outermost 1px tip with Bayer dither so dashes taper organically
      if (level === 1 && u > 0.85 && bayer2(x, y) > 0.65 && hw >= 3) {
        level = 0;
      }

      const col =
        level === 4
          ? pal.spark
          : level === 3
            ? pal.core
            : level === 2
              ? pal.mid
              : level === 1
                ? pal.outer
                : null;

      if (col !== runCol) {
        flushRun(y, runStart, x - runStart, runCol);
        runCol = col;
        runStart = x;
      }
    }
    flushRun(y, runStart, x1 + 1 - runStart, runCol);
  };

  // B. Perspective-spaced horizontal shimmer scanlines synced to the 6-tick wave cycle
  const spanY = Math.max(1, endY - horizonY);
  const waveTick = ((tick % 6) + 6) % 6;
  const wavePhase = waveTick * (Math.PI / 3); // Full 2*PI cycle every 6 ticks (1800ms)
  const slowPhase = (((tick % 12) + 12) % 12) * (Math.PI / 6);

  // Step from horizon to foreground with monotonically increasing scanline spacing
  // so distant glints read as tight ribbons while foreground glints separate across wave troughs.
  let yCursor = horizonY;
  let rowIndex = 0;

  while (yCursor < endY) {
    const y = Math.round(yCursor);
    if (y >= endY) break;

    const d = (y - horizonY) / spanY; // 0 = horizon, 1 = foreground
    const wavePulse = Math.sin(rowIndex * 0.92 - wavePhase);
    const crossPulse = Math.cos(rowIndex * 1.47 + slowPhase);
    const combinedPulse = wavePulse * 0.65 + crossPulse * 0.35; // -1..+1

    // Smooth wave sway synchronized with horizontal water motion
    const swayAmp = (0.7 + d * 4.4) * intensity;
    const rowSway =
      Math.sin(rowIndex * 0.78 - wavePhase) * swayAmp +
      Math.cos(rowIndex * 0.41 + slowPhase) * (swayAmp * 0.38);
    const rowCenter = sourceX + rowSway;

    // Shimmer cone envelope: narrow at horizon (~6px), fanning out gently toward foreground (~26px)
    const coneHalfW = (6 + Math.pow(d, 0.92) * 21) * intensity;

    if (d < 0.14) {
      // Far horizon zone: slender, luminous horizontal ribbons tapering cleanly from the waterline
      const farT = d / 0.14; // 0..1 within far zone
      const waterlineFlare = rowIndex === 0 ? 2.4 : rowIndex === 1 ? 1.1 : 0;
      const baseHalfW =
        (4.8 + farT * 2.2 + waterlineFlare + combinedPulse * 1.3) * intensity;
      const peak = rowIndex <= 1 || combinedPulse > 0.2 ? 4 : 3;
      const sparkOff = Math.round(Math.sin(rowIndex * 1.3 - wavePhase) * 1.8);
      drawShimmerDash(y, rowCenter, Math.max(2, baseHalfW), peak, sparkOff);
    } else if (d < 0.58) {
      // Mid-ground zone: primary horizontal wave-crest bar + broken satellite glints
      const midT = (d - 0.14) / 0.44; // 0..1 within mid-ground
      const mainHalfW = Math.max(
        1.5,
        (6.4 - midT * 2.2 + combinedPulse * 2.3) * intensity,
      );

      // Occasionally split the main bar into twin wave-crest segments as waves roll by
      const splitRoll = Math.sin(rowIndex * 1.85 - wavePhase + 0.7);
      if (midT > 0.25 && splitRoll > 0.42) {
        const sep = (3.5 + midT * 4.5) * intensity;
        const leftW = Math.max(1.5, mainHalfW * 0.62);
        const rightW = Math.max(1.5, mainHalfW * 0.55);
        drawShimmerDash(y, rowCenter - sep, leftW, splitRoll > 0.72 ? 3 : 2, 0);
        drawShimmerDash(y, rowCenter + sep * 0.9, rightW, 2, 0);
      } else {
        const peak = combinedPulse > 0.45 ? 4 : combinedPulse > -0.25 ? 3 : 2;
        const sparkOff = Math.round(Math.sin(rowIndex * 1.7 - wavePhase) * 2);
        drawShimmerDash(y, rowCenter, mainHalfW, peak, sparkOff);
      }

      // Flanking satellite glints inside the expanding cone
      const satWaveL = Math.sin(rowIndex * 2.13 - wavePhase + 1.2);
      if (satWaveL > 0.12) {
        const offsetL = coneHalfW * (0.48 + 0.36 * satWaveL);
        const satW = Math.max(1, (1.5 + satWaveL * 2.6) * intensity);
        drawShimmerDash(y, rowCenter - offsetL, satW, satWaveL > 0.7 ? 2 : 1, 0);
      }

      const satWaveR = Math.cos(rowIndex * 1.91 - wavePhase - 0.8);
      if (satWaveR > 0.16) {
        const offsetR = coneHalfW * (0.46 + 0.38 * satWaveR);
        const satW = Math.max(1, (1.4 + satWaveR * 2.5) * intensity);
        drawShimmerDash(y, rowCenter + offsetR, satW, satWaveR > 0.72 ? 2 : 1, 0);
      }
    } else {
      // Foreground zone: sparse, fragmented wave-crest glints scattered across the wide cone
      const fgT = (d - 0.58) / 0.42; // 0..1 within foreground
      const slots = [
        { phase: 0.2, bias: -0.68 },
        { phase: 2.1, bias: -0.15 },
        { phase: 4.0, bias: 0.24 },
        { phase: 5.3, bias: 0.72 },
      ];

      for (let s = 0; s < slots.length; s++) {
        const slot = slots[s];
        const v = Math.sin(rowIndex * (1.7 + s * 0.43) - wavePhase + slot.phase);
        // Stronger wave-crest threshold closer to camera so glints break up naturally
        const threshold = 0.08 + fgT * 0.28 + Math.abs(slot.bias) * 0.16;
        if (v <= threshold) continue;

        const drift = Math.cos(rowIndex * 0.8 + slowPhase + s * 1.5) * 3 * intensity;
        const gx = rowCenter + slot.bias * coneHalfW + drift;
        const strength = (v - threshold) / (1 - threshold);
        const dashHalfW = Math.max(
          0.8,
          (1.1 + strength * (3.2 - fgT * 1.1)) * intensity,
        );
        const isCentral = Math.abs(slot.bias) < 0.35;
        const peak =
          isCentral && strength > 0.78 && fgT < 0.75
            ? 4
            : isCentral && strength > 0.42
              ? 3
              : strength > 0.32
                ? 2
                : 1;
        // Alternate slight 1px vertical wave offset for staggered natural water facets
        const gy = Math.min(endY - 1, y + ((s + rowIndex) % 2 === 0 ? 0 : 1));
        drawShimmerDash(gy, gx, dashHalfW, peak, 0);
      }
    }

    // Perspective row spacing: crisp 1px waterline lead -> 1.5px -> 2.5px -> 4.5px in foreground
    const rowStep = rowIndex === 0 ? 1 : 1.5 + Math.pow(d, 0.85) * 3.1;
    yCursor += rowStep;
    rowIndex++;
  }
}
