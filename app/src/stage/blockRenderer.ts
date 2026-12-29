import type {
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
export const DEFAULT_BUILDUP_MS = 920;
export const DEFAULT_DURATION_MS = 9600;

const DROP_DURATION_MS = 140;
const DROP_HEIGHT_PX = 18;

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
    default:
      return null;
  }
}

interface NeighborFlags {
  /** Adjacent same-group block at (x, y - 1, z) — top-right NE edge */
  ne: boolean;
  /** Adjacent same-group block at (x - 1, y, z) — top-left NW edge */
  nw: boolean;
  /** Adjacent same-group block at (x + 1, y, z) — bottom-right SE edge */
  se: boolean;
  /** Adjacent same-group block at (x, y + 1, z) — bottom-left SW edge */
  sw: boolean;
  /** Any block sitting directly on top at (x, y, z + 1) */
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

/**
 * Crisp integer-scanline 2:1 isometric prism with optional per-edge seamless blending:
 * interior edges between adjacent same-group terrain blocks soften to subtle seam shading,
 * while perimeter and elevation edges remain sharp ink outlines.
 */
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

  // Front vertical faces (SW = left, SE = right)
  for (let dx = -irx; dx <= irx; dx++) {
    const bottomEdgeY = Math.round(iry * (1 - Math.abs(dx) / irx));
    const isLeft = dx < 0;
    const col = isLeft ? leftCol : rightCol;
    px(ctx, icx + dx, icy + bottomEdgeY, 1, ih, col);

    // Bottom rim outline (soften if merged into front neighbor on that side)
    const mergedFront = isLeft ? Boolean(neighbors?.sw) : Boolean(neighbors?.se);
    if (!mergedFront) {
      px(ctx, icx + dx, icy + bottomEdgeY + ih, 1, 1, lineCol);
    }
  }

  // Vertical corner lines: keep perimeter corners sharp, hide interior seam verticals
  if (!neighbors?.sw) {
    px(ctx, icx - irx, icy, 1, ih + 1, lineCol);
  }
  if (!neighbors?.sw && !neighbors?.se) {
    px(ctx, icx, icy + iry, 1, ih + 1, seamCol ?? lineCol);
  }
  if (!neighbors?.se) {
    px(ctx, icx + irx, icy, 1, ih + 1, lineCol);
  }

  // Top diamond fill (no hard outline yet)
  fillIsoDiamond(ctx, icx, icy, irx, iry, topCol);

  // Per-edge top diamond border (NW, NE, SW, SE)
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

/** Rich 512-color layered backdrop with horizon shading & shimmering water paths. */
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
        ? PAL512.duskWave
        : mood === "ocean_dawn"
          ? PAL512.dawnGold
          : PAL512.seaLight;
    const glint =
      mood === "ocean_dusk"
        ? PAL512.gold
        : mood === "ocean_dawn"
          ? PAL512.goldLight
          : PAL512.seaFoam;

    px(ctx, 0, 0, STAGE_W, STAGE_H, base);
    // Subtle horizon depth band + 512-color dither transition
    px(ctx, 0, 0, STAGE_W, 14, farBand);
    for (let x = 0; x < STAGE_W; x += 4) {
      px(ctx, x, 14, 2, 1, farBand);
      px(ctx, x + 2, 15, 2, 1, farBand);
    }

    // Animated 2:1 diagonal wave dashes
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

