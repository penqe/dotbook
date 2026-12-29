import type {
  BackdropMood,
  BlockPlacement,
  BlockStage,
  StageActor,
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

/** Crisp integer-scanline 2:1 isometric prism (top diamond + left/right walls). */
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
) {
  const icx = Math.round(cx);
  const icy = Math.round(topCy);
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  const ih = Math.max(1, Math.round(h));

  for (let dx = -irx; dx <= irx; dx++) {
    const bottomEdgeY = Math.round(iry * (1 - Math.abs(dx) / irx));
    const col = dx < 0 ? leftCol : rightCol;
    px(ctx, icx + dx, icy + bottomEdgeY, 1, ih, col);
    px(ctx, icx + dx, icy + bottomEdgeY + ih, 1, 1, lineCol);
  }
  px(ctx, icx - irx, icy, 1, ih + 1, lineCol);
  px(ctx, icx, icy + iry, 1, ih + 1, lineCol);
  px(ctx, icx + irx, icy, 1, ih + 1, lineCol);

  fillIsoDiamond(ctx, icx, icy, irx, iry, topCol, lineCol);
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

/** Draws the stage backdrop mood (strictly 512-color). */
function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  mood: BackdropMood,
  tick: number,
) {
  if (mood === "ocean_day" || mood === "ocean_dusk" || mood === "ocean_dawn") {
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

    px(ctx, 0, 0, STAGE_W, STAGE_H, base);

    const shift = (tick % 4) * 2;
    for (let y = 4; y < STAGE_H; y += 12) {
      const rowOff = (Math.floor(y / 12) % 2) * 12;
      for (let x = -12; x < STAGE_W + 12; x += 24) {
        const ox = x + rowOff + shift;
        px(ctx, ox, y, 2, 1, wave1);
        px(ctx, ox + 2, y + 1, 2, 1, wave1);
        if ((Math.abs(x) + y) % 36 === 0) {
          px(ctx, ox + 3, y + 5, 2, 1, wave2);
        }
      }
    }
    return;
  }

  if (mood === "snow_night") {
    px(ctx, 0, 0, STAGE_W, STAGE_H, PAL512.nightSky);
    px(ctx, 0, 72, STAGE_W, STAGE_H - 72, PAL512.nightMid);
    // Crisp 512-color stars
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

  // sky_cloud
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

/** Draws one standardized isometric block at projected base center (sx, baseY). */
function drawVoxelBlock(
  ctx: CanvasRenderingContext2D,
  spec: BlockSpec,
  sx: number,
  baseY: number,
  variant: number,
  tick: number,
  landingFlash: boolean,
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
  );

  // Subtle Lego/pixel diorama surface details (strictly 512-color)
  const ix = Math.round(sx);
  const iy = Math.round(topCy);

  switch (spec.detail) {
    case "flowers":
      px(ctx, ix - 2, iy - 1, 2, 1, variant % 2 === 0 ? PAL512.pink : PAL512.goldLight);
      px(ctx, ix + 2, iy, 1, 1, PAL512.white);
      break;
    case "wood_grain":
      px(ctx, ix - 3, iy, 3, 1, PAL512.woodLeft);
      px(ctx, ix + 1, iy + 1, 2, 1, PAL512.woodLeft);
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
      // Warm lit window panes on left-front wall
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
      px(ctx, ix, iy - 3, 1, 1, PAL512.white);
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
      // Golden Orthodox onion cupola + tiny pixel cross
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

function drawIsoCharacter(
  ctx: CanvasRenderingContext2D,
  spriteName: string,
  footX: number,
  footY: number,
  facing: IsoFacing,
  stepFrame: number,
  happy = false,
  shadowCol: string = PAL512.woodLeft,
) {
  fillIsoDiamond(ctx, footX, footY, 5, 2, shadowCol);

  const spriteSet =
    ISO_SPRITES[spriteName as keyof typeof ISO_SPRITES] ?? ISO_SPRITES.izanagi;
  const walkIdx = Math.abs(Math.floor(stepFrame)) % 2;
  const key: SpriteKey = happy
    ? facing === "sw" || facing === "nw"
      ? "sw_happy"
      : "se_happy"
    : (`${facing}_${walkIdx}` as SpriteKey);

  const rows = spriteSet[key] ?? spriteSet.se_0;
  const ox = Math.round(footX - 8);
  const oy = Math.round(footY - 21);

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === ".") continue;
      const col = ISO_SPRITE_PALETTE[ch];
      if (col) px(ctx, ox + x, oy + y, 1, 1, col);
    }
  }
}

