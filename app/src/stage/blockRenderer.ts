import type {
  ActorCarry,
  ActorKeyframe,
  ActorPose,
  BackdropMood,
  BlockId,
  BlockPlacement,
  BlockStage,
  StageActor,
  StageCue,
  StageEffect,
  StageEmoteKind,
  WaterReflectionPreset,
} from "@dotbook/core";
import { BLOCK_CATALOG, PAL512, type BlockSpec } from "./blockCatalog";
import {
  ISO_SPRITE_PALETTE,
  ISO_SPRITES,
  type IsoFacing,
  type SpriteKey,
} from "./isoSprites";

export const STAGE_W = 224;
export const STAGE_H = 128;
export const TILE_SIZE = 8;
export const COLS = STAGE_W / TILE_SIZE; // 28
export const ROWS = STAGE_H / TILE_SIZE; // 16

/** Unified 2:1 isometric voxel unit metrics (strictly integer pixels). */
export const ISO_RX = 8;
export const ISO_RY = 4;
export const LAYER_Z_PX = 6;
export const DEFAULT_BUILDUP_MS = 960;
export const DEFAULT_DURATION_MS = 10400;

const DROP_DURATION_MS = 140;
const DROP_HEIGHT_PX = 18;
const APPEAR_DURATION_MS = 220;
const SPEAR_FIXED_LEN = 46;

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function projectIso(
  gx: number,
  gy: number,
  gz: number,
  originX: number,
  originY: number,
): { sx: number; sy: number } {
  return {
    sx: originX + (gx - gy) * ISO_RX,
    sy: originY + (gx + gy) * ISO_RY - gz * LAYER_Z_PX,
  };
}

/** Groups blocks that merge seamlessly on shared top edges (Illusion City / Xak III map feel). */
function getSeamlessGroup(block: BlockId): string | null {
  switch (block) {
    case "sand":
      return "sand";
    case "grass":
    case "grass_flower":
      return "grass";
    case "wood_plank":
      return "wood_plank";
    case "wood_wall":
      return "wood_wall";
    case "cobble":
      return "cobble";
    case "snow":
      return "snow";
    case "carpet_red":
      return "carpet_red";
    case "plaster_wall":
    case "window_lit":
      return "plaster";
    case "roof_vermilion":
      return "roof_vermilion";
    case "roof_thatch":
      return "roof_thatch";
    default:
      return null;
  }
}

/** Determines whether a block belongs to Phase 1 (ground) or Phase 2 (structures/trees). */
function resolveWipePhase(b: BlockPlacement, spec: BlockSpec): "ground" | "structure" {
  if (b.phase) return b.phase;
  if (spec.category === "nature" && b.z <= 1) return "ground";
  if (
    b.z <= 1 &&
    (b.block === "wood_plank" || b.block === "cobble" || b.block === "carpet_red")
  ) {
    return "ground";
  }
  return "structure";
}

interface NeighborFlags {
  ne: boolean;
  nw: boolean;
  se: boolean;
  sw: boolean;
  above: boolean;
}

/** Crisp integer-scanline 2:1 isometric diamond fill (zero anti-aliasing). */
function fillIsoDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  outline?: string,
) {
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const iry = Math.max(1, Math.round(ry));
  for (let dy = -iry; dy <= iry; dy++) {
    const span = Math.round(rx * (1 - Math.abs(dy) / iry));
    px(ctx, icx - span, icy + dy, span * 2 + 1, 1, fill);
    if (outline) {
      px(ctx, icx - span, icy + dy, 1, 1, outline);
      px(ctx, icx + span, icy + dy, 1, 1, outline);
      if (Math.abs(dy) === iry) {
        px(ctx, icx - span, icy + dy, span * 2 + 1, 1, outline);
      }
    }
  }
}

function drawIsoPrism(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topCy: number,
  rx: number,
  ry: number,
  h: number,
  topCol: string,
  leftCol: string,
  rightCol: string,
  lineCol: string,
  neighbors?: NeighborFlags,
  seamCol?: string,
) {
  const icx = Math.round(cx);
  const icy = Math.round(topCy);
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  const ih = Math.max(1, Math.round(h));

  for (let dx = -irx; dx <= irx; dx++) {
    const bottomEdgeY = Math.round(iry * (1 - Math.abs(dx) / irx));
    const isLeft = dx < 0;
    const col = isLeft ? leftCol : rightCol;
    px(ctx, icx + dx, icy + bottomEdgeY, 1, ih, col);

    const mergedFront = isLeft ? Boolean(neighbors?.sw) : Boolean(neighbors?.se);
    if (!mergedFront) {
      px(ctx, icx + dx, icy + bottomEdgeY + ih, 1, 1, lineCol);
    }
  }

  if (!neighbors?.sw) {
    px(ctx, icx - irx, icy, 1, ih + 1, lineCol);
  }
  if (!neighbors?.sw && !neighbors?.se) {
    px(ctx, icx, icy + iry, 1, ih + 1, seamCol ?? lineCol);
  }
  if (!neighbors?.se) {
    px(ctx, icx + irx, icy, 1, ih + 1, lineCol);
  }

  fillIsoDiamond(ctx, icx, icy, irx, iry, topCol);

  const soft = seamCol ?? topCol;
  for (let dy = -iry; dy <= iry; dy++) {
    const span = Math.round(irx * (1 - Math.abs(dy) / iry));
    const isTopHalf = dy < 0;
    const isBottomHalf = dy > 0;

    if (dy === -iry) {
      const col = neighbors?.nw && neighbors?.ne ? soft : lineCol;
      px(ctx, icx, icy + dy, 1, 1, col);
      continue;
    }
    if (dy === iry) {
      const col = neighbors?.sw && neighbors?.se ? soft : lineCol;
      px(ctx, icx, icy + dy, 1, 1, col);
      continue;
    }

    const leftEdgeCol = isTopHalf
      ? neighbors?.nw
        ? soft
        : lineCol
      : isBottomHalf
        ? neighbors?.sw
          ? soft
          : lineCol
        : neighbors?.nw && neighbors?.sw
          ? soft
          : lineCol;

    const rightEdgeCol = isTopHalf
      ? neighbors?.ne
        ? soft
        : lineCol
      : isBottomHalf
        ? neighbors?.se
          ? soft
          : lineCol
        : neighbors?.ne && neighbors?.se
          ? soft
          : lineCol;

    px(ctx, icx - span, icy + dy, 1, 1, leftEdgeCol);
    px(ctx, icx + span, icy + dy, 1, 1, rightEdgeCol);
  }
}

function drawIsoRipple(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
) {
  const steps = Math.max(16, Math.round(rx * 4));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * rx);
    const y = Math.round(cy + Math.sin(a) * ry);
    px(ctx, x, y, 1, 1, color);
  }
}

