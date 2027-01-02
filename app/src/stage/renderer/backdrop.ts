import type { BackdropMood } from "@dotbook/core";
import { PAL512 } from "../blockCatalog";
import { px } from "../isoPrimitives";
import { STAGE_H, STAGE_W } from "./metrics";

/** Rich 512-color layered backdrop (clean daytime sea; warm horizon sheen at dusk/dawn). */
export function drawBackdrop(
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

/**
 * Draws a traditional Japanese emakimono horizontal layered cloud ("suyari-gasumi" / すやり霞)
 * instead of an isometric block so clouds read unmistakably as airy sky mist rather than sea ice.
 */
export function drawFloatingCloud(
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

export function drawSkyBirds(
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
