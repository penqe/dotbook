/**
 * MSX turboR "Illusion City"-inspired 8-bit RPG Puppetry (Souen) Engine
 * - Logical resolution: 224x128 px (28 x 16 tiles of 8x8 px)
 * - Strict 512-color palette: RGB 8 discrete levels (0..7 -> 0..255)
 * - Top-down RPG field made of 8x8 px tiles + 16x24 px character sprites
 */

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
  skin: c512(7, 6, 5),
  skinShade: c512(6, 4, 3),
  hair: c512(2, 1, 1),
  gold: c512(7, 6, 2),
  goldDark: c512(5, 4, 1),
  vermilion: c512(6, 2, 2),
  vermilionLight: c512(7, 4, 4),
  blueCloth: c512(2, 4, 6),
  seaDeep: c512(1, 3, 5),
  seaMid: c512(2, 4, 6),
  seaFoam: c512(5, 7, 7),
  duskSea: c512(3, 2, 4),
  duskMid: c512(5, 3, 4),
  duskFoam: c512(7, 5, 4),
  dawnSea: c512(2, 4, 5),
  dawnMid: c512(5, 5, 5),
  dawnGold: c512(7, 6, 4),
  sand: c512(7, 6, 4),
  sandDark: c512(6, 5, 3),
  grass: c512(3, 5, 2),
  grassLight: c512(4, 6, 3),
  grassDark: c512(2, 4, 2),
  wood: c512(5, 3, 2),
  woodLight: c512(6, 4, 2),
  woodDark: c512(3, 2, 1),
  cloud: c512(7, 7, 7),
  cloudShade: c512(6, 6, 7),
  rock: c512(4, 3, 3),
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

type TileKind =
  | "sea"
  | "sea_dusk"
  | "sea_dawn"
  | "cloud"
  | "bridge"
  | "sand"
  | "grass"
  | "flower"
  | "mountain"
  | "volcano"
  | "pillar"
  | "roof"
  | "wall";