function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1,
) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  for (let guard = 0; guard < 256; guard++) {
    px(ctx, ix0, iy0, thickness, thickness, color);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

/** Draws a fixed-length jeweled spear (天沼矛) from grip point along unit angle (radians). */
function drawJeweledSpear(
  ctx: CanvasRenderingContext2D,
  buttX: number,
  buttY: number,
  tipX: number,
  tipY: number,
) {
  drawPixelLine(ctx, buttX, buttY, tipX, tipY, PAL512.goldDark, 2);
  drawPixelLine(ctx, buttX - 1, buttY - 1, tipX - 1, tipY - 1, PAL512.gold, 1);
  // Jeweled tip glint
  px(ctx, tipX - 1, tipY - 1, 3, 2, PAL512.goldLight);
  px(ctx, tipX, tipY, 1, 1, PAL512.white);
}

/** Rich 512-color layered backdrop (clean daytime sea; warm horizon sheen at dusk/dawn). */
function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  mood: BackdropMood,
  tick: number,
) {
  if (mood === "ocean_day" || mood === "ocean_dusk" || mood === "ocean_dawn") {
    const farBand =
      mood === "ocean_dusk"
        ? PAL512.duskShadow
        : mood === "ocean_dawn"
          ? PAL512.dawnShadow
          : PAL512.seaShadow;
    const base =
      mood === "ocean_dusk"
        ? PAL512.duskSea
        : mood === "ocean_dawn"
          ? PAL512.dawnSea
          : PAL512.seaDeep;
    const wave1 =
      mood === "ocean_dusk"
        ? PAL512.duskMid
        : mood === "ocean_dawn"
          ? PAL512.dawnMid
          : PAL512.seaMid;
    const wave2 =
      mood === "ocean_dusk"
        ? PAL512.cloudLine
        : mood === "ocean_dawn"
          ? PAL512.seaLight
          : PAL512.seaLight;

    px(ctx, 0, 0, STAGE_W, STAGE_H, base);
    px(ctx, 0, 0, STAGE_W, 14, farBand);
    for (let x = 0; x < STAGE_W; x += 4) {
      px(ctx, x, 14, 2, 1, farBand);
      px(ctx, x + 2, 15, 2, 1, farBand);
    }

    // Animated 2:1 diagonal wave dashes with uniform natural sea crest tones
    const shift = (tick % 6) * 2;
    for (let y = 18; y < STAGE_H; y += 10) {
      const rowOff = (Math.floor(y / 10) % 2) * 12;
      for (let x = -14; x < STAGE_W + 14; x += 24) {
        const ox = x + rowOff + shift;
        px(ctx, ox, y, 2, 1, wave1);
        px(ctx, ox + 2, y + 1, 2, 1, wave1);
        if ((Math.abs(x) + y) % 30 === 0) {
          px(ctx, ox + 3, y + 4, 2, 1, wave2);
        }
      }
    }
    return;
  }

  if (mood === "snow_night") {
    px(ctx, 0, 0, STAGE_W, STAGE_H, PAL512.nightSky);
    px(ctx, 0, 72, STAGE_W, STAGE_H - 72, PAL512.nightMid);
    const stars = [
      [22, 14],
      [58, 22],
      [96, 10],
      [148, 18],
      [194, 12],
      [172, 34],
      [34, 40],
    ];
    for (let i = 0; i < stars.length; i++) {
      const [sx, sy] = stars[i];
      const twinkle = (tick + i) % 3 === 0 ? PAL512.goldLight : PAL512.nightStar;
      px(ctx, sx, sy, 1, 1, twinkle);
    }
    return;
  }

  if (mood === "interior_warm") {
    px(ctx, 0, 0, STAGE_W, STAGE_H, PAL512.interiorBg);
    for (let y = 0; y < STAGE_H; y += 8) {
      px(ctx, 0, y, STAGE_W, 1, PAL512.interiorMid);
    }
    return;
  }

  px(ctx, 0, 0, STAGE_W, STAGE_H, PAL512.seaLight);
  px(ctx, 0, 0, STAGE_W, 44, PAL512.seaMid);
}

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
function drawWaterReflection(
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

/**
 * Draws a traditional Japanese emakimono horizontal layered cloud ("suyari-gasumi" / すやり霞)
 * instead of an isometric block so clouds read unmistakably as airy sky mist rather than sea ice.
 */
function drawFloatingCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  mood: BackdropMood = "ocean_day",
) {
  const s = Math.max(0.65, scale);
  const w = (v: number) => Math.max(1, Math.round(v * s));
  const flip = x > STAGE_W / 2;

  const hi =
    mood === "ocean_dawn"
      ? PAL512.cream
      : mood === "ocean_dusk"
        ? PAL512.dawnGold
        : mood === "snow_night"
          ? PAL512.cloudLeft
          : PAL512.white;
  const body =
    mood === "ocean_dawn"
      ? PAL512.goldLight
      : mood === "ocean_dusk"
        ? PAL512.duskWave
        : mood === "snow_night"
          ? PAL512.cloudRight
          : PAL512.cream;
  const shade =
    mood === "ocean_dawn"
      ? PAL512.dawnGold
      : mood === "ocean_dusk"
        ? PAL512.duskMid
        : mood === "snow_night"
          ? PAL512.cloudLine
          : PAL512.cloudLeft;

  const totalW = w(36);
  const left = Math.round(x - totalW * 0.45);
  const cy = Math.round(y);

  // Helper to place a horizontal bar inside [0..totalW], optionally mirrored for right-side framing
  const bar = (
    ox: number,
    oy: number,
    bw: number,
    bh: number,
    color: string,
  ) => {
    const sx = w(ox);
    const sw = w(bw);
    const drawX = flip ? left + totalW - sx - sw : left + sx;
    px(ctx, drawX, cy + oy, sw, bh, color);
  };

  // Upper horizontal lobe (rounded 1px stepped ends)
  bar(7, -4, 19, 1, hi);
  bar(6, -3, 21, 1, body);
  bar(7, -2, 19, 1, shade);

  // Slender horizontal bridge neck connecting upper lobe to main bar
  bar(13, -1, 8, 1, body);

  // Main elongated horizontal bar (signature suyari-gasumi sweep)
  bar(1, 0, 34, 1, hi);
  bar(0, 1, 36, 1, body);
  bar(1, 2, 34, 1, shade);

  // Lower slender neck + trailing wisp on the opposite side
  bar(21, 3, 6, 1, body);
  bar(16, 4, 16, 1, hi);
  bar(15, 5, 18, 1, shade);
}

function drawSkyBirds(
  ctx: CanvasRenderingContext2D,
  count: number,
  yBand: number,
  safeMs: number,
) {
  const flap = Math.floor(safeMs / 240) % 2;
  for (let i = 0; i < count; i++) {
    const speed = 14 + (i % 3) * 4;
    const x = (((safeMs / 1000) * speed + i * 68) % (STAGE_W + 24)) - 12;
    const y = yBand + Math.round(Math.sin(safeMs / 900 + i * 1.9) * 3) + i * 5;
    if (flap === 0) {
      px(ctx, x, y, 1, 1, PAL512.white);
      px(ctx, x + 1, y + 1, 1, 1, PAL512.cream);
      px(ctx, x + 2, y, 1, 1, PAL512.white);
    } else {
      px(ctx, x, y + 1, 3, 1, PAL512.white);
    }
  }
}

/** Draws swaddled baby Hiruko at SD proportion (4x4 head + 6x4 white swaddle with vermilion sash). */
function drawHirukoBaby(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
) {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  // White swaddling cloth body (lower-right along SE)
  px(ctx, ix - 2, iy - 1, 8, 5, PAL512.ink);
  px(ctx, ix - 1, iy, 6, 3, PAL512.white);
  px(ctx, ix, iy + 2, 5, 1, PAL512.creamShade);
  // Tiny vermilion swaddle tie ribbon
  px(ctx, ix + 1, iy, 1, 3, PAL512.vermilion);
  // Baby head (4x4 skin + hair tuft + eye + rosy cheek)
  px(ctx, ix - 5, iy - 4, 6, 6, PAL512.ink);
  px(ctx, ix - 4, iy - 3, 4, 4, PAL512.sandTop);
  px(ctx, ix - 4, iy - 3, 3, 1, PAL512.woodLeft); // soft hair tuft
  px(ctx, ix - 2, iy - 1, 1, 1, PAL512.ink); // tiny eye
  px(ctx, ix - 3, iy, 1, 1, PAL512.pink); // rosy cheek
}

/**
 * Draws a clearly recognizable 2:1 isometric woven-reed boat (葦船) oriented along SE,
 * with upturned prow & stern, dark hollow interior, and SD-proportioned baby Hiruko inside.
 */
function drawReedBoat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  hasBaby: boolean,
  moving: boolean,
  tick: number,
) {
  const ix = Math.round(cx);
  const iy = Math.round(cy);

  // Water ripple & trailing wake when drifting SE
  drawIsoRipple(ctx, ix, iy + 4, 15, 7, PAL512.duskWave);
  if (moving) {
    const wakeOff = (tick % 3) * 2;
    px(ctx, ix - 15 - wakeOff, iy - 5, 5, 1, PAL512.seaFoam);
    px(ctx, ix - 18 - wakeOff, iy - 2, 4, 1, PAL512.duskWave);
  }

  fillIsoDiamond(ctx, ix, iy + 4, 13, 6, PAL512.duskShadow);

  // Pointed 2:1 SE-aligned boat hull (generous size to seat SD Hiruko cleanly)
  const hullRows: Array<[number, number, number, number]> = [
    [-11, -6, 4, 2], // Upturned NW stern tip
    [-9, -4, 14, 3], // Rear hull
    [-6, -2, 17, 3], // Mid hull
    [-2, 1, 16, 3], // Fore hull
    [5, 4, 8, 2], // Tapered SE prow
    [10, 2, 4, 2], // Upturned SE prow tip
  ];

  for (const [dx, dy, w, h] of hullRows) {
    px(ctx, ix + dx - 1, iy + dy - 1, w + 2, h + 2, PAL512.ink);
  }
  for (const [dx, dy, w, h] of hullRows) {
    px(ctx, ix + dx, iy + dy, w, h, PAL512.gold);
  }
  // Woven reed hull shading
  px(ctx, ix - 8, iy - 2, 13, 2, PAL512.goldDark);
  px(ctx, ix - 4, iy + 1, 14, 2, PAL512.goldDark);
  px(ctx, ix + 4, iy + 4, 8, 1, PAL512.woodRight);
  // Top gunwale highlight
  px(ctx, ix - 10, iy - 6, 3, 1, PAL512.goldLight);
  px(ctx, ix - 6, iy - 4, 12, 1, PAL512.goldLight);
  px(ctx, ix + 10, iy + 2, 4, 1, PAL512.goldLight);

  // Hollow interior recess
  px(ctx, ix - 5, iy - 2, 12, 3, PAL512.woodRight);
  px(ctx, ix - 3, iy - 1, 10, 2, PAL512.woodDarkRight);

  if (hasBaby) {
    drawHirukoBaby(ctx, ix + 1, iy - 2);
  }
}

