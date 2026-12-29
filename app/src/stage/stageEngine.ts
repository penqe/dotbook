/**
 * MSX turboR "Illusion City"-inspired 8-bit Isometric Quarter-View Puppetry Engine
 * - Logical resolution: 224x128 px
 * - Strict 512-color palette: RGB 8 discrete levels (0..7 -> 0..255)
 * - Crisp integer-scanline 2:1 isometric blocks (zero anti-aliasing)
 * - 16x24 px 3D-projected Pattern D isometric SD character sprites (SE/SW/NE/NW)
 */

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

const RGB8 = [0, 36, 73, 109, 146, 182, 219, 255] as const;

/** Strictly quantizes any RGB channel 0..7 into the 512-color 9-bit RGB space. */
export function c512(r: number, g: number, b: number): string {
  const cr = RGB8[Math.max(0, Math.min(7, Math.round(r)))];
  const cg = RGB8[Math.max(0, Math.min(7, Math.round(g)))];
  const cb = RGB8[Math.max(0, Math.min(7, Math.round(b)))];
  return `rgb(${cr},${cg},${cb})`;
}

// Curated 512-color palette tokens (all strictly on the 8x8x8 RGB cube)
const P = {
  ink: c512(1, 1, 1),
  white: c512(7, 7, 7),
  cream: c512(7, 7, 6),
  gold: c512(7, 6, 2),
  goldLight: c512(7, 7, 4),
  goldDark: c512(5, 4, 1),
  vermilion: c512(6, 2, 2),
  vermilionLight: c512(7, 4, 4),
  blueCloth: c512(2, 4, 6),

  seaDeep: c512(1, 3, 5),
  seaMid: c512(2, 4, 6),
  seaLight: c512(3, 5, 7),
  seaFoam: c512(5, 7, 7),
  seaShadow: c512(0, 2, 4),

  duskSea: c512(2, 2, 4),
  duskMid: c512(4, 3, 5),
  duskWave: c512(6, 4, 4),
  duskShadow: c512(1, 1, 3),

  dawnSea: c512(2, 4, 5),
  dawnMid: c512(4, 5, 6),
  dawnGold: c512(7, 6, 4),
  dawnShadow: c512(1, 3, 4),

  sandTop: c512(7, 6, 4),
  sandLeft: c512(6, 5, 3),
  sandRight: c512(5, 4, 2),

  grassTop: c512(3, 5, 2),
  grassLight: c512(4, 6, 3),
  grassLeft: c512(2, 4, 2),
  grassRight: c512(1, 3, 1),

  woodTop: c512(6, 4, 2),
  woodTop2: c512(6, 5, 3),
  woodPost: c512(7, 5, 3),
  woodLeft: c512(4, 2, 1),
  woodRight: c512(3, 2, 1),

  cloudTop: c512(7, 7, 7),
  cloudLeft: c512(6, 6, 7),
  cloudRight: c512(5, 5, 6),
  cloudLine: c512(3, 4, 6),

  rockTop: c512(5, 4, 4),
  rockLeft: c512(4, 3, 3),
  rockRight: c512(3, 2, 2),
  lava: c512(7, 3, 1),
  pink: c512(7, 5, 6),
};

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

/** Crisp integer-scanline 2:1 isometric prism (top diamond + left/right vertical faces). */
function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  h: number,
  topCol: string,
  leftCol: string,
  rightCol: string,
  lineCol = P.ink,
) {
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  const ih = Math.max(1, Math.round(h));

  // Left-front & right-front vertical walls via integer column scanlines
  for (let dx = -irx; dx <= irx; dx++) {
    const bottomEdgeY = Math.round(iry * (1 - Math.abs(dx) / irx));
    const col = dx < 0 ? leftCol : rightCol;
    px(ctx, icx + dx, icy + bottomEdgeY, 1, ih, col);
    // Bottom rim outline
    px(ctx, icx + dx, icy + bottomEdgeY + ih, 1, 1, lineCol);
  }
  // Vertical edge lines (leftmost, center ridge, rightmost)
  px(ctx, icx - irx, icy, 1, ih + 1, lineCol);
  px(ctx, icx, icy + iry, 1, ih + 1, lineCol);
  px(ctx, icx + irx, icy, 1, ih + 1, lineCol);

  // Top diamond face
  fillIsoDiamond(ctx, icx, icy, irx, iry, topCol, lineCol);
}