/** Renders a single 8x8px top-down RPG field tile at grid (gx, gy). */
function drawTile(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  kind: TileKind,
  tick: number,
) {
  const x = gx * TILE_SIZE;
  const y = gy * TILE_SIZE;
  const wave = (tick + gx + gy * 2) % 4;

  switch (kind) {
    case "sea":
      px(ctx, x, y, 8, 8, P.seaDeep);
      if (wave === 0) {
        px(ctx, x + 1, y + 2, 3, 1, P.seaMid);
        px(ctx, x + 4, y + 6, 3, 1, P.seaMid);
      } else if (wave === 2) {
        px(ctx, x + 2, y + 2, 2, 1, P.seaFoam);
        px(ctx, x + 3, y + 6, 3, 1, P.seaMid);
      }
      break;

    case "sea_dusk":
      px(ctx, x, y, 8, 8, gy < 5 ? P.duskMid : P.duskSea);
      if (wave === 0 || wave === 2) {
        px(ctx, x + (wave === 0 ? 1 : 3), y + 3, 3, 1, P.duskFoam);
      }
      break;

    case "sea_dawn":
      px(ctx, x, y, 8, 8, gy < 5 ? P.dawnMid : P.dawnSea);
      if (wave === 1) {
        px(ctx, x + 2, y + 2, 3, 1, P.dawnGold);
      } else if (wave === 3) {
        px(ctx, x + 1, y + 6, 2, 1, P.seaFoam);
      }
      break;

    case "cloud":
      px(ctx, x, y, 8, 8, P.cloudShade);
      px(ctx, x + 1, y + 1, 6, 5, P.cloud);
      px(ctx, x, y + 2, 8, 4, P.cloud);
      break;

    case "bridge":
      px(ctx, x, y, 8, 8, P.wood);
      px(ctx, x, y, 8, 1, P.woodDark);
      px(ctx, x, y + 7, 8, 1, P.woodDark);
      px(ctx, x + 1, y + 2, 2, 4, P.woodLight);
      px(ctx, x + 5, y + 2, 2, 4, P.woodLight);
      px(ctx, x + 3, y + 1, 1, 6, P.woodDark);
      px(ctx, x + 7, y + 1, 1, 6, P.woodDark);
      break;

    case "sand":
      px(ctx, x, y, 8, 8, P.sand);
      px(ctx, x + 1, y + 2, 1, 1, P.sandDark);
      px(ctx, x + 5, y + 5, 1, 1, P.sandDark);
      px(ctx, x + 6, y + 1, 1, 1, P.cream);
      break;

    case "grass":
      px(ctx, x, y, 8, 8, P.grass);
      px(ctx, x + 1, y + 2, 1, 2, P.grassLight);
      px(ctx, x + 5, y + 5, 1, 2, P.grassDark);
      px(ctx, x + 6, y + 1, 1, 1, P.grassLight);
      break;

    case "flower":
      px(ctx, x, y, 8, 8, P.grass);
      px(ctx, x + 2, y + 2, 2, 2, P.pink);
      px(ctx, x + 3, y + 3, 1, 1, P.gold);
      px(ctx, x + 5, y + 5, 2, 2, P.cream);
      break;

    case "mountain":
      px(ctx, x, y, 8, 8, P.grass);
      px(ctx, x + 3, y + 1, 2, 2, P.cream);
      px(ctx, x + 2, y + 3, 4, 2, P.grassDark);
      px(ctx, x + 1, y + 5, 6, 3, P.grassDark);
      break;

    case "volcano":
      px(ctx, x, y, 8, 8, P.sandDark);
      px(ctx, x + 3, y + 1, 2, 2, P.lava);
      px(ctx, x + 2, y + 3, 4, 2, P.rock);
      px(ctx, x + 1, y + 5, 6, 3, P.rock);
      if (tick % 2 === 0) px(ctx, x + 3, y, 2, 1, P.cream);
      break;

    case "pillar":
      px(ctx, x, y, 8, 8, P.grass);
      px(ctx, x + 2, y, 4, 8, P.wood);
      px(ctx, x + 3, y, 1, 8, P.woodLight);
      px(ctx, x + 1, y + 2, 6, 2, P.cream);
      px(ctx, x + 2, y + 4, 1, 2, P.white);
      px(ctx, x + 5, y + 4, 1, 2, P.white);
      break;

    case "roof":
      px(ctx, x, y, 8, 8, P.woodLight);
      px(ctx, x, y, 8, 2, P.goldDark);
      px(ctx, x, y + 4, 8, 1, P.woodDark);
      px(ctx, x, y + 7, 8, 1, P.woodDark);
      break;

    case "wall":
      px(ctx, x, y, 8, 8, P.cream);
      px(ctx, x, y, 1, 8, P.woodDark);
      px(ctx, x + 7, y, 1, 8, P.woodDark);
      px(ctx, x + 2, y + 2, 4, 4, P.wood);
      break;
  }
}

/**
 * Renders a 16x24px top-down RPG character sprite (MSX turboR / MOTHER-2 proportions).
 * Anchor (x, y) is the top-left of the 16x24 sprite box.
 */