/** Draws one standardized isometric block with 512-color dither & environmental detail. */
function drawVoxelBlock(
  ctx: CanvasRenderingContext2D,
  spec: BlockSpec,
  bx: number,
  by: number,
  bz: number,
  sx: number,
  baseY: number,
  variant: number,
  tick: number,
  landingFlash: boolean,
  neighbors?: NeighborFlags,
) {
  let rx = ISO_RX;
  let ry = ISO_RY;
  if (spec.footprint === "post") {
    rx = 5;
    ry = 3;
  } else if (spec.footprint === "rail") {
    rx = 3;
    ry = 2;
  } else if (spec.footprint === "spire") {
    rx = 6;
    ry = 3;
  }

  const h = spec.heightPx;
  const topCy = baseY - h;
  const useAlt = spec.topAlt && variant % 2 === 1;
  const topCol = landingFlash ? PAL512.cream : useAlt ? spec.topAlt! : spec.top;
  const seamCol =
    spec.id === "wood_plank"
      ? PAL512.woodLeft
      : spec.id === "wood_wall"
        ? PAL512.woodTop
        : spec.id === "grass" || spec.id === "grass_flower"
          ? PAL512.grassLeft
          : spec.id === "sand"
            ? PAL512.sandLeft
            : spec.id === "roof_vermilion"
              ? PAL512.vermilionDark
              : spec.id === "roof_thatch"
                ? PAL512.woodLeft
                : spec.left;

  // Gently lapping shore foam along exposed z=0 sand coastline edges
  if (spec.id === "sand" && bz === 0 && neighbors && (!neighbors.sw || !neighbors.se)) {
    const foamReach = (tick + bx + by) % 3 === 0 ? 2 : 1;
    const foamCol = (tick + bx) % 2 === 0 ? PAL512.seaFoam : PAL512.white;
    if (!neighbors.sw) {
      drawPixelLine(
        ctx,
        sx - rx - 1,
        baseY + foamReach,
        sx - 1,
        baseY + ry + foamReach,
        foamCol,
        1,
      );
    }
    if (!neighbors.se) {
      drawPixelLine(
        ctx,
        sx + 1,
        baseY + ry + foamReach,
        sx + rx + 1,
        baseY + foamReach,
        foamCol,
        1,
      );
    }
  }

  drawIsoPrism(
    ctx,
    sx,
    topCy,
    rx,
    ry,
    h,
    topCol,
    spec.left,
    spec.right,
    spec.line,
    neighbors,
    seamCol,
  );

  const ix = Math.round(sx);
  const iy = Math.round(topCy);

  if (spec.id === "grass" && !neighbors?.above) {
    const sway = (tick + bx + by) % 4 === 0 ? 1 : 0;
    px(ctx, ix - 3 + sway, iy, 1, 1, PAL512.grassLight);
    px(ctx, ix + 2, iy - 1, 1, 1, PAL512.grassLeft);
    if ((bx + by) % 3 === 0) {
      px(ctx, ix + sway, iy - 1, 1, 2, PAL512.grassLight);
    }
  } else if (spec.id === "sand" && !neighbors?.above) {
    px(ctx, ix - 2, iy, 1, 1, PAL512.sandLeft);
    px(ctx, ix + 2, iy + 1, 1, 1, PAL512.cream);
  } else if (spec.id === "pillar_sacred" && bz >= 3) {
    px(ctx, ix - 4, iy + 3, 9, 1, PAL512.goldLight);
    const sway = tick % 2;
    px(ctx, ix - 2 + sway, iy + 4, 1, 2, PAL512.white);
    px(ctx, ix + 2 - sway, iy + 4, 1, 2, PAL512.white);
  } else if (spec.id === "plaster_wall") {
    px(ctx, ix - 4, iy + 2, 1, 4, PAL512.woodLeft);
    px(ctx, ix + 3, iy + 2, 1, 4, PAL512.woodRight);
    const sway = tick % 2;
    px(ctx, ix - 2 + sway, iy + 3, 1, 2, PAL512.white);
  } else if (spec.id === "roof_vermilion") {
    px(ctx, ix - 3, iy, 2, 1, PAL512.goldLight);
    px(ctx, ix + 1, iy + 1, 2, 1, PAL512.vermilionDark);
  }

  switch (spec.detail) {
    case "timber_wall":
      // Ancient Yayoi/Kofun plain-wood raised pillars & horizontal plank siding
      px(ctx, ix - 6, iy + 2, 2, 5, PAL512.woodLeft);
      px(ctx, ix + 4, iy + 2, 2, 5, PAL512.woodRight);
      px(ctx, ix - 3, iy + 4, 3, 1, PAL512.woodLeft);
      if (variant === 1) {
        // Dark wooden doorway opening on front-left facade
        px(ctx, ix - 4, iy + 3, 3, 4, PAL512.woodDarkRight);
      }
      break;
    case "thatch_ridge":
      // Thatched gable roof texture + iconic crossed Chigi (千木) & Katsuogi (鰹木) ridge logs!
      px(ctx, ix - 4, iy, 3, 1, PAL512.woodLeft);
      px(ctx, ix + 1, iy + 1, 3, 1, PAL512.woodRight);
      // Raised central thatched ridge beam
      px(ctx, ix - 4, iy - 2, 8, 2, PAL512.woodTop);
      px(ctx, ix - 3, iy - 2, 6, 1, PAL512.sandTop);
      // Katsuogi (horizontal ridge billets)
      px(ctx, ix - 1, iy - 3, 2, 1, PAL512.goldLight);
      // Crossed Chigi (forked gable rafters) on end roof blocks (variant 1)
      if (variant === 1) {
        drawPixelLine(ctx, ix - 4, iy - 1, ix - 1, iy - 5, PAL512.sandTop, 1);
        drawPixelLine(ctx, ix + 4, iy - 1, ix + 1, iy - 5, PAL512.woodPost, 1);
        px(ctx, ix - 1, iy - 6, 1, 1, PAL512.cream);
        px(ctx, ix + 1, iy - 6, 1, 1, PAL512.cream);
      }
      break;
    case "flowers": {
      const sway = (tick + bx) % 2;
      px(
        ctx,
        ix - 2 + sway,
        iy - 1,
        2,
        1,
        variant % 2 === 0 ? PAL512.pink : PAL512.goldLight,
      );
      px(ctx, ix + 2, iy, 1, 1, PAL512.white);
      px(ctx, ix - 1, iy + 1, 1, 1, PAL512.grassLeft);
      break;
    }
    case "wood_grain":
      px(ctx, ix - 3, iy, 3, 1, PAL512.woodLeft);
      px(ctx, ix + 1, iy + 1, 2, 1, PAL512.woodLeft);
      if ((bx + by) % 2 === 0) {
        px(ctx, ix - 1, iy - 1, 1, 1, PAL512.woodPost);
      }
      break;
    case "cobble_seams":
      px(ctx, ix - 2, iy, 2, 1, PAL512.cobbleRight);
      px(ctx, ix + 1, iy - 1, 2, 1, PAL512.white);
      break;
    case "water_ripple":
      if ((tick + variant) % 2 === 0) {
        px(ctx, ix - 2, iy, 3, 1, PAL512.seaFoam);
      }
      break;
    case "window_pane":
      px(ctx, ix - 5, iy + 3, 3, 3, PAL512.windowGlow);
      px(ctx, ix - 4, iy + 3, 1, 3, PAL512.woodDarkLeft);
      break;
    case "books":
      px(ctx, ix - 5, iy + 3, 1, 3, PAL512.vermilion);
      px(ctx, ix - 4, iy + 3, 1, 3, PAL512.gold);
      px(ctx, ix - 3, iy + 3, 1, 3, PAL512.blueCloth);
      px(ctx, ix - 2, iy + 3, 1, 3, PAL512.grassLight);
      break;
    case "flame": {
      const flick = tick % 2 === 0 ? PAL512.lavaBright : PAL512.lava;
      px(ctx, ix - 1, iy - 2, 3, 2, flick);
      px(ctx, ix, iy - 3 - (tick % 2), 1, 1, PAL512.white);
      break;
    }
    case "candle_flame": {
      const flick = tick % 2 === 0 ? PAL512.goldLight : PAL512.lavaBright;
      px(ctx, ix, iy - 2, 1, 2, flick);
      break;
    }
    case "snow_cap":
      if (variant >= 1) {
        fillIsoDiamond(ctx, ix, iy - 1, 4, 2, PAL512.snowTop);
      }
      break;
    case "onion_dome":
      drawIsoPrism(
        ctx,
        ix,
        iy - 4,
        4,
        2,
        3,
        PAL512.goldLight,
        PAL512.gold,
        PAL512.goldDark,
        PAL512.ink,
      );
      px(ctx, ix, iy - 8, 1, 4, PAL512.goldLight);
      px(ctx, ix - 1, iy - 7, 3, 1, PAL512.goldLight);
      break;
    case "icon_gold":
      px(ctx, ix - 2, iy + 2, 2, 3, PAL512.goldLight);
      px(ctx, ix - 1, iy + 3, 1, 1, PAL512.vermilion);
      break;
    default:
      break;
  }
}