/** Crisp pixel ellipse ring (no anti-aliasing) for isometric water ripples. */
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

/** Crisp pixel line (Bresenham) for spears & sparkles. */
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

/** Quiet isometric ocean background with animated 2:1 wave dashes. */
function drawIsoOcean(
  ctx: CanvasRenderingContext2D,
  mood: "day" | "dusk" | "dawn",
  tick: number,
) {
  const base =
    mood === "dusk" ? P.duskSea : mood === "dawn" ? P.dawnSea : P.seaDeep;
  const wave1 =
    mood === "dusk" ? P.duskMid : mood === "dawn" ? P.dawnMid : P.seaMid;
  const wave2 =
    mood === "dusk" ? P.duskWave : mood === "dawn" ? P.dawnGold : P.seaLight;

  px(ctx, 0, 0, STAGE_W, STAGE_H, base);

  const shift = (tick % 4) * 2;
  for (let y = 4; y < STAGE_H; y += 12) {
    const rowOff = (Math.floor(y / 12) % 2) * 12;
    for (let x = -12; x < STAGE_W + 12; x += 24) {
      const ox = x + rowOff + shift;
      // 2:1 diagonal wave dash
      px(ctx, ox, y, 2, 1, wave1);
      px(ctx, ox + 2, y + 1, 2, 1, wave1);
      if ((Math.abs(x) + y) % 36 === 0) {
        px(ctx, ox + 3, y + 5, 2, 1, wave2);
      }
    }
  }
}

/** Floating 2:1 isometric cloud cluster. */
function drawIsoCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
) {
  drawIsoBox(
    ctx,
    x,
    y,
    Math.round(12 * scale),
    Math.round(6 * scale),
    Math.round(3 * scale),
    P.cloudTop,
    P.cloudLeft,
    P.cloudRight,
    P.cloudLine,
  );
  drawIsoBox(
    ctx,
    x + Math.round(12 * scale),
    y + Math.round(3 * scale),
    Math.round(8 * scale),
    Math.round(4 * scale),
    Math.round(2 * scale),
    P.cloudTop,
    P.cloudLeft,
    P.cloudRight,
    P.cloudLine,
  );
}