function drawDeitySprite(
  ctx: CanvasRenderingContext2D,
  who: "izanagi" | "izanami",
  x: number,
  y: number,
  stepFrame: number,
  facing: "down" | "left" | "right" | "up" = "down",
  raiseArms = false,
) {
  const step = stepFrame % 2;
  // Soft ground shadow
  px(ctx, x + 3, y + 21, 10, 3, "rgba(0,0,0,0.32)");

  // Hair & silhouette (head: y+1..y+11)
  if (who === "izanagi") {
    // Mizura side buns
    px(ctx, x + 1, y + 4, 3, 5, P.hair);
    px(ctx, x + 12, y + 4, 3, 5, P.hair);
    px(ctx, x + 4, y + 1, 8, 4, P.hair);
  } else {
    // Long dark hair + golden hair ornament
    px(ctx, x + 2, y + 2, 12, 14, P.hair);
    px(ctx, x + 4, y + 1, 8, 3, P.hair);
    px(ctx, x + 11, y + 3, 2, 2, P.gold);
  }

  // Face (unless facing up)
  if (facing !== "up") {
    px(ctx, x + 4, y + 4, 8, 7, P.skin);
    px(ctx, x + 4, y + 10, 8, 1, P.skinShade);
    const eyeShift = facing === "left" ? -1 : facing === "right" ? 1 : 0;
    px(ctx, x + 6 + eyeShift, y + 7, 1, 2, P.ink);
    px(ctx, x + 9 + eyeShift, y + 7, 1, 2, P.ink);
    if (who === "izanami") {
      px(ctx, x + 5 + eyeShift, y + 9, 1, 1, P.vermilionLight);
      px(ctx, x + 10 + eyeShift, y + 9, 1, 1, P.vermilionLight);
    }
  } else {
    px(ctx, x + 4, y + 4, 8, 7, P.hair);
  }

  // Robe / torso (y+11..y+19)
  px(ctx, x + 3, y + 11, 10, 8, P.cream);
  px(ctx, x + 3, y + 11, 1, 8, P.ink);
  px(ctx, x + 12, y + 11, 1, 8, P.ink);

  if (who === "izanagi") {
    // Magatama necklace + blue obi sash
    px(ctx, x + 6, y + 12, 4, 1, P.gold);
    px(ctx, x + 4, y + 15, 8, 2, P.blueCloth);
    px(ctx, x + 4, y + 17, 8, 2, P.cream);
  } else {
    // Vermilion hakama + collar trim
    px(ctx, x + 6, y + 12, 4, 1, P.vermilion);
    px(ctx, x + 4, y + 15, 8, 5, P.vermilion);
    px(ctx, x + 5, y + 15, 6, 1, P.vermilionLight);
  }

  // Arms
  if (raiseArms) {
    px(ctx, x + 1, y + 9, 2, 5, P.cream);
    px(ctx, x + 13, y + 9, 2, 5, P.cream);
    px(ctx, x + 1, y + 8, 2, 2, P.skin);
    px(ctx, x + 13, y + 8, 2, 2, P.skin);
  } else {
    px(ctx, x + 1, y + 12 + step, 2, 5, P.cream);
    px(ctx, x + 13, y + 13 - step, 2, 5, P.cream);
  }

  // Feet (2-frame walk cycle)
  const leftFootY = step === 0 ? y + 19 : y + 20;
  const rightFootY = step === 0 ? y + 20 : y + 19;
  px(ctx, x + 4, leftFootY, 3, 3, P.woodDark);
  px(ctx, x + 9, rightFootY, 3, 3, P.woodDark);
}

/** Small RPG emoticon bubble above a character's head. */
function drawEmote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: "!" | "?" | "heart" | "spark",
) {
  px(ctx, x, y, 10, 9, P.white);
  px(ctx, x, y, 10, 1, P.ink);
  px(ctx, x, y + 8, 10, 1, P.ink);
  px(ctx, x, y, 1, 9, P.ink);
  px(ctx, x + 9, y, 1, 9, P.ink);
  px(ctx, x + 4, y + 9, 2, 2, P.white);

  if (type === "!") {
    px(ctx, x + 4, y + 2, 2, 3, P.vermilion);
    px(ctx, x + 4, y + 6, 2, 1, P.vermilion);
  } else if (type === "?") {
    px(ctx, x + 3, y + 2, 4, 1, P.blueCloth);
    px(ctx, x + 6, y + 3, 1, 1, P.blueCloth);
    px(ctx, x + 4, y + 4, 2, 1, P.blueCloth);
    px(ctx, x + 4, y + 6, 2, 1, P.blueCloth);
  } else if (type === "heart") {
    px(ctx, x + 2, y + 2, 2, 2, P.vermilion);
    px(ctx, x + 6, y + 2, 2, 2, P.vermilion);
    px(ctx, x + 2, y + 3, 6, 2, P.vermilion);
    px(ctx, x + 3, y + 5, 4, 1, P.vermilion);
    px(ctx, x + 4, y + 6, 2, 1, P.vermilion);
  } else {
    px(ctx, x + 4, y + 2, 2, 5, P.gold);
    px(ctx, x + 2, y + 4, 6, 1, P.gold);
  }
}

function drawSplashRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  phase: number,
) {
  const r = 6 + (phase % 3) * 4;
  ctx.strokeStyle = phase % 2 === 0 ? P.white : P.seaFoam;
  ctx.lineWidth = 1;
  ctx.strokeRect(
    Math.round(cx - r),
    Math.round(cy - r * 0.6),
    Math.round(r * 2),
    Math.round(r * 1.2),
  );
}

function fillMap(
  ctx: CanvasRenderingContext2D,
  base: TileKind,
  tick: number,
  overrides: Array<[number, number, TileKind]>,
) {
  const grid: TileKind[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => base),
  );
  for (const [gx, gy, kind] of overrides) {
    if (gx >= 0 && gx < COLS && gy >= 0 && gy < ROWS) {
      grid[gy][gx] = kind;
    }
  }
  for (let gy = 0; gy < ROWS; gy++) {
    for (let gx = 0; gx < COLS; gx++) {
      drawTile(ctx, gx, gy, grid[gy][gx], tick);
    }
  }
}

/**
 * Renders one frame of the scene's top-down 8x8 tile puppetry highlight.
 * @param ctx 224x128 2D canvas context
 * @param choreography scene choreography ID (e.g. "kuniumi-01")
 * @param elapsedMs milliseconds elapsed since playback start
 */