/** Draws an expressive 16x24 Pattern D isometric SD sprite with acting poses & held props. */
function drawIsoCharacter(
  ctx: CanvasRenderingContext2D,
  spriteName: string,
  footX: number,
  footY: number,
  facing: IsoFacing,
  pose: ActorPose,
  stepFrame: number,
  hopPx: number,
  breathTick: number,
  shadowCol: string = PAL512.woodLeft,
  carrying?: ActorCarry,
) {
  const shadowRx = hopPx > 1 ? 4 : 5;
  fillIsoDiamond(ctx, footX, footY, shadowRx, 2, shadowCol);

  const spriteSet =
    ISO_SPRITES[spriteName as keyof typeof ISO_SPRITES] ?? ISO_SPRITES.izanagi;

  let key: SpriteKey;
  if (pose === "happy" || pose === "raise") {
    key = facing === "sw" || facing === "nw" ? "sw_happy" : "se_happy";
  } else if (pose === "walk") {
    const walkIdx = Math.abs(Math.floor(stepFrame)) % 2;
    key = `${facing}_${walkIdx}` as SpriteKey;
  } else {
    key = `${facing}_0` as SpriteKey;
  }

  const rows = spriteSet[key] ?? spriteSet.se_0;
  const ox = Math.round(footX - 8);
  const idleBob = pose === "idle" && breathTick % 4 === 0 ? 1 : 0;
  const happyBob = pose === "happy" && breathTick % 2 === 0 ? -1 : 0;
  const oy = Math.round(footY - 21 - hopPx + happyBob);

  // If carrying the fixed-length jeweled spear across the shoulder, draw rear shaft first
  if (carrying === "spear") {
    const dirX = facing === "sw" || facing === "nw" ? -1 : 1;
    const handX = footX + dirX * 3;
    const handY = footY - 9 - hopPx;
    const angle = dirX > 0 ? -1.05 : -2.09; // ~60 deg angled up over shoulder
    const buttX = handX - Math.cos(angle) * 10;
    const buttY = handY - Math.sin(angle) * 10;
    const tipX = handX + Math.cos(angle) * (SPEAR_FIXED_LEN - 10);
    const tipY = handY + Math.sin(angle) * (SPEAR_FIXED_LEN - 10);
    drawJeweledSpear(ctx, buttX, buttY, tipX, tipY);
  }

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    const rowDy =
      pose === "bow" && y < 14
        ? 1
        : pose === "idle" && y < 13
          ? idleBob
          : 0;
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === ".") continue;
      const col = ISO_SPRITE_PALETTE[ch];
      if (col) px(ctx, ox + x, oy + y + rowDy, 1, 1, col);
    }
  }

  // If cradling swaddled baby Hiruko in arms, draw at proper SD proportion in front of torso
  if (carrying === "baby") {
    const dirX = facing === "sw" || facing === "nw" ? -4 : 4;
    const bx = Math.round(footX + dirX);
    const by = Math.round(footY - 9 - hopPx + (pose === "bow" ? 2 : 0));
    drawHirukoBaby(ctx, bx, by);
  }
}

function drawEmote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: StageEmoteKind,
  tick: number,
) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const w = type === "..." ? 13 : 10;

  px(ctx, ix, iy, w, 9, PAL512.white);
  px(ctx, ix, iy, w, 1, PAL512.ink);
  px(ctx, ix, iy + 8, w, 1, PAL512.ink);
  px(ctx, ix, iy, 1, 9, PAL512.ink);
  px(ctx, ix + w - 1, iy, 1, 9, PAL512.ink);
  px(ctx, ix + Math.floor(w / 2) - 1, iy + 9, 2, 2, PAL512.white);
  px(ctx, ix + Math.floor(w / 2) - 1, iy + 11, 2, 1, PAL512.ink);

  if (type === "!") {
    px(ctx, ix + 4, iy + 2, 2, 3, PAL512.vermilion);
    px(ctx, ix + 4, iy + 6, 2, 1, PAL512.vermilion);
  } else if (type === "?") {
    px(ctx, ix + 3, iy + 2, 4, 1, PAL512.blueCloth);
    px(ctx, ix + 6, iy + 3, 1, 1, PAL512.blueCloth);
    px(ctx, ix + 4, iy + 4, 2, 1, PAL512.blueCloth);
    px(ctx, ix + 4, iy + 6, 2, 1, PAL512.blueCloth);
  } else if (type === "heart") {
    px(ctx, ix + 2, iy + 2, 2, 2, PAL512.vermilion);
    px(ctx, ix + 6, iy + 2, 2, 2, PAL512.vermilion);
    px(ctx, ix + 2, iy + 3, 6, 2, PAL512.vermilion);
    px(ctx, ix + 3, iy + 5, 4, 1, PAL512.vermilion);
    px(ctx, ix + 4, iy + 6, 2, 1, PAL512.vermilion);
  } else if (type === "...") {
    const lit = (tick % 3) + 1;
    for (let d = 0; d < lit; d++) {
      px(ctx, ix + 2 + d * 3, iy + 4, 2, 2, PAL512.ink);
    }
  } else if (type === "sweat") {
    const dy = tick % 2;
    px(ctx, ix + 4, iy + 2 + dy, 2, 1, PAL512.seaLight);
    px(ctx, ix + 3, iy + 3 + dy, 4, 2, PAL512.seaLight);
    px(ctx, ix + 4, iy + 3 + dy, 1, 1, PAL512.white);
    px(ctx, ix + 4, iy + 5 + dy, 2, 1, PAL512.blueCloth);
  } else {
    px(ctx, ix + 4, iy + 2, 2, 5, PAL512.gold);
    px(ctx, ix + 2, iy + 4, 6, 1, PAL512.gold);
  }
}

function facingFromGridDelta(dx: number, dy: number, fallback: IsoFacing): IsoFacing {
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return fallback;
  const sdx = dx - dy;
  const sdy = dx + dy;
  return sdx >= 0 ? (sdy >= 0 ? "se" : "ne") : sdy >= 0 ? "sw" : "nw";
}