function drawEmote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: StageEmoteKind,
) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  px(ctx, ix, iy, 10, 9, PAL512.white);
  px(ctx, ix, iy, 10, 1, PAL512.ink);
  px(ctx, ix, iy + 8, 10, 1, PAL512.ink);
  px(ctx, ix, iy, 1, 9, PAL512.ink);
  px(ctx, ix + 9, iy, 1, 9, PAL512.ink);
  px(ctx, ix + 4, iy + 9, 2, 2, PAL512.white);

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
  } else {
    px(ctx, ix + 4, iy + 2, 2, 5, PAL512.gold);
    px(ctx, ix + 2, iy + 4, 6, 1, PAL512.gold);
  }
}

function resolveActorPose(
  actor: StageActor,
  t: number,
): { gx: number; gy: number; gz: number; facing: IsoFacing; happy: boolean } {
  let gx = actor.x;
  let gy = actor.y;
  let facing: IsoFacing = actor.facing;
  let happy = Boolean(actor.happy);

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
      happy = true;
    } else {
      const phase = t / meetRatio;
      // 4 corners in grid space around (centerX, centerY):
      // Front (+r, +r) -> Left (-r, +r) -> Back (-r, -r) -> Right (+r, -r)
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
      const seg = Math.floor((phase % 1) * 4);
      const u = (phase % 1) * 4 - seg;
      const a = verts[seg % 4];
      const b = verts[(seg + 1) % 4];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      gx = a.x + dx * u;
      gy = a.y + dy * u;

      // Convert grid velocity (dx, dy) to isometric screen velocity:
      // screenDx ~ dx - dy, screenDy ~ dx + dy
      const sdx = dx - dy;
      const sdy = dx + dy;
      facing =
        sdx >= 0 ? (sdy >= 0 ? "se" : "ne") : sdy >= 0 ? "sw" : "nw";
    }
  }

  if (actor.turnFacingAfterRatio && t > actor.turnFacingAfterRatio.ratio) {
    facing = actor.turnFacingAfterRatio.facing;
  }
  if (actor.happyAfterRatio !== undefined && t > actor.happyAfterRatio) {
    happy = true;
  }

  return { gx, gy, gz: actor.z, facing, happy };
}

interface DrawableItem {
  depth: number;
  layer: number;
  tieX: number;
  draw: () => void;
}

/**
 * Renders one frame of a declarative `BlockStage` with:
 * 1. Back-to-front, bottom-to-top diorama block buildup wipe on scene entry
 * 2. Strict 512-color 2:1 isometric integer-scanline voxel blocks
 * 3. Unified painter's sort across blocks and 16x24 isometric SD characters
 */