export function renderPuppetryFrame(
  ctx: CanvasRenderingContext2D,
  choreography: string,
  elapsedMs: number,
) {
  const tick = Math.floor(elapsedMs / 240);
  const t = (elapsedMs % 6400) / 6400; // 6.4s loop

  if (choreography === "kuniumi-01") {
    // Scene 1: Floating bridge over swirling primordial sea
    const tiles: Array<[number, number, TileKind]> = [];
    for (let gx = 0; gx < COLS; gx++) {
      for (let gy = 0; gy < 4; gy++) tiles.push([gx, gy, "cloud"]);
      if (gx < 6 || gx > 21) {
        tiles.push([gx, 4, "cloud"], [gx, 5, "cloud"]);
      }
      if (gx >= 6 && gx <= 21) {
        tiles.push([gx, 5, "bridge"], [gx, 6, "bridge"]);
      }
    }
    fillMap(ctx, "sea", tick, tiles);

    // Swirling ocean vortex below the spear
    const sway = Math.round(Math.sin(t * Math.PI * 6) * 8);
    const tipX = 112 + sway;
    const tipY = 98;
    drawSplashRing(ctx, tipX, tipY, tick);
    drawSplashRing(ctx, tipX, tipY, tick + 1);
    px(ctx, tipX - 1, tipY - 1, 3, 3, P.white);

    // Izanagi & Izanami standing on bridge stirring with Amenonuboko
    drawDeitySprite(ctx, "izanagi", 90, 28, tick % 2, "down");
    drawDeitySprite(ctx, "izanami", 118, 28, (tick + 1) % 2, "down");

    // Jeweled spear (Amenonuboko)
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(116, 40);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    px(ctx, tipX - 2, tipY - 2, 4, 3, P.cream);

    if (tick % 6 < 3) drawEmote(ctx, 107, 16, "spark");
    return;
  }

  if (choreography === "kuniumi-02") {
    // Scene 2: Onogoro island — walking around Ame-no-mihashira to meet
    const tiles: Array<[number, number, TileKind]> = [];
    for (let gy = 3; gy <= 13; gy++) {
      for (let gx = 5; gx <= 22; gx++) {
        const edge = gy === 3 || gy === 13 || gx === 5 || gx === 22;
        tiles.push([gx, gy, edge ? "sand" : (gx + gy) % 7 === 0 ? "flower" : "grass"]);
      }
    }
    // Central pillar (Ame-no-mihashira) & Yahirodono hall
    tiles.push([11, 6, "pillar"], [11, 7, "pillar"], [11, 8, "pillar"]);
    for (let gx = 16; gx <= 20; gx++) {
      tiles.push([gx, 5, "roof"], [gx, 6, "roof"], [gx, 7, "wall"]);
    }
    fillMap(ctx, "sea", tick, tiles);

    // Choreography: circle the pillar and meet at the bottom center
    let gx1 = 68;
    let gy1 = 54;
    let gx2 = 104;
    let gy2 = 54;
    let f1: "down" | "left" | "right" | "up" = "right";
    let f2: "down" | "left" | "right" | "up" = "left";
    let met = false;

    if (t < 0.35) {
      const p = t / 0.35;
      gx1 = 64;
      gy1 = 42 + p * 36;
      f1 = "down";
      gx2 = 112;
      gy2 = 42 + p * 36;
      f2 = "down";
    } else if (t < 0.65) {
      const p = (t - 0.35) / 0.3;
      gx1 = 64 + p * 16;
      gy1 = 78;
      f1 = "right";
      gx2 = 112 - p * 16;
      gy2 = 78;
      f2 = "left";
    } else {
      gx1 = 80;
      gy1 = 78;
      gx2 = 96;
      gy2 = 78;
      f1 = "right";
      f2 = "left";
      met = true;
    }

    drawDeitySprite(ctx, "izanagi", gx1, gy1, met ? 0 : tick, f1);
    drawDeitySprite(ctx, "izanami", gx2, gy2, met ? 0 : tick, f2);
    if (met) {
      drawEmote(ctx, 91, 64, t < 0.82 ? "!" : "heart");
    }
    return;
  }

  if (choreography === "kuniumi-03") {
    // Scene 3: Sunset shore — Hiruko's reed boat drifting east
    const tiles: Array<[number, number, TileKind]> = [];
    for (let gy = 9; gy < ROWS; gy++) {
      for (let gx = 0; gx < 14 - (gy - 9); gx++) {
        tiles.push([gx, gy, gy >= 12 && gx < 8 ? "grass" : "sand"]);
      }
    }
    fillMap(ctx, "sea_dusk", tick, tiles);

    // Setting sun on horizon
    px(ctx, 168, 22, 16, 16, P.dawnGold);
    px(ctx, 171, 25, 10, 10, P.cream);

    // Reed boat drifting right across the sea
    const boatX = 110 + t * 92;
    const boatY = 58 + Math.round(Math.sin(t * Math.PI * 8) * 2);
    px(ctx, boatX, boatY + 6, 16, 5, P.wood);
    px(ctx, boatX + 2, boatY + 5, 12, 2, P.woodLight);
    px(ctx, boatX + 7, boatY, 2, 6, P.woodDark);
    px(ctx, boatX + 9, boatY + 1, 5, 4, P.grassLight);

    // Two puzzled deities watching from the sandy shore
    drawDeitySprite(ctx, "izanagi", 28, 72, 0, "right");
    drawDeitySprite(ctx, "izanami", 50, 76, 0, "right");
    if (tick % 4 < 2) {
      drawEmote(ctx, 32, 60, "?");
      drawEmote(ctx, 54, 64, "?");
    }
    return;
  }

  if (choreography === "kuniumi-04") {
    // Scene 4: Birth of Awaji & Shikoku (4-faced island!)
    const tiles: Array<[number, number, TileKind]> = [];
    // Shore where deities stand
    for (let gx = 1; gx <= 7; gx++) {
      for (let gy = 11; gy <= 14; gy++) tiles.push([gx, gy, gy === 11 || gx === 7 ? "sand" : "grass"]);
    }
    // Awaji pops up at t >= 0.2
    if (t >= 0.2) {
      for (let gx = 9; gx <= 12; gx++) {
        for (let gy = 5; gy <= 8; gy++) {
          tiles.push([gx, gy, gx === 9 || gx === 12 || gy === 5 || gy === 8 ? "sand" : "grass"]);
        }
      }
      tiles.push([10, 6, "flower"]);
    }
    // Shikoku (4-cornered island) pops up at t >= 0.5
    if (t >= 0.5) {
      for (let gx = 16; gx <= 24; gx++) {
        for (let gy = 3; gy <= 10; gy++) {
          const edge = gx === 16 || gx === 24 || gy === 3 || gy === 10;
          tiles.push([gx, gy, edge ? "sand" : "grass"]);
        }
      }
      tiles.push([18, 5, "mountain"], [22, 5, "flower"], [18, 8, "flower"], [22, 8, "mountain"]);
    }
    fillMap(ctx, "sea", tick, tiles);

    if (t >= 0.12 && t < 0.32) drawSplashRing(ctx, 88, 56, tick);
    if (t >= 0.42 && t < 0.62) drawSplashRing(ctx, 164, 56, tick);

    // 4-face glowing indicators on Shikoku
    if (t >= 0.55) {
      px(ctx, 142, 36, 4, 4, P.vermilion);
      px(ctx, 178, 36, 4, 4, P.gold);
      px(ctx, 142, 68, 4, 4, P.blueCloth);
      px(ctx, 178, 68, 4, 4, P.pink);
    }

    const raise = (t > 0.1 && t < 0.28) || (t > 0.4 && t < 0.58);
    drawDeitySprite(ctx, "izanagi", 16, 86, tick, "right", raise);
    drawDeitySprite(ctx, "izanami", 36, 90, tick, "right", raise);
    if (t > 0.65) drawEmote(ctx, 28, 74, "spark");
    return;
  }

  if (choreography === "kuniumi-05") {
    // Scene 5: Western & Northern archipelago emerging (Oki, Kyushu volcano, Iki, Tsushima, Sado)
    const tiles: Array<[number, number, TileKind]> = [];
    // Oki (t >= 0.1)
    if (t >= 0.1) {
      tiles.push([12, 3, "sand"], [13, 3, "grass"], [14, 3, "sand"], [13, 4, "grass"]);
    }
    // Kyushu with volcano (t >= 0.25)
    if (t >= 0.25) {
      for (let gx = 4; gx <= 9; gx++) {
        for (let gy = 8; gy <= 13; gy++) {
          tiles.push([gx, gy, gx === 4 || gx === 9 || gy === 8 || gy === 13 ? "sand" : "grass"]);
        }
      }
      tiles.push([6, 10, "volcano"], [7, 10, "mountain"]);
    }
    // Iki & Tsushima (t >= 0.48)
    if (t >= 0.48) {
      tiles.push([3, 5, "grass"], [4, 5, "sand"], [2, 3, "grass"], [3, 3, "sand"]);
    }
    // Sado (t >= 0.68)
    if (t >= 0.68) {
      for (let gx = 20; gx <= 23; gx++) {
        tiles.push([gx, 3, "sand"], [gx, 4, "grass"], [gx, 5, "sand"]);
      }
      tiles.push([21, 4, "mountain"]);
    }
    fillMap(ctx, "sea", tick, tiles);

    if (t >= 0.2 && t < 0.35) drawSplashRing(ctx, 56, 88, tick);
    if (t >= 0.62 && t < 0.78) drawSplashRing(ctx, 174, 36, tick);

    drawDeitySprite(ctx, "izanagi", 124, 88, tick, "left", t > 0.2 && t < 0.75);
    drawDeitySprite(ctx, "izanami", 146, 88, tick, "left", t > 0.2 && t < 0.75);
    if (t > 0.75) drawEmote(ctx, 138, 74, "!");
    return;
  }

  // Scene 6: Sunrise panorama over the 8 islands (Oyashima)
  const tiles: Array<[number, number, TileKind]> = [];
  // Distant islands across dawn sea
  [
    [4, 5], [5, 5], [9, 6], [10, 6], [11, 6], [16, 5], [17, 5], [22, 6], [23, 6],
  ].forEach(([gx, gy]) => tiles.push([gx, gy, "grass"]));
  // Foreground hilltop
  for (let gy = 10; gy < ROWS; gy++) {
    for (let gx = 0; gx < COLS; gx++) {
      tiles.push([gx, gy, gy === 10 ? "sand" : (gx + gy) % 5 === 0 ? "flower" : "grass"]);
    }
  }
  fillMap(ctx, "sea_dawn", tick, tiles);

  // Rising golden sun
  px(ctx, 102, 12, 20, 16, P.dawnGold);
  px(ctx, 106, 15, 12, 10, P.cream);

  const celebrate = tick % 4 < 2;
  drawDeitySprite(ctx, "izanagi", 94, 78, 0, "up", celebrate);
  drawDeitySprite(ctx, "izanami", 114, 78, 0, "up", celebrate);
  if (celebrate) drawEmote(ctx, 107, 64, "spark");
}