function sampleDiamondOrbit(
  centerX: number,
  centerY: number,
  radius: number,
  clockwise: boolean,
  phase: number,
): { gx: number; gy: number; facing: IsoFacing } {
  const verts = clockwise
    ? [
        { x: centerX + radius, y: centerY + radius },
        { x: centerX - radius, y: centerY + radius },
        { x: centerX - radius, y: centerY - radius },
        { x: centerX + radius, y: centerY - radius },
      ]
    : [
        { x: centerX + radius, y: centerY + radius },
        { x: centerX + radius, y: centerY - radius },
        { x: centerX - radius, y: centerY - radius },
        { x: centerX - radius, y: centerY + radius },
      ];
  const wrapped = ((phase % 1) + 1) % 1;
  const seg = Math.floor(wrapped * 4);
  const u = wrapped * 4 - seg;
  const a = verts[seg % 4];
  const b = verts[(seg + 1) % 4];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    gx: a.x + dx * u,
    gy: a.y + dy * u,
    facing: facingFromGridDelta(dx, dy, "se"),
  };
}

interface ResolvedActorState {
  gx: number;
  gy: number;
  gz: number;
  facing: IsoFacing;
  pose: ActorPose;
  hopPx: number;
  emote?: StageEmoteKind;
  carrying?: ActorCarry;
}

function resolveTimelineActor(
  actor: StageActor,
  timeline: ActorKeyframe[],
  loopMs: number,
): ResolvedActorState {
  let idx = 0;
  for (let i = 0; i < timeline.length - 1; i++) {
    if (loopMs >= timeline[i].atMs) {
      idx = i;
    } else {
      break;
    }
  }

  const k0 = timeline[idx];
  const k1 = timeline[Math.min(idx + 1, timeline.length - 1)];
  const span = Math.max(1, k1.atMs - k0.atMs);
  const u =
    idx === timeline.length - 1
      ? 0
      : Math.max(0, Math.min(1, (loopMs - k0.atMs) / span));

  const z0 = k0.z ?? actor.z;
  const z1 = k1.z ?? z0;
  const gz = z0 + (z1 - z0) * u;

  if (k0.orbit && idx < timeline.length - 1) {
    const startPhase = (k0.orbit.startCorner ?? 0) / 4;
    const phase = startPhase + u * (k0.orbit.turns ?? 1);
    const orb = sampleDiamondOrbit(
      k0.orbit.centerX,
      k0.orbit.centerY,
      k0.orbit.radius,
      k0.orbit.clockwise,
      phase,
    );
    return {
      gx: orb.gx,
      gy: orb.gy,
      gz,
      facing: orb.facing,
      pose: "walk",
      hopPx: 0,
      emote: k0.emote,
      carrying: k0.carrying,
    };
  }

  const dx = k1.x - k0.x;
  const dy = k1.y - k0.y;
  const moving = idx < timeline.length - 1 && Math.hypot(dx, dy) > 0.05;

  const gx = k0.x + dx * u;
  const gy = k0.y + dy * u;
  const facing =
    moving && !k0.facing
      ? facingFromGridDelta(dx, dy, actor.facing)
      : (k0.facing ?? actor.facing);
  const pose: ActorPose = k0.pose ?? (moving ? "walk" : "idle");

  const hopMax = k0.hopPx ?? (pose === "shock" ? 3 : 0);
  const hopPx =
    hopMax > 0 ? Math.round(Math.sin(Math.min(1, u * 2.2) * Math.PI) * hopMax) : 0;

  return {
    gx,
    gy,
    gz,
    facing,
    pose,
    hopPx: Math.max(0, hopPx),
    emote: k0.emote,
    carrying: k0.carrying,
  };
}

function resolveLegacyActorPose(
  actor: StageActor,
  t: number,
  tick: number,
): ResolvedActorState {
  let gx = actor.x;
  let gy = actor.y;
  let facing: IsoFacing = actor.facing;
  let pose: ActorPose = actor.happy ? "happy" : "idle";

  if (actor.orbit) {
    const {
      centerX,
      centerY,
      radius,
      clockwise,
      meetRatio,
      meetX,
      meetY,
      meetFacing,
    } = actor.orbit;

    if (t > meetRatio) {
      gx = meetX;
      gy = meetY;
      facing = meetFacing;
      pose = "happy";
    } else {
      const orb = sampleDiamondOrbit(
        centerX,
        centerY,
        radius,
        clockwise,
        t / meetRatio,
      );
      gx = orb.gx;
      gy = orb.gy;
      facing = orb.facing;
      pose = "walk";
    }
  }

  if (actor.turnFacingAfterRatio && t > actor.turnFacingAfterRatio.ratio) {
    facing = actor.turnFacingAfterRatio.facing;
  }
  if (actor.happyAfterRatio !== undefined && t > actor.happyAfterRatio) {
    pose = "happy";
  }

  let emote: StageEmoteKind | undefined;
  if (actor.emote) {
    const after = actor.emote.afterRatio ?? 0;
    const until = actor.emote.untilRatio ?? 1.01;
    if (t >= after && t <= until) {
      emote =
        actor.emote.alternateWith && tick % 2 === 1
          ? actor.emote.alternateWith
          : actor.emote.kind;
    }
  }

  return { gx, gy, gz: actor.z, facing, pose, hopPx: 0, emote };
}

interface DrawableItem {
  depth: number;
  layer: number;
  tieX: number;
  draw: () => void;
}

/**
 * Renders one frame of a declarative `BlockStage`:
 * - Standard 3-phase buildup wipe: Phase 1 (ground) -> Phase 2 (structures/trees) -> Phase 3 (actors)
 * - Story-synchronized dynamic blocks (`appearAtMs`) for pillars, shrines, and newly born islands
 * - Seamless 512-color terrain blending, fixed-length rigid spear, primordial drift, and woven reed boat
 */