    // Shimmering sunlight / sunset path across the water
    const sunX = mood === "ocean_dusk" ? 186 : mood === "ocean_dawn" ? 112 : 168;
    for (let y = 20; y < STAGE_H - 16; y += 7) {
      const wobble = ((tick + y) % 3) - 1;
      const w = mood === "ocean_day" ? 3 : 6 + (y % 5);
      px(ctx, sunX - Math.floor(w / 2) + wobble, y, w, 1, glint);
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

/** Draws a floating isometric cloud cluster in background space. */
function drawFloatingCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
) {
  drawIsoPrism(
    ctx,
    x,
    y,
    Math.round(12 * scale),
    Math.round(6 * scale),
    Math.round(3 * scale),
    PAL512.cloudTop,
    PAL512.cloudLeft,
    PAL512.cloudRight,
    PAL512.cloudLine,
  );
  drawIsoPrism(
    ctx,
    x + Math.round(12 * scale),
    y + Math.round(3 * scale),
    Math.round(8 * scale),
    Math.round(4 * scale),
    Math.round(2 * scale),
    PAL512.cloudTop,
    PAL512.cloudLeft,
    PAL512.cloudRight,
    PAL512.cloudLine,
  );
}

/** Draws distant animated seabirds gliding across the upper sky. */
function drawSkyBirds(
  ctx: CanvasRenderingContext2D,
  count: number,
  yBand: number,
  safeMs: number,
) {
  const flap = Math.floor(safeMs / 240) % 2;
  for (let i = 0; i < count; i++) {
    const speed = 14 + (i % 3) * 4;
    const x = ((safeMs / 1000) * speed + i * 68) % (STAGE_W + 24) - 12;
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

/** Draws one standardized isometric block with 512-color dither & environmental animation. */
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
      : spec.id === "grass" || spec.id === "grass_flower"
        ? PAL512.grassLeft
        : spec.id === "sand"
          ? PAL512.sandLeft
          : spec.id === "roof_vermilion"
            ? PAL512.vermilionDark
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

  // Micro-texture dithering & living environmental detail (strictly 512-color)
  if (spec.id === "grass" && !neighbors?.above) {
    // Organic 512-color dither blades swaying gently in the breeze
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
    // Shimenawa (sacred rope) band & swaying white shide paper streamers
    px(ctx, ix - 4, iy + 3, 9, 1, PAL512.goldLight);
    const sway = tick % 2;
    px(ctx, ix - 2 + sway, iy + 4, 1, 2, PAL512.white);
    px(ctx, ix + 2 - sway, iy + 4, 1, 2, PAL512.white);
  } else if (spec.id === "plaster_wall") {
    // Wooden shrine timber frame & fluttering white shide at eave
    px(ctx, ix - 4, iy + 2, 1, 4, PAL512.woodLeft);
    px(ctx, ix + 3, iy + 2, 1, 4, PAL512.woodRight);
    const sway = tick % 2;
    px(ctx, ix - 2 + sway, iy + 3, 1, 2, PAL512.white);
  } else if (spec.id === "roof_vermilion") {
    // Roof tile rib highlights
    px(ctx, ix - 3, iy, 2, 1, PAL512.goldLight);
    px(ctx, ix + 1, iy + 1, 2, 1, PAL512.vermilionDark);
  }

  switch (spec.detail) {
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

/** Draws an expressive 16x24 Pattern D isometric SD sprite with acting poses. */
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
) {
  // Grounded shadow stays anchored on the floor while character hops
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

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    // Expressive upper-body micro-shift for bow/nod and subtle idle breathing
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
}

/** Expressive 8-bit RPG emoticon bubble above a character's head. */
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

  // Smooth single-arc hop during shock/jump beats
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
 * 1. Back-to-front or center-out diorama buildup wipe on scene entry
 * 2. Strict 512-color 2:1 isometric voxel blocks with seamless terrain blending & dither
 * 3. Multi-beat timeline puppetry dramas (Illusion City / Xak III style) & stage cues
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

  // Screen shake cue offset (1px crisp RPG impact)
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

  // 1. Layered 512-color backdrop
  drawBackdrop(ctx, stage.backdrop, tick);

  // 2. Background floating clouds & distant birds
  for (const eff of stage.effects) {
    if (eff.type === "floating_cloud") {
      const drift =
        eff.drift > 0 ? Math.round(Math.sin(t * Math.PI * 2) * eff.drift) : 0;
      drawFloatingCloud(ctx, eff.x + drift, eff.y, eff.scale);
    }
  }
  for (const cue of stage.cues) {
    if (cue.type === "birds") {
      drawSkyBirds(ctx, cue.count, cue.yBand, safeMs);
    }
  }

  // 3. Build spatial lookup & wave extents for seamless neighbors + buildup wipe
  const blockMap = new Map<string, BlockPlacement>();
  let minDepth = Infinity;
  let maxDepth = -Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = 0;

  for (const b of stage.blocks) {
    blockMap.set(`${b.x},${b.y},${b.z}`, b);
    const d = b.x + b.y;
    if (d < minDepth) minDepth = d;
    if (d > maxDepth) maxDepth = d;
    if (b.x < minX) minX = b.x;
    if (b.x > maxX) maxX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.y > maxY) maxY = b.y;
    if (b.z < minZ) minZ = b.z;
    if (b.z > maxZ) maxZ = b.z;
  }

  const depthSpan = Math.max(1, maxDepth - minDepth);
  const zSpan = Math.max(1, maxZ - Math.min(minZ, maxZ));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const maxDist = Math.max(
    1,
    ...stage.blocks.map((b) => Math.hypot(b.x - centerX, b.y - centerY)),
  );
  const buildupStyle = stage.buildupStyle ?? "back_to_front";
  const waveWindow = Math.max(0, buildupMs - DROP_DURATION_MS);

  const shadowColor =
    stage.backdrop === "ocean_dusk"
      ? PAL512.duskShadow
      : stage.backdrop === "ocean_dawn"
        ? PAL512.dawnShadow
        : stage.backdrop === "snow_night"
          ? PAL512.nightSky
          : PAL512.seaShadow;
  const floatingShadowOffset = stage.floatingShadowOffsetY ?? 0;

  const drawables: DrawableItem[] = [];

  // Helper to check if a neighbor block has landed and shares the same seamless terrain group
  const isLandedSameGroup = (
    nx: number,
    ny: number,
    nz: number,
    group: string | null,
  ): boolean => {
    if (!group) return false;
    const nb = blockMap.get(`${nx},${ny},${nz}`);
    return Boolean(nb && getSeamlessGroup(nb.block) === group);
  };

  for (const b of stage.blocks) {
    const spec = BLOCK_CATALOG[b.block];
    if (!spec) continue;

    const { sx, sy } = projectIso(b.x, b.y, b.z, originX, originY);
    if (sx < -28 || sx > STAGE_W + 28 || sy < -28 || sy > STAGE_H + 36) {
      continue;
    }

    const zNorm = (b.z - Math.min(minZ, maxZ)) / zSpan;
    const wave =
      buildupStyle === "center_out"
        ? (Math.hypot(b.x - centerX, b.y - centerY) / maxDist) * 0.55 +
          zNorm * 0.45
        : ((b.x + b.y - minDepth) / depthSpan) * 0.72 + zNorm * 0.28;
    const startMs = wave * waveWindow;

    if (buildupMs > 0 && safeMs < startMs) {
      continue;
    }

    let dropY = 0;
    let landingFlash = false;
    if (buildupMs > 0 && safeMs < startMs + DROP_DURATION_MS) {
      const p = Math.min(1, (safeMs - startMs) / DROP_DURATION_MS);
      const ease = 1 - (1 - p) * (1 - p);
      dropY = Math.round((1 - ease) * DROP_HEIGHT_PX);
      landingFlash = p >= 0.82 && p < 0.99;
    }

    // Cast shadow onto base plane (or detached offset for floating bridges)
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
    }

    const group = getSeamlessGroup(b.block);
    const neighbors: NeighborFlags | undefined =
      dropY === 0 && group
        ? {
            ne: isLandedSameGroup(b.x, b.y - 1, b.z, group),
            nw: isLandedSameGroup(b.x - 1, b.y, b.z, group),
            se: isLandedSameGroup(b.x + 1, b.y, b.z, group),
            sw: isLandedSameGroup(b.x, b.y + 1, b.z, group),
            above: blockMap.has(`${b.x},${b.y},${b.z + 1}`),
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
          sy - dropY,
          b.variant ?? (Math.abs(b.x * 3 + b.y) % 2),
          tick,
          landingFlash,
          neighbors,
        ),
    });
  }

  // 4. Add actors into the unified 3D painter's sort queue
  const actorStartMs = Math.max(0, buildupMs - 160);
  const actorReady = buildupMs === 0 || safeMs >= actorStartMs;
  const actorDropY =
    buildupMs > 0 && safeMs < buildupMs
      ? Math.round(
          (1 - Math.min(1, Math.max(0, (safeMs - actorStartMs) / 160))) * 14,
        )
      : 0;

  const emotesToDraw: Array<{ x: number; y: number; kind: StageEmoteKind }> = [];
  const stepFrame = Math.floor(playMs / 220);

  if (actorReady) {
    for (const actor of stage.actors) {
      const state = actor.timeline
        ? resolveTimelineActor(actor, actor.timeline, loopMs)
        : resolveLegacyActorPose(actor, t, tick);

      const { sx, sy } = projectIso(state.gx, state.gy, state.gz, originX, originY);
      const footY = sy - LAYER_Z_PX - actorDropY;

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

  // 5. Depth-sorted dynamic props (drifting boat, salt drops)
  for (const eff of stage.effects) {
    if (eff.type === "drift_boat" && safeMs >= buildupMs * 0.65) {
      const launchMs = eff.launchAtMs ?? 0;
      const arriveMs = eff.arriveAtMs ?? durationMs;
      const progress =
        loopMs <= launchMs
          ? 0
          : Math.min(1, (loopMs - launchMs) / Math.max(1, arriveMs - launchMs));
      const bx = eff.startX + (eff.endX - eff.startX) * progress;
      const by = eff.startY + (eff.endY - eff.startY) * progress;
      const { sx, sy } = projectIso(bx, by, eff.z, originX, originY);
      const bob = tick % 2;
      drawables.push({
        depth: bx + by + eff.z + 0.2,
        layer: eff.z,
        tieX: bx,
        draw: () => {
          drawIsoRipple(ctx, sx, sy + 2 + bob, 11, 5, PAL512.duskWave);
          drawIsoPrism(
            ctx,
            sx,
            sy - 3 + bob,
            9,
            4,
            3,
            PAL512.gold,
            PAL512.goldDark,
            PAL512.woodRight,
            PAL512.ink,
          );
          fillIsoDiamond(ctx, sx, sy - 4 + bob, 4, 2, PAL512.cream, PAL512.ink);
        },
      });
    } else if (
      eff.type === "salt_drop" &&
      (buildupMs === 0 || safeMs < buildupMs + 160)
    ) {
      const to = projectIso(eff.targetX, eff.targetY, eff.targetZ, originX, originY);
      const dropProgress = (safeMs % 480) / 480;
      const dropY = 16 + Math.round(dropProgress * Math.max(14, to.sy - 22));
      drawables.push({
        depth: eff.targetX + eff.targetY + eff.targetZ + 0.05,
        layer: eff.targetZ + 1,
        tieX: eff.targetX,
        draw: () => {
          drawPixelLine(ctx, to.sx - 28, 0, to.sx - 2, 16, PAL512.gold, 2);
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

  // 6. Legacy foreground effects (vortex_spear, snowfall)
  if (safeMs >= buildupMs * 0.75) {
    for (const eff of stage.effects) {
      drawForegroundEffect(ctx, eff, originX, originY, safeMs, t, tick);
    }
  }

  // 7. Time-coded dramatic cues (spear_drama, splash, dust, sparkle_burst)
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
    const handY = from.sy - 13;

    if (loopMs < cue.stirStartMs) {
      // Phase 1: Aim & plunge spear from raised angle down into the ocean
      const p = (loopMs - cue.aimStartMs) / Math.max(1, cue.stirStartMs - cue.aimStartMs);
      const ease = p * p;
      const tipX = handX + (to.sx - handX) * (0.35 + 0.65 * ease);
      const tipY = handY - 12 * (1 - ease) + (to.sy - handY) * ease;
      drawPixelLine(ctx, handX, handY, tipX, tipY, PAL512.goldDark, 2);
      drawPixelLine(ctx, handX - 1, handY - 1, tipX - 1, tipY - 1, PAL512.gold, 1);
      px(ctx, tipX - 1, tipY - 1, 2, 2, PAL512.goldLight);
      return;
    }

    if (loopMs < cue.liftStartMs) {
      // Phase 2: Stir "koworo-koworo" with expanding concentric ripples & spray
      const stirMs = loopMs - cue.stirStartMs;
      const stirSpan = Math.max(1, cue.liftStartMs - cue.stirStartMs);
      const growth = Math.min(1, stirMs / stirSpan);
      const angle = (stirMs / 460) * Math.PI * 2;
      const vx = to.sx + Math.round(Math.cos(angle) * 6);
      const vy = to.sy + Math.round(Math.sin(angle) * 3);
      const rOuter = Math.round(12 + growth * 12 + (tick % 3) * 2);
      const rInner = Math.round(6 + growth * 6 + (tick % 2));

      drawIsoRipple(ctx, vx, vy, rOuter, Math.round(rOuter / 2), PAL512.seaLight);
      drawIsoRipple(ctx, vx, vy, rInner, Math.round(rInner / 2), PAL512.seaFoam);
      fillIsoDiamond(ctx, vx, vy, 4, 2, PAL512.white);

      drawPixelLine(ctx, handX, handY, vx, vy, PAL512.goldDark, 2);
      drawPixelLine(ctx, handX - 1, handY - 1, vx - 1, vy - 1, PAL512.gold, 1);
      px(ctx, vx - 1, vy - 1, 3, 2, PAL512.goldLight);
      return;
    }

    // Phase 3: Lift jeweled spear and drip glowing salt crystal back to sea
    const p = (loopMs - cue.liftStartMs) / Math.max(1, cue.endMs - cue.liftStartMs);
    const lift = Math.min(1, p * 1.4);
    const tipX = to.sx - Math.round(lift * 14);
    const tipY = to.sy - Math.round(lift * 24);
    drawIsoRipple(ctx, to.sx, to.sy, 18, 9, PAL512.seaLight);
    drawPixelLine(ctx, handX, handY, tipX, tipY, PAL512.goldDark, 2);
    drawPixelLine(ctx, handX - 1, handY - 1, tipX - 1, tipY - 1, PAL512.gold, 1);
    px(ctx, tipX - 1, tipY - 1, 3, 2, PAL512.white);

    if (p > 0.25) {
      const dp = ((p - 0.25) / 0.75) % 0.5;
      const dropY = tipY + 3 + Math.round(dp * 2 * (to.sy - tipY));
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

    drawPixelLine(ctx, from.sx + 3, from.sy - 13, vx, vy, PAL512.goldDark, 2);
    drawPixelLine(ctx, from.sx + 2, from.sy - 14, vx - 1, vy - 1, PAL512.gold, 1);
    px(ctx, vx - 1, vy - 1, 3, 2, PAL512.goldLight);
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
): BlockPlacement[] {
  const out: BlockPlacement[] = [];
  for (let z = z0; z <= z1; z++) {
    out.push({ x, y, z, block });
  }
  return out;
}