export function renderBlockStageFrame(
  ctx: CanvasRenderingContext2D,
  stage: BlockStage,
  elapsedMs: number,
) {
  const safeMs = Math.max(0, elapsedMs);
  const buildupMs = stage.buildupMs ?? DEFAULT_BUILDUP_MS;
  const playMs = Math.max(0, safeMs - buildupMs);
  const tick = Math.floor(safeMs / 320);
  const t = (playMs % 4800) / 4800; // 4.8s puppetry loop after buildup

  const originX = stage.originX ?? 112;
  const originY = stage.originY ?? 26;

  ctx.imageSmoothingEnabled = false;

  // 1. Backdrop mood
  drawBackdrop(ctx, stage.backdrop, tick);

  // 2. Background floating clouds
  for (const eff of stage.effects) {
    if (eff.type === "floating_cloud") {
      const drift =
        eff.drift > 0 ? Math.round(Math.sin(t * Math.PI * 2) * eff.drift) : 0;
      drawFloatingCloud(ctx, eff.x + drift, eff.y, eff.scale);
    }
  }

  // 3. Compute buildup wave metrics from block extents
  let minDepth = Infinity;
  let maxDepth = -Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = 0;
  for (const b of stage.blocks) {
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

  // 4. Collect ocean/ground shadow footprints for grounded or floating depth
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

    // Cast shadow onto base water/ground plane (or detached offset for floating bridges)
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

    drawables.push({
      depth: b.x + b.y + b.z,
      layer: b.z,
      tieX: b.x,
      draw: () =>
        drawVoxelBlock(
          ctx,
          spec,
          sx,
          sy - dropY,
          b.variant ?? (Math.abs(b.x * 3 + b.y) % 2),
          tick,
          landingFlash,
        ),
    });
  }

  // 5. Add characters into the SAME painter's sort queue so pillars/walls occlude naturally
  const actorStartMs = Math.max(0, buildupMs - 160);
  const actorReady = buildupMs === 0 || safeMs >= actorStartMs;
  const actorDropY =
    buildupMs > 0 && safeMs < buildupMs
      ? Math.round(
          (1 - Math.min(1, Math.max(0, (safeMs - actorStartMs) / 160))) * 14,
        )
      : 0;

  const emotesToDraw: Array<{ x: number; y: number; kind: StageEmoteKind }> = [];
  const stepFrame = Math.floor(playMs / 280);

  if (actorReady) {
    for (const actor of stage.actors) {
      const pose = resolveActorPose(actor, t);
      const { sx, sy } = projectIso(pose.gx, pose.gy, pose.gz, originX, originY);
      const footY = sy - LAYER_Z_PX - actorDropY;

      // Character stands on top of block layer gz, occupying voxel layer (gz + 1)
      drawables.push({
        depth: pose.gx + pose.gy + (pose.gz + 1) + 0.2,
        layer: pose.gz + 1,
        tieX: pose.gx,
        draw: () =>
          drawIsoCharacter(
            ctx,
            actor.sprite,
            sx,
            footY,
            pose.facing,
            stepFrame,
            pose.happy,
            stage.backdrop === "ocean_day" ? PAL512.woodLeft : PAL512.grassLeft,
          ),
      });

      if (actor.emote && safeMs >= buildupMs) {
        const after = actor.emote.afterRatio ?? 0;
        const until = actor.emote.untilRatio ?? 1.01;
        if (t >= after && t <= until) {
          const kind =
            actor.emote.alternateWith && tick % 2 === 1
              ? actor.emote.alternateWith
              : actor.emote.kind;
          emotesToDraw.push({ x: sx - 5, y: footY - 31, kind });
        }
      }
    }
  }

  // 6. Add depth-sorted dynamic props (drifting boat, falling salt drops)
  for (const eff of stage.effects) {
    if (eff.type === "drift_boat" && safeMs >= buildupMs * 0.65) {
      const bx = eff.startX + (eff.endX - eff.startX) * t;
      const by = eff.startY + (eff.endY - eff.startY) * t;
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
    } else if (eff.type === "salt_drop" && (buildupMs === 0 || safeMs < buildupMs + 220)) {
      // Salt droplets drip from the raised spear tip while the island forms,
      // participating in the unified depth sort so they never draw over foreground deities.
      const to = projectIso(eff.targetX, eff.targetY, eff.targetZ, originX, originY);
      const dropProgress = (safeMs % 520) / 520;
      const dropY = 16 + Math.round(dropProgress * Math.max(14, to.sy - 22));
      drawables.push({
        depth: eff.targetX + eff.targetY + eff.targetZ + 0.05,
        layer: eff.targetZ + 1,
        tieX: eff.targetX,
        draw: () => {
          drawPixelLine(ctx, to.sx - 28, 0, to.sx - 2, 16, PAL512.gold, 2);
          px(ctx, to.sx, dropY, 2, 3, PAL512.white);
          px(ctx, to.sx, dropY + 1, 2, 1, PAL512.goldLight);
          if (dropProgress > 0.8) {
            drawIsoRipple(ctx, to.sx, to.sy - 2, 6, 3, PAL512.seaFoam);
          }
        },
      });
    }
  }

  // Sort strictly back-to-front, bottom-to-top
  drawables.sort(
    (a, b) => a.depth - b.depth || a.layer - b.layer || a.tieX - b.tieX,
  );
  for (const item of drawables) {
    item.draw();
  }

  // 7. Foreground narrative effects (spear vortex, snowfall)
  if (safeMs >= buildupMs * 0.75) {
    for (const eff of stage.effects) {
      drawForegroundEffect(ctx, eff, originX, originY, safeMs, t, tick);
    }
  }

  // 8. Emote bubbles always sit cleanly above characters
  for (const em of emotesToDraw) {
    drawEmote(ctx, em.x, em.y, em.kind);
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