export function renderBlockStageFrame(
  ctx: CanvasRenderingContext2D,
  stage: BlockStage,
  elapsedMs: number,
) {
  const safeMs = Math.max(0, elapsedMs);
  const buildupMs = stage.buildupMs ?? DEFAULT_BUILDUP_MS;
  const durationMs = stage.durationMs ?? DEFAULT_DURATION_MS;
  const playMs = Math.max(0, safeMs - buildupMs);
  const loopMs = playMs % durationMs;
  const tick = Math.floor(safeMs / 300);
  const t = loopMs / durationMs;

  const originX = stage.originX ?? 112;
  const originY = stage.originY ?? 26;

  ctx.imageSmoothingEnabled = false;

  // Optional screen shake cue
  let shakeX = 0;
  let shakeY = 0;
  if (safeMs >= buildupMs) {
    for (const cue of stage.cues) {
      if (
        cue.type === "screen_shake" &&
        loopMs >= cue.startMs &&
        loopMs <= cue.endMs
      ) {
        const amp = cue.amplitude ?? 1;
        const phase = Math.floor(loopMs / 55) % 4;
        shakeX = phase === 0 ? amp : phase === 2 ? -amp : 0;
        shakeY = phase === 1 ? amp : 0;
      }
    }
  }

  ctx.save();
  if (shakeX !== 0 || shakeY !== 0) {
    ctx.translate(shakeX, shakeY);
  }

  // 1. Backdrop mood & horizon-anchored water reflections
  drawBackdrop(ctx, stage.backdrop, tick);
  for (const eff of stage.effects) {
    if (eff.type === "water_reflection") {
      drawWaterReflection(ctx, eff, stage.backdrop, tick);
    }
  }

  // 2. Background floating clouds, distant birds, and primordial drifting jelly-like land
  for (const eff of stage.effects) {
    if (eff.type === "floating_cloud") {
      const drift =
        eff.drift > 0 ? Math.round(Math.sin(t * Math.PI * 2) * eff.drift) : 0;
      drawFloatingCloud(ctx, eff.x + drift, eff.y, eff.scale, stage.backdrop);
    }
  }
  for (const cue of stage.cues) {
    if (cue.type === "birds") {
      drawSkyBirds(ctx, cue.count, cue.yBand, safeMs);
    } else if (cue.type === "primordial_drift") {
      drawPrimordialDrift(ctx, cue, originX, originY, safeMs >= buildupMs ? loopMs : 0, tick);
    }
  }

  // 3. Measure initial wipe blocks (exclude story-delayed `appearAtMs` blocks) for clean 3-phase timing
  let minDepthG = Infinity;
  let maxDepthG = -Infinity;
  let minDepthS = Infinity;
  let maxDepthS = -Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let hasStructuresInWipe = false;

  for (const b of stage.blocks) {
    if (b.appearAtMs !== undefined) continue;
    const spec = BLOCK_CATALOG[b.block];
    if (!spec) continue;
    const d = b.x + b.y;
    const phase = resolveWipePhase(b, spec);
    if (phase === "ground") {
      if (d < minDepthG) minDepthG = d;
      if (d > maxDepthG) maxDepthG = d;
    } else {
      hasStructuresInWipe = true;
      if (d < minDepthS) minDepthS = d;
      if (d > maxDepthS) maxDepthS = d;
    }
    if (b.x < minX) minX = b.x;
    if (b.x > maxX) maxX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.y > maxY) maxY = b.y;
    if (b.z < minZ) minZ = b.z;
  }

  const depthSpanG = Math.max(1, maxDepthG - minDepthG);
  const depthSpanS = Math.max(1, maxDepthS - minDepthS);
  const centerX = isFinite(minX) ? (minX + maxX) / 2 : 5;
  const centerY = isFinite(minY) ? (minY + maxY) / 2 : 5;
  const maxDist = Math.max(
    1,
    ...stage.blocks
      .filter((b) => b.appearAtMs === undefined)
      .map((b) => Math.hypot(b.x - centerX, b.y - centerY)),
  );
  const buildupStyle = stage.buildupStyle ?? "back_to_front";

  // 3-phase wipe windows: Ground -> Structures -> Actors
  const groundEndMs = hasStructuresInWipe ? buildupMs * 0.54 : buildupMs * 0.82;
  const structStartMs = buildupMs * 0.52;
  const structEndMs = buildupMs * 0.86;
  const actorStartMs = Math.max(0, buildupMs - 160);

  const shadowColor =
    stage.backdrop === "ocean_dusk"
      ? PAL512.duskShadow
      : stage.backdrop === "ocean_dawn"
        ? PAL512.dawnShadow
        : stage.backdrop === "snow_night"
          ? PAL512.nightSky
          : PAL512.seaShadow;
  const floatingShadowOffset = stage.floatingShadowOffsetY ?? 0;

  // First pass: determine which blocks are visible and landed right now so seamless neighbors stay accurate
  interface ActiveBlock {
    b: BlockPlacement;
    spec: BlockSpec;
    sx: number;
    sy: number;
    offsetY: number;
    landingFlash: boolean;
    risingRipple: boolean;
  }

  const activeBlocks: ActiveBlock[] = [];
  const landedMap = new Map<string, BlockPlacement>();

  for (const b of stage.blocks) {
    const spec = BLOCK_CATALOG[b.block];
    if (!spec) continue;

    const { sx, sy } = projectIso(b.x, b.y, b.z, originX, originY);
    if (sx < -28 || sx > STAGE_W + 28 || sy < -28 || sy > STAGE_H + 36) {
      continue;
    }

    let offsetY = 0;
    let landingFlash = false;
    let risingRipple = false;

    if (b.appearAtMs !== undefined) {
      // Story-synchronized dynamic block (appears during timeline!)
      if (safeMs < buildupMs || loopMs < b.appearAtMs) {
        continue;
      }
      const age = loopMs - b.appearAtMs;
      if (age < APPEAR_DURATION_MS) {
        const p = age / APPEAR_DURATION_MS;
        const ease = 1 - (1 - p) * (1 - p);
        if (b.appearMotion === "rise") {
          // Rise up smoothly from beneath the waves!
          offsetY = Math.round((1 - ease) * 10);
          risingRipple = true;
        } else {
          // Drop crisp from above (pillar / shrine construction)
          offsetY = -Math.round((1 - ease) * 15);
          landingFlash = p >= 0.8 && p < 0.99;
        }
      }
    } else if (buildupMs > 0) {
      // Standard 3-phase wipe (Phase 1: ground -> Phase 2: structure)
      const phase = resolveWipePhase(b, spec);
      let startMs: number;
      if (phase === "ground") {
        const wave =
          buildupStyle === "center_out"
            ? (Math.hypot(b.x - centerX, b.y - centerY) / maxDist) * 0.7 +
              (b.z > 0 ? 0.3 : 0)
            : (b.x + b.y - minDepthG) / depthSpanG;
        startMs = wave * Math.max(0, groundEndMs - DROP_DURATION_MS);
      } else {
        const wave =
          (b.x + b.y - minDepthS) / depthSpanS * 0.65 +
          Math.min(1, Math.max(0, b.z - 2) / 3) * 0.35;
        startMs =
          structStartMs +
          wave * Math.max(0, structEndMs - structStartMs - DROP_DURATION_MS);
      }

      if (safeMs < startMs) continue;
      if (safeMs < startMs + DROP_DURATION_MS) {
        const p = Math.min(1, (safeMs - startMs) / DROP_DURATION_MS);
        const ease = 1 - (1 - p) * (1 - p);
        offsetY = -Math.round((1 - ease) * DROP_HEIGHT_PX);
        landingFlash = p >= 0.82 && p < 0.99;
      }
    }

    activeBlocks.push({ b, spec, sx, sy, offsetY, landingFlash, risingRipple });
    if (offsetY === 0) {
      landedMap.set(`${b.x},${b.y},${b.z}`, b);
    }
  }

  const isLandedSameGroup = (
    nx: number,
    ny: number,
    nz: number,
    group: string | null,
  ): boolean => {
    if (!group) return false;
    const nb = landedMap.get(`${nx},${ny},${nz}`);
    return Boolean(nb && getSeamlessGroup(nb.block) === group);
  };

  const drawables: DrawableItem[] = [];

  for (const ab of activeBlocks) {
    const { b, spec, sx, sy, offsetY, landingFlash, risingRipple } = ab;

    if (floatingShadowOffset > 0 && b.z === minZ && spec.footprint === "full") {
      fillIsoDiamond(
        ctx,
        sx,
        sy + floatingShadowOffset,
        ISO_RX + 2,
        ISO_RY + 1,
        shadowColor,
      );
    } else if (b.z === 0 && spec.footprint !== "rail") {
      fillIsoDiamond(ctx, sx, sy + 2, ISO_RX + 1, ISO_RY, shadowColor);
      if (risingRipple) {
        drawIsoRipple(ctx, sx, sy + 2, ISO_RX + 3, ISO_RY + 1, PAL512.seaFoam);
      }
    }

    const group = getSeamlessGroup(b.block);
    const neighbors: NeighborFlags | undefined =
      offsetY === 0 && group
        ? {
            ne: isLandedSameGroup(b.x, b.y - 1, b.z, group),
            nw: isLandedSameGroup(b.x - 1, b.y, b.z, group),
            se: isLandedSameGroup(b.x + 1, b.y, b.z, group),
            sw: isLandedSameGroup(b.x, b.y + 1, b.z, group),
            above: landedMap.has(`${b.x},${b.y},${b.z + 1}`),
          }
        : undefined;

    drawables.push({
      depth: b.x + b.y + b.z,
      layer: b.z,
      tieX: b.x,
      draw: () =>
        drawVoxelBlock(
          ctx,
          spec,
          b.x,
          b.y,
          b.z,
          sx,
          sy + offsetY,
          b.variant ?? (Math.abs(b.x * 3 + b.y) % 2),
          tick,
          landingFlash,
          neighbors,
        ),
    });
  }

  // 4. Phase 3: Actors enter the unified 3D painter's sort queue
  const actorReady = buildupMs === 0 || safeMs >= actorStartMs;
  const actorDropY =
    buildupMs > 0 && safeMs < buildupMs
      ? Math.round(
          (1 - Math.min(1, Math.max(0, (safeMs - actorStartMs) / 160))) * 14,
        )
      : 0;

  const emotesToDraw: Array<{ x: number; y: number; kind: StageEmoteKind }> = [];
  const stepFrame = Math.floor(playMs / 220);

  // Check if a spear_drama cue is actively controlling the spear right now
  const activeSpearCue =
    safeMs >= buildupMs
      ? stage.cues.find(
          (c) =>
            c.type === "spear_drama" &&
            loopMs >= c.aimStartMs &&
            loopMs <= c.endMs,
        )
      : undefined;

  if (actorReady) {
    for (const actor of stage.actors) {
      const state = actor.timeline
        ? resolveTimelineActor(actor, actor.timeline, loopMs)
        : resolveLegacyActorPose(actor, t, tick);

      const { sx, sy } = projectIso(state.gx, state.gy, state.gz, originX, originY);
      const footY = sy - LAYER_Z_PX - actorDropY;

      // Suppress shoulder-carried spear while spear_drama cue is actively animating that same spear
      const carrying =
        state.carrying === "spear" && activeSpearCue ? undefined : state.carrying;

      drawables.push({
        depth: state.gx + state.gy + (state.gz + 1) + 0.2,
        layer: state.gz + 1,
        tieX: state.gx,
        draw: () =>
          drawIsoCharacter(
            ctx,
            actor.sprite,
            sx,
            footY,
            state.facing,
            state.pose,
            stepFrame,
            state.hopPx,
            tick,
            stage.backdrop === "ocean_day" ? PAL512.woodLeft : PAL512.grassLeft,
            carrying,
          ),
      });

      if (state.emote && safeMs >= buildupMs) {
        emotesToDraw.push({
          x: sx - 5,
          y: footY - 31 - state.hopPx,
          kind: state.emote,
        });
      }
    }
  }

  // 5. Depth-sorted dynamic props (woven reed boat, salt drops)
  for (const eff of stage.effects) {
    if (eff.type === "drift_boat" && safeMs >= buildupMs * 0.6) {
      const boardMs = eff.boardAtMs ?? 0;
      const launchMs = eff.launchAtMs ?? 0;
      const arriveMs = eff.arriveAtMs ?? durationMs;
      const effLoopMs = safeMs >= buildupMs ? loopMs : 0;
      const progress =
        effLoopMs <= launchMs
          ? 0
          : Math.min(1, (effLoopMs - launchMs) / Math.max(1, arriveMs - launchMs));
      const bx = eff.startX + (eff.endX - eff.startX) * progress;
      const by = eff.startY + (eff.endY - eff.startY) * progress;
      const { sx, sy } = projectIso(bx, by, eff.z, originX, originY);
      const bob = tick % 2;
      const hasBaby = effLoopMs >= boardMs;
      const moving = effLoopMs > launchMs && progress < 1;

      drawables.push({
        depth: bx + by + eff.z + 0.2,
        layer: eff.z,
        tieX: bx,
        draw: () => drawReedBoat(ctx, sx, sy + bob, hasBaby, moving, tick),
      });
    } else if (
      eff.type === "salt_drop" &&
      (buildupMs === 0 || safeMs < buildupMs * 0.88)
    ) {
      const to = projectIso(eff.targetX, eff.targetY, eff.targetZ, originX, originY);
      const dropProgress = (safeMs % 440) / 440;
      const dropY = 16 + Math.round(dropProgress * Math.max(14, to.sy - 22));
      drawables.push({
        depth: eff.targetX + eff.targetY + eff.targetZ + 0.05,
        layer: eff.targetZ + 1,
        tieX: eff.targetX,
        draw: () => {
          drawJeweledSpear(ctx, to.sx - 30, -4, to.sx - 2, 16);
          px(ctx, to.sx, dropY, 2, 3, PAL512.white);
          px(ctx, to.sx, dropY + 1, 2, 1, PAL512.goldLight);
          if (dropProgress > 0.78) {
            drawIsoRipple(ctx, to.sx, to.sy - 2, 6, 3, PAL512.seaFoam);
          }
        },
      });
    }
  }

  // Strictly back-to-front, bottom-to-top painter's sort
  drawables.sort(
    (a, b) => a.depth - b.depth || a.layer - b.layer || a.tieX - b.tieX,
  );
  for (const item of drawables) {
    item.draw();
  }

  // 6. Legacy foreground effects
  if (safeMs >= buildupMs * 0.75) {
    for (const eff of stage.effects) {
      drawForegroundEffect(ctx, eff, originX, originY, safeMs, t, tick);
    }
  }

  // 7. Time-coded dramatic cues (fixed-length spear_drama, splash, dust, sparkle_burst)
  if (safeMs >= buildupMs) {
    for (const cue of stage.cues) {
      drawDramaticCue(ctx, cue, originX, originY, loopMs, tick);
    }
  }

  // 8. Emote bubbles always sit cleanly above characters
  for (const em of emotesToDraw) {
    drawEmote(ctx, em.x, em.y, em.kind, tick);
  }

  ctx.restore();
}