/** Draws a finalized Pattern D 16x24 isometric SD sprite + elliptical shadow. */
function drawIsoCharacter(
  ctx: CanvasRenderingContext2D,
  who: "izanagi" | "izanami",
  footX: number,
  footY: number,
  facing: IsoFacing,
  stepFrame: number,
  happy = false,
  shadowCol = P.woodLeft,
) {
  // Grounded 2:1 isometric diamond shadow under feet
  fillIsoDiamond(ctx, footX, footY, 6, 3, shadowCol);

  const walkIdx = Math.abs(Math.floor(stepFrame)) % 2;
  const key: SpriteKey = happy
    ? facing === "sw" || facing === "nw"
      ? "sw_happy"
      : "se_happy"
    : (`${facing}_${walkIdx}` as SpriteKey);

  const rows = ISO_SPRITES[who][key] ?? ISO_SPRITES[who].se_0;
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

/** Small RPG emoticon bubble above a character's head. */
function drawEmote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: "!" | "?" | "heart" | "spark",
) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  px(ctx, ix, iy, 10, 9, P.white);
  px(ctx, ix, iy, 10, 1, P.ink);
  px(ctx, ix, iy + 8, 10, 1, P.ink);
  px(ctx, ix, iy, 1, 9, P.ink);
  px(ctx, ix + 9, iy, 1, 9, P.ink);
  px(ctx, ix + 4, iy + 9, 2, 2, P.white);

  if (type === "!") {
    px(ctx, ix + 4, iy + 2, 2, 3, P.vermilion);
    px(ctx, ix + 4, iy + 6, 2, 1, P.vermilion);
  } else if (type === "?") {
    px(ctx, ix + 3, iy + 2, 4, 1, P.blueCloth);
    px(ctx, ix + 6, iy + 3, 1, 1, P.blueCloth);
    px(ctx, ix + 4, iy + 4, 2, 1, P.blueCloth);
    px(ctx, ix + 4, iy + 6, 2, 1, P.blueCloth);
  } else if (type === "heart") {
    px(ctx, ix + 2, iy + 2, 2, 2, P.vermilion);
    px(ctx, ix + 6, iy + 2, 2, 2, P.vermilion);
    px(ctx, ix + 2, iy + 3, 6, 2, P.vermilion);
    px(ctx, ix + 3, iy + 5, 4, 1, P.vermilion);
    px(ctx, ix + 4, iy + 6, 2, 1, P.vermilion);
  } else {
    px(ctx, ix + 4, iy + 2, 2, 5, P.gold);
    px(ctx, ix + 2, iy + 4, 6, 1, P.gold);
  }
}

/** Isometric sacred wooden pillar (天の御柱) with vermilion/gold finial. */
function drawIsoPillar(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  fillIsoDiamond(ctx, cx, cy + 2, 9, 4, P.grassLeft);
  drawIsoBox(ctx, cx, cy - 22, 5, 3, 24, P.woodPost, P.woodTop, P.woodLeft, P.ink);
  drawIsoBox(ctx, cx, cy - 26, 6, 3, 4, P.goldLight, P.vermilion, P.woodRight, P.ink);
}

/** Isometric mini shrine (八尋殿) on Onogoro Island. */
function drawIsoShrine(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  drawIsoBox(ctx, cx, cy - 8, 12, 6, 9, P.cream, P.cream, P.cloudRight, P.ink);
  // Vermilion roof eaves
  drawIsoBox(ctx, cx, cy - 12, 14, 7, 4, P.vermilionLight, P.vermilion, P.woodRight, P.ink);
  // Gold ridge ornament
  drawIsoBox(ctx, cx, cy - 15, 6, 3, 2, P.goldLight, P.gold, P.goldDark, P.ink);
}

/** Isometric Onogoro Island plateau (layered sand base + lush grass top). */
function drawIsoIsland(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  shadowCol = P.seaShadow,
) {
  // Water shadow & foam edge
  fillIsoDiamond(ctx, cx, cy + 7, rx + 4, ry + 2, shadowCol);
  drawIsoRipple(ctx, cx, cy + 5, rx + 3, ry + 2, P.seaFoam);
  // Sand beach tier
  drawIsoBox(ctx, cx, cy, rx, ry, 5, P.sandTop, P.sandLeft, P.sandRight, P.ink);
  // Grass plateau tier
  drawIsoBox(
    ctx,
    cx,
    cy - 4,
    Math.round(rx * 0.78),
    Math.round(ry * 0.78),
    3,
    P.grassTop,
    P.grassLeft,
    P.grassRight,
    P.ink,
  );
}

/** Helper to depth-sort and draw isometric entities by their foot Y coordinate. */
interface DrawableActor {
  sortY: number;
  draw: () => void;
}

function drawSorted(actors: DrawableActor[]) {
  actors.sort((a, b) => a.sortY - b.sortY);
  for (const a of actors) a.draw();
}

/**
 * Renders one animation frame of a Chapter 1 Kojiki choreography at `elapsedMs`.
 */