/** Draws jellyfish-like primordial oil/earth clumps drifting on the sea and coagulating when stirred. */
function drawPrimordialDrift(
  ctx: CanvasRenderingContext2D,
  cue: Extract<StageCue, { type: "primordial_drift" }>,
  originX: number,
  originY: number,
  loopMs: number,
  tick: number,
) {
  const center = projectIso(cue.centerX, cue.centerY, cue.z, originX, originY);
  const coag =
    loopMs < cue.coagulateStartMs
      ? 0
      : Math.min(
          1,
          (loopMs - cue.coagulateStartMs) /
            Math.max(1, cue.coagulateEndMs - cue.coagulateStartMs),
        );

  const clumps: Array<[number, number, number]> = [
    [-18, -7, 0],
    [16, -6, 1],
    [-14, 6, 2],
    [15, 7, 3],
    [-4, -10, 4],
    [6, 9, 5],
    [0, 0, 6],
  ];

  // Swirl & pull clumps inward toward center as coagulation progresses
  const swirlAngle = coag * Math.PI * 2.5;
  for (const [ox, oy, seed] of clumps) {
    const spread = 1 - coag * 0.78;
    const wobbleX = Math.round(Math.sin(tick * 0.7 + seed * 1.4) * (2.5 * (1 - coag * 0.7)));
    const wobbleY = Math.round(Math.cos(tick * 0.6 + seed * 1.1) * (1.5 * (1 - coag * 0.7)));
    const rx = (ox * Math.cos(swirlAngle) - oy * Math.sin(swirlAngle)) * spread;
    const ry = (ox * Math.sin(swirlAngle) * 0.5 + oy * Math.cos(swirlAngle)) * spread;
    const x = center.sx + Math.round(rx) + wobbleX;
    const y = center.sy + Math.round(ry) + wobbleY;

    const fill =
      coag > 0.68
        ? PAL512.sandTop
        : coag > 0.35
          ? PAL512.cream
          : seed % 2 === 0
            ? PAL512.seaFoam
            : PAL512.cloudLeft;
    const rim = coag > 0.55 ? PAL512.sandLeft : PAL512.seaLight;
    fillIsoDiamond(ctx, x, y, coag > 0.6 ? 4 : 3, 2, fill, rim);
  }

  // Once strongly coagulated, show a glowing solidifying core at the vortex center
  if (coag > 0.55) {
    const coreRx = Math.round(4 + (coag - 0.55) * 14);
    const coreRy = Math.max(2, Math.round(coreRx / 2));
    fillIsoDiamond(
      ctx,
      center.sx,
      center.sy,
      coreRx,
      coreRy,
      PAL512.sandTop,
      PAL512.sandLeft,
    );
    fillIsoDiamond(
      ctx,
      center.sx,
      center.sy - 1,
      Math.max(2, coreRx - 3),
      Math.max(1, coreRy - 1),
      PAL512.cream,
    );
  }
}

function drawDramaticCue(
  ctx: CanvasRenderingContext2D,
  cue: StageCue,
  originX: number,
  originY: number,
  loopMs: number,
  tick: number,
) {
  if (cue.type === "spear_drama") {
    if (loopMs < cue.aimStartMs || loopMs > cue.endMs) return;
    const from = projectIso(cue.fromX, cue.fromY, cue.fromZ, originX, originY);
    const to = projectIso(cue.targetX, cue.targetY, cue.targetZ, originX, originY);
    const handX = from.sx + 2;
    const handY = from.sy - 12;

    // Direction & angle from hand to sea target (rigid fixed-length spear!)
    const dxToSea = to.sx - handX;
    const dyToSea = to.sy - handY;
    const targetAngle = Math.atan2(dyToSea, dxToSea);
    const carryAngle = -1.05; // Matches shoulder-carried angle seamlessly!

    if (loopMs < cue.stirStartMs) {
      // Phase 1: Rotate rigid spear from shoulder carry down to target angle (NO stretching!)
      const p =
        (loopMs - cue.aimStartMs) /
        Math.max(1, cue.stirStartMs - cue.aimStartMs);
      const ease = 1 - (1 - p) * (1 - p);
      const angle = carryAngle + (targetAngle - carryAngle) * ease;
      // Slide grip slightly along shaft as tip dips into sea
      const backLen = 10 * (1 - ease * 0.4);
      const fwdLen = SPEAR_FIXED_LEN - backLen;
      const buttX = handX - Math.cos(angle) * backLen;
      const buttY = handY - Math.sin(angle) * backLen;
      const tipX = handX + Math.cos(angle) * fwdLen;
      const tipY = handY + Math.sin(angle) * fwdLen;
      drawJeweledSpear(ctx, buttX, buttY, tipX, tipY);
      return;
    }

    if (loopMs < cue.liftStartMs) {
      // Phase 2: Stir "koworo-koworo" with rigid fixed-length spear dipping into the swirling sea
      const stirMs = loopMs - cue.stirStartMs;
      const stirSpan = Math.max(1, cue.liftStartMs - cue.stirStartMs);
      const growth = Math.min(1, stirMs / stirSpan);
      const orbitAngle = (stirMs / 480) * Math.PI * 2;
      const vx = to.sx + Math.round(Math.cos(orbitAngle) * 5);
      const vy = to.sy + Math.round(Math.sin(orbitAngle) * 2.5);
      const rOuter = Math.round(11 + growth * 11 + (tick % 3) * 2);
      const rInner = Math.round(5 + growth * 5 + (tick % 2));

      drawIsoRipple(ctx, vx, vy, rOuter, Math.round(rOuter / 2), PAL512.seaLight);
      drawIsoRipple(ctx, vx, vy, rInner, Math.round(rInner / 2), PAL512.seaFoam);

      // Anchor tip at (vx, vy) and project rigid SPEAR_FIXED_LEN back through Izanagi's hand
      const a = Math.atan2(vy - handY, vx - handX);
      const buttX = vx - Math.cos(a) * SPEAR_FIXED_LEN;
      const buttY = vy - Math.sin(a) * SPEAR_FIXED_LEN;
      drawJeweledSpear(ctx, buttX, buttY, vx, vy);
      return;
    }

    // Phase 3: Lift rigid spear back up to shoulder angle while glowing salt droplets drip from tip
    const p =
      (loopMs - cue.liftStartMs) / Math.max(1, cue.endMs - cue.liftStartMs);
    const liftEase = Math.min(1, p * 1.6);
    const liftAngle = targetAngle + (-0.35 - targetAngle) * liftEase;
    const backLen = 8;
    const fwdLen = SPEAR_FIXED_LEN - backLen;
    const buttX = handX - Math.cos(liftAngle) * backLen;
    const buttY = handY - Math.sin(liftAngle) * backLen;
    const tipX = handX + Math.cos(liftAngle) * fwdLen;
    const tipY = handY + Math.sin(liftAngle) * fwdLen;

    drawIsoRipple(ctx, to.sx, to.sy, 16, 8, PAL512.seaLight);
    drawJeweledSpear(ctx, buttX, buttY, tipX, tipY);

    if (p > 0.2) {
      const dp = ((p - 0.2) / 0.8) % 0.45;
      const dropY = tipY + 2 + Math.round((dp / 0.45) * Math.max(12, to.sy - tipY));
      px(ctx, tipX, dropY, 2, 3, PAL512.white);
      px(ctx, tipX, dropY + 1, 2, 1, PAL512.goldLight);
    }
    return;
  }

  if (cue.type === "splash") {
    if (loopMs < cue.startMs || loopMs > cue.endMs) return;
    const p = (loopMs - cue.startMs) / Math.max(1, cue.endMs - cue.startMs);
    const pos = projectIso(cue.x, cue.y, cue.z, originX, originY);
    drawIsoRipple(
      ctx,
      pos.sx,
      pos.sy,
      Math.round(5 + p * 14),
      Math.round(2 + p * 7),
      PAL512.seaFoam,
    );
    const arcs = [
      [-10, -10],
      [-5, -13],
      [4, -14],
      [10, -9],
      [0, -12],
    ];
    for (const [dx, peakY] of arcs) {
      const pxX = pos.sx + Math.round(dx * p);
      const pxY = pos.sy + Math.round(peakY * Math.sin(p * Math.PI));
      px(ctx, pxX, pxY, 2, 2, p < 0.5 ? PAL512.white : PAL512.seaFoam);
    }
    return;
  }

  if (cue.type === "dust") {
    if (loopMs < cue.startMs || loopMs > cue.endMs) return;
    const p = (loopMs - cue.startMs) / Math.max(1, cue.endMs - cue.startMs);
    const pos = projectIso(cue.x, cue.y, cue.z, originX, originY);
    const puffs = [
      [-10, 0],
      [-6, -4],
      [6, -4],
      [10, 0],
    ];
    for (const [dx, dy] of puffs) {
      const x = pos.sx + Math.round(dx * p);
      const y = pos.sy - LAYER_Z_PX + Math.round(dy * p);
      const sz = p < 0.6 ? 2 : 1;
      px(ctx, x, y, sz, sz, p < 0.5 ? PAL512.cream : PAL512.cloudLeft);
    }
    return;
  }

  if (cue.type === "sparkle_burst") {
    if (loopMs < cue.startMs || loopMs > cue.endMs) return;
    const p = (loopMs - cue.startMs) / Math.max(1, cue.endMs - cue.startMs);
    const pos = projectIso(cue.x, cue.y, cue.z, originX, originY);
    const sparks = [
      [-14, -16],
      [-7, -26],
      [0, -30],
      [8, -24],
      [14, -15],
    ];
    for (let i = 0; i < sparks.length; i++) {
      const [dx, dy] = sparks[i];
      const x = pos.sx + Math.round(dx * (0.4 + 0.6 * p));
      const y = pos.sy - LAYER_Z_PX + Math.round(dy * p);
      const col = (tick + i) % 2 === 0 ? PAL512.goldLight : PAL512.white;
      px(ctx, x, y - 1, 1, 3, col);
      px(ctx, x - 1, y, 3, 1, col);
    }
  }
}

function drawForegroundEffect(
  ctx: CanvasRenderingContext2D,
  eff: StageEffect,
  originX: number,
  originY: number,
  safeMs: number,
  t: number,
  tick: number,
) {
  if (eff.type === "vortex_spear") {
    const stirX = Math.round(Math.cos(t * Math.PI * 4) * 5);
    const stirY = Math.round(Math.sin(t * Math.PI * 4) * 2.5);
    const from = projectIso(eff.fromX, eff.fromY, eff.fromZ, originX, originY);
    const to = projectIso(eff.targetX, eff.targetY, eff.targetZ, originX, originY);
    const vx = to.sx + stirX;
    const vy = to.sy + stirY;
    const pulse = tick % 3;

    drawIsoRipple(ctx, vx, vy, 18 + pulse * 2, 9 + pulse, PAL512.seaLight);
    drawIsoRipple(
      ctx,
      vx,
      vy,
      10 + pulse,
      5 + Math.floor(pulse / 2),
      PAL512.seaFoam,
    );
    fillIsoDiamond(ctx, vx, vy, 4, 2, PAL512.white);
    drawJeweledSpear(ctx, from.sx + 2, from.sy - 13, vx, vy);
    return;
  }

  if (eff.type === "snowfall") {
    for (let i = 0; i < eff.density; i++) {
      const x = (i * 37 + Math.floor(safeMs / 120) * ((i % 2) + 1)) % STAGE_W;
      const y = (i * 23 + Math.floor(safeMs / 80) * ((i % 3) + 1)) % (STAGE_H - 14);
      px(ctx, x, y, 1, 1, i % 3 === 0 ? PAL512.white : PAL512.snowLeft);
    }
  }
}

/** Pure helper to generate rectangular prisms of blocks for concise diorama authoring. */
export function fillBlockBox(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  z: number,
  block: BlockPlacement["block"],
  variantFn?: (x: number, y: number) => number,
  extra?: Partial<Pick<BlockPlacement, "phase" | "appearAtMs" | "appearMotion">>,
): BlockPlacement[] {
  const out: BlockPlacement[] = [];
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      out.push({
        x,
        y,
        z,
        block,
        variant: variantFn ? variantFn(x, y) : undefined,
        ...extra,
      });
    }
  }
  return out;
}

/** Pure helper to stack a vertical pillar of blocks from z0..z1. */
export function stackBlocks(
  x: number,
  y: number,
  z0: number,
  z1: number,
  block: BlockPlacement["block"],
  extra?: Partial<Pick<BlockPlacement, "phase" | "appearAtMs" | "appearMotion">>,
): BlockPlacement[] {
  const out: BlockPlacement[] = [];
  for (let z = z0; z <= z1; z++) {
    out.push({ x, y, z, block, ...extra });
  }
  return out;
}