export function renderPuppetryFrame(
  ctx: CanvasRenderingContext2D,
  choreography: string,
  elapsedMs: number,
) {
  const safeMs = Math.max(0, elapsedMs);
  const tick = Math.floor(safeMs / 320);
  const t = (safeMs % 4800) / 4800; // 4.8s puppetry loop

  ctx.imageSmoothingEnabled = false;

  switch (choreography) {
    // -------------------------------------------------------------------------
    // Scene 1: 天の浮橋で、こおろこおろ (Isometric 2:1 Floating Bridge + Vortex)
    // -------------------------------------------------------------------------
    case "kuniumi-01": {
      drawIsoOcean(ctx, "day", tick);
      const cloudDrift = Math.round(Math.sin(t * Math.PI * 2) * 4);
      drawIsoCloud(ctx, 36 + cloudDrift, 20, 1);

      // 2:1 Isometric Floating Bridge (NE -> SW): centerline cy = 122 - cx / 2
      const segments: Array<{ i: number; cx: number; cy: number }> = [];
      for (let i = 0; i < 15; i++) {
        segments.push({ i, cx: 224 - i * 16, cy: 10 + i * 8 });
      }

      // Pass 1: Ocean shadow under bridge
      for (const s of segments) {
        fillIsoDiamond(ctx, s.cx, s.cy + 16, 20, 10, P.seaShadow);
      }

      // Pass 2: Support pilings dipping into foam (every 3 segments)
      for (const s of segments) {
        if (s.i % 3 === 1) {
          drawIsoBox(ctx, s.cx + 10, s.cy + 6, 3, 2, 13, P.woodLeft, P.woodLeft, P.woodRight, P.ink);
          px(ctx, s.cx + 6, s.cy + 20, 9, 1, P.seaFoam);
        }
      }

      // Pass 3: Bridge deck planks + far-side (NW) handrail posts (symmetric cadence: i % 2 === 0)
      for (const s of segments) {
        drawIsoBox(
          ctx,
          s.cx,
          s.cy,
          18,
          9,
          6,
          s.i % 2 === 0 ? P.woodTop : P.woodTop2,
          P.woodLeft,
          P.woodRight,
          P.ink,
        );
        if (s.i % 2 === 0) {
          // NW post base at (cx - 9, cy - 5), top at (cx - 9, cy - 11)
          drawIsoBox(ctx, s.cx - 9, s.cy - 11, 2, 1, 6, P.woodPost, P.woodLeft, P.woodRight, P.ink);
        }
      }

      // Pass 4: Izanagi & Izanami standing ON the bridge deck centerline (cy = 122 - cx / 2)
      const stirX = Math.round(Math.cos(t * Math.PI * 4) * 5);
      const stirY = Math.round(Math.sin(t * Math.PI * 4) * 2.5);
      const step = Math.floor(safeMs / 420);

      drawSorted([
        {
          sortY: 64,
          draw: () =>
            drawIsoCharacter(ctx, "izanami", 116, 64, "se", step, t > 0.72),
        },
        {
          sortY: 74,
          draw: () =>
            drawIsoCharacter(ctx, "izanagi", 96, 74, "se", step, false),
        },
      ]);

      // Pass 5: Front-side (SE) handrail posts (exact symmetric partner at i % 2 === 0!)
      for (const s of segments) {
        if (s.i % 2 === 0) {
          // SE post base at (cx + 9, cy + 5), top at (cx + 9, cy - 1)
          drawIsoBox(ctx, s.cx + 9, s.cy - 1, 2, 1, 6, P.woodPost, P.woodLeft, P.woodRight, P.ink);
        }
      }

      // Pass 6: Animated isometric concentric vortex & golden jeweled spear
      const vx = 142 + stirX;
      const vy = 98 + stirY;
      const pulse = tick % 3;
      drawIsoRipple(ctx, vx, vy, 20 + pulse * 2, 10 + pulse, P.seaLight);
      drawIsoRipple(ctx, vx, vy, 12 + pulse, 6 + Math.floor(pulse / 2), P.seaFoam);
      fillIsoDiamond(ctx, vx, vy, 5, 2, P.white);

      // Golden spear from Izanagi's hand on the bridge down into the vortex
      drawPixelLine(ctx, 100, 66, vx, vy, P.goldDark, 2);
      drawPixelLine(ctx, 99, 65, vx - 1, vy - 1, P.gold, 1);
      px(ctx, vx - 1, vy - 1, 3, 2, P.goldLight);

      if (t > 0.45 && t < 0.8) {
        drawEmote(ctx, 104, 34, t > 0.62 ? "spark" : "!");
      }
      break;
    }

    // -------------------------------------------------------------------------
    // Scene 2: しずくがぽとり、オノゴロ島 (Rising Isometric Island + Salt Drops)
    // -------------------------------------------------------------------------
    case "kuniumi-02": {
      drawIsoOcean(ctx, "day", tick);
      drawIsoCloud(ctx, 26, 16, 0.9);
      drawIsoCloud(ctx, 178, 22, 0.85);

      const grow = Math.min(1, t * 1.4);
      const rx = Math.round(28 + grow * 28);
      const ry = Math.round(14 + grow * 14);
      const icx = 112;
      const icy = 74;

      drawIsoIsland(ctx, icx, icy, rx, ry);

      // Falling glowing salt droplets from spear tip above
      const dropY = 14 + Math.round(((safeMs % 1100) / 1100) * 48);
      drawPixelLine(ctx, 78, 0, 106, 22, P.gold, 2);
      px(ctx, 108, dropY, 2, 3, P.white);
      px(ctx, 108, dropY + 1, 2, 1, P.goldLight);

      // Once island rises, show shrine, pillar, and cheering deities!
      const actors: DrawableActor[] = [];
      if (grow > 0.55) {
        actors.push({ sortY: 56, draw: () => drawIsoShrine(ctx, 128, 60) });
        actors.push({ sortY: 64, draw: () => drawIsoPillar(ctx, 94, 66) });
      }
      if (grow > 0.72) {
        const step = Math.floor(safeMs / 350);
        actors.push({
          sortY: 74,
          draw: () =>
            drawIsoCharacter(ctx, "izanagi", 100, 74, "se", step, true, P.grassLeft),
        });
        actors.push({
          sortY: 78,
          draw: () =>
            drawIsoCharacter(ctx, "izanami", 122, 78, "sw", step, true, P.grassLeft),
        });
      }
      drawSorted(actors);

      if (grow > 0.85) {
        drawEmote(ctx, 107, 42, "spark");
      }
      break;
    }

    // -------------------------------------------------------------------------
    // Scene 3: 柱をぐるり、あなにやし (True 4-Dir Isometric Diamond Orbit!)
    // -------------------------------------------------------------------------
    case "kuniumi-03": {
      drawIsoOcean(ctx, "day", tick);
      drawIsoIsland(ctx, 112, 72, 68, 34);

      const step = Math.floor(safeMs / 240);
      const meet = t > 0.74;

      // Isometric diamond orbit around pillar (112, 68), facing ALWAYS matches movement velocity!
      const orbitPos = (phase: number, clockwise: boolean): { x: number; y: number; f: IsoFacing } => {
        const verts = clockwise
          ? [
              { x: 112, y: 86 }, // Front
              { x: 78, y: 69 },  // Left
              { x: 112, y: 52 }, // Back
              { x: 146, y: 69 }, // Right
            ]
          : [
              { x: 112, y: 86 }, // Front
              { x: 146, y: 69 }, // Right
              { x: 112, y: 52 }, // Back
              { x: 78, y: 69 },  // Left
            ];
        const seg = Math.floor((phase % 1) * 4);
        const u = ((phase % 1) * 4) - seg;
        const a = verts[seg % 4];
        const b = verts[(seg + 1) % 4];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const f: IsoFacing =
          dx >= 0 ? (dy >= 0 ? "se" : "ne") : dy >= 0 ? "sw" : "nw";
        return { x: a.x + dx * u, y: a.y + dy * u, f };
      };

      const phase = meet ? 0 : t / 0.74;
      const nagi = meet
        ? { x: 101, y: 84, f: "se" as IsoFacing }
        : orbitPos(phase, true);
      const nami = meet
        ? { x: 123, y: 84, f: "sw" as IsoFacing }
        : orbitPos(phase, false);

      drawSorted([
        { sortY: 68, draw: () => drawIsoPillar(ctx, 112, 68) },
        {
          sortY: nagi.y,
          draw: () =>
            drawIsoCharacter(ctx, "izanagi", nagi.x, nagi.y, nagi.f, step, meet, P.grassLeft),
        },
        {
          sortY: nami.y,
          draw: () =>
            drawIsoCharacter(ctx, "izanami", nami.x, nami.y, nami.f, step, meet, P.grassLeft),
        },
      ]);

      if (meet) {
        drawEmote(ctx, 107, 50, "heart");
      }
      break;
    }

    // -------------------------------------------------------------------------
    // Scene 4: ヒルコと葦船、やりなおし！ (Dusk Isometric Shore + Reed Boat)
    // -------------------------------------------------------------------------
    case "kuniumi-04": {
      drawIsoOcean(ctx, "dusk", tick);

      // Isometric sandy shore on upper-left
      drawIsoIsland(ctx, 56, 56, 58, 29, P.duskShadow);

      // Small wooden pier jutting SE into dusk ocean
      drawIsoBox(ctx, 94, 68, 12, 6, 4, P.woodTop, P.woodLeft, P.woodRight, P.ink);

      // Isometric reed boat (葦船) drifting SE along 2:1 diagonal
      const bx = 114 + Math.round(t * 76);
      const by = 78 + Math.round(t * 38) + (tick % 2);
      drawIsoRipple(ctx, bx, by + 4, 12, 6, P.duskWave);
      drawIsoBox(ctx, bx, by, 10, 5, 3, P.gold, P.goldDark, P.woodRight, P.ink);
      // Tiny bundle inside reed boat
      fillIsoDiamond(ctx, bx, by - 1, 4, 2, P.cream, P.ink);

      const step = Math.floor(safeMs / 500);
      const talk = t > 0.62;
      drawSorted([
        {
          sortY: 56,
          draw: () =>
            drawIsoCharacter(ctx, "izanagi", 64, 56, "se", step, false, P.grassLeft),
        },
        {
          sortY: 64,
          draw: () =>
            drawIsoCharacter(
              ctx,
              "izanami",
              82,
              64,
              talk ? "nw" : "se",
              step,
              false,
              P.sandLeft,
            ),
        },
      ]);

      drawEmote(ctx, talk ? 68 : 78, 28, "?");
      break;
    }

    // -------------------------------------------------------------------------
    // Scene 5: もういちど、柱のまわりへ (Dawn Isometric Pillar Orbit + Celebration)
    // -------------------------------------------------------------------------
    case "kuniumi-05": {
      drawIsoOcean(ctx, "dawn", tick);
      drawIsoCloud(ctx, 18, 14, 0.9);
      drawIsoCloud(ctx, 174, 16, 0.9);
      drawIsoIsland(ctx, 112, 72, 68, 34, P.dawnShadow);

      const step = Math.floor(safeMs / 240);
      const done = t > 0.7;
      const phase = done ? 0 : t / 0.7;

      const orbitPos = (p: number, clockwise: boolean): { x: number; y: number; f: IsoFacing } => {
        const verts = clockwise
          ? [
              { x: 112, y: 85 }, // Front
              { x: 80, y: 69 },  // Left
              { x: 112, y: 53 }, // Back
              { x: 144, y: 69 }, // Right
            ]
          : [
              { x: 112, y: 85 }, // Front
              { x: 144, y: 69 }, // Right
              { x: 112, y: 53 }, // Back
              { x: 80, y: 69 },  // Left
            ];
        const seg = Math.floor((p % 1) * 4);
        const u = ((p % 1) * 4) - seg;
        const a = verts[seg % 4];
        const b = verts[(seg + 1) % 4];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const f: IsoFacing =
          dx >= 0 ? (dy >= 0 ? "se" : "ne") : dy >= 0 ? "sw" : "nw";
        return { x: a.x + dx * u, y: a.y + dy * u, f };
      };

      const nagi = done
        ? { x: 100, y: 84, f: "se" as IsoFacing }
        : orbitPos(phase, false);
      const nami = done
        ? { x: 124, y: 84, f: "sw" as IsoFacing }
        : orbitPos(phase, true);

      drawSorted([
        { sortY: 68, draw: () => drawIsoPillar(ctx, 112, 68) },
        {
          sortY: nagi.y,
          draw: () =>
            drawIsoCharacter(ctx, "izanagi", nagi.x, nagi.y, nagi.f, step, done, P.grassLeft),
        },
        {
          sortY: nami.y,
          draw: () =>
            drawIsoCharacter(ctx, "izanami", nami.x, nami.y, nami.f, step, done, P.grassLeft),
        },
      ]);

      if (done) {
        drawEmote(ctx, 107, 46, tick % 2 === 0 ? "heart" : "spark");
      }
      break;
    }

    // -------------------------------------------------------------------------
    // Scene 6: 大八島国、ぜんぶそろった！ (Isometric Archipelago Panorama)
    // -------------------------------------------------------------------------
    case "kuniumi-06":
    default: {
      drawIsoOcean(ctx, "day", tick);
      drawIsoCloud(ctx, 16, 12, 0.8);
      drawIsoCloud(ctx, 182, 14, 0.8);

      // 8 isometric islands of Oyashima — sorted back-to-front by Y (painter's algorithm!)
      const islands = [
        { x: 84, y: 42, rx: 12, ry: 6, volcano: false },   // 隠岐
        { x: 164, y: 46, rx: 12, ry: 6, volcano: false },  // 佐渡
        { x: 28, y: 58, rx: 10, ry: 5, volcano: false },   // 対馬
        { x: 52, y: 70, rx: 10, ry: 5, volcano: false },   // 壱岐
        { x: 176, y: 74, rx: 28, ry: 14, volcano: true },  // 大倭豊秋津島 (Honshu)
        { x: 112, y: 76, rx: 32, ry: 16, volcano: false }, // 淡路・本州中央
        { x: 42, y: 94, rx: 22, ry: 11, volcano: true },   // 筑紫 (Kyushu - closer -> drawn AFTER Iki!)
        { x: 96, y: 104, rx: 20, ry: 10, volcano: false }, // 四国
      ].sort((a, b) => a.y - b.y);

      for (const isl of islands) {
        drawIsoIsland(ctx, isl.x, isl.y, isl.rx, isl.ry);
        if (isl.volcano) {
          // Tiny isometric mountain peak
          drawIsoBox(ctx, isl.x + 2, isl.y - 10, 6, 3, 5, P.rockTop, P.rockLeft, P.rockRight, P.ink);
          px(ctx, isl.x + 1, isl.y - 12, 3, 2, P.white);
        } else if (isl.rx >= 20) {
          // Tiny pink flowers
          px(ctx, isl.x - 6, isl.y - 5, 2, 2, P.pink);
          px(ctx, isl.x + 8, isl.y - 4, 2, 2, P.goldLight);
        }
      }

      const step = Math.floor(safeMs / 320);
      drawSorted([
        {
          sortY: 74,
          draw: () =>
            drawIsoCharacter(ctx, "izanagi", 103, 74, "se", step, true, P.grassLeft),
        },
        {
          sortY: 78,
          draw: () =>
            drawIsoCharacter(ctx, "izanami", 121, 78, "sw", step, true, P.grassLeft),
        },
      ]);

      drawEmote(ctx, 107, 42, "spark");
      break;
    }
  }
}
