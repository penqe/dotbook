import { BLOCK_CATALOG, c512, PAL512 } from "../blockCatalog";
import {
  drawIsoPrism,
  fillIsoDiamond as drawIsoDiamond,
  px,
} from "../isoPrimitives";

export const SPECIMEN_W = 36;
export const SPECIMEN_H = 32;

export type BackdropKind =
  | "warm_interior"
  | "winter_night"
  | "myth_sea"
  | "myth_heaven"
  | "relic_dark";

export type PedestalKind =
  | "carpet"
  | "snow_cobble"
  | "wood_floor"
  | "monastery_stone"
  | "plaster_blue"
  | "warm_wood"
  | "cloud"
  | "island_water"
  | "velvet_plinth";

export interface CharacterSpecimen {
  kind: "character";
  spriteId: string;
  backdrop: BackdropKind;
  pedestal: PedestalKind;
}

export interface CustomSpecimen {
  kind: "custom";
  backdrop: BackdropKind;
  draw: (ctx: CanvasRenderingContext2D, elapsedMs: number) => void;
}

export type SpecimenSpec = CharacterSpecimen | CustomSpecimen;

export function characterSpecimen(
  spriteId: string,
  backdrop: BackdropKind,
  pedestal: PedestalKind,
): CharacterSpecimen {
  return {
    kind: "character",
    spriteId,
    backdrop,
    pedestal,
  };
}

export function customSpecimen(
  backdrop: BackdropKind,
  draw: (ctx: CanvasRenderingContext2D, elapsedMs: number) => void,
): CustomSpecimen {
  return {
    kind: "custom",
    backdrop,
    draw,
  };
}

export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  kind: BackdropKind,
  elapsedMs: number,
) {
  const tick = Math.floor(elapsedMs / 480);

  if (kind === "warm_interior") {
    px(ctx, 0, 0, SPECIMEN_W, SPECIMEN_H, PAL512.interiorBg);
    px(ctx, 0, 4, SPECIMEN_W, 14, PAL512.interiorMid);
    // Subtle wood paneling bands like BitmapView interior rooms
    for (let y = 4; y < 18; y += 4) {
      px(ctx, 0, y, SPECIMEN_W, 1, PAL512.interiorBg);
    }
    px(ctx, 0, 18, SPECIMEN_W, 1, PAL512.woodDarkRight);
  } else if (kind === "winter_night") {
    px(ctx, 0, 0, SPECIMEN_W, SPECIMEN_H, PAL512.nightSky);
    px(ctx, 0, 0, SPECIMEN_W, 14, PAL512.nightMid);
    px(ctx, 0, 14, SPECIMEN_W, 2, c512(1, 2, 3));
    // Gentle twinkling snow/star motes
    const stars: Array<[number, number]> = [
      [5, 4],
      [30, 5],
      [11, 9],
      [27, 11],
      [6, 15],
    ];
    stars.forEach(([sx, sy], i) => {
      const y = (sy + ((tick + i) % 3)) % 18;
      px(ctx, sx, y, 1, 1, (tick + i) % 2 === 0 ? PAL512.nightStar : PAL512.moonHalo);
    });
  } else if (kind === "myth_sea") {
    px(ctx, 0, 0, SPECIMEN_W, 13, PAL512.dawnMid);
    px(ctx, 0, 10, SPECIMEN_W, 4, PAL512.dawnBlush);
    px(ctx, 0, 14, SPECIMEN_W, SPECIMEN_H - 14, PAL512.seaDeep);
    px(ctx, 0, 14, SPECIMEN_W, 2, PAL512.seaMid);
    // Subtle sea shimmer
    const shift = tick % 2;
    px(ctx, 4 + shift, 18, 4, 1, PAL512.seaLight);
    px(ctx, 27 - shift, 21, 4, 1, PAL512.seaLight);
  } else if (kind === "myth_heaven") {
    px(ctx, 0, 0, SPECIMEN_W, 12, PAL512.duskSea);
    px(ctx, 0, 12, SPECIMEN_W, 10, PAL512.duskMid);
    px(ctx, 0, 22, SPECIMEN_W, SPECIMEN_H - 22, PAL512.duskShadow);
    // Golden celestial motes
    const phase = tick % 2;
    px(ctx, 6, 5, 1, 1, phase === 0 ? PAL512.goldLight : PAL512.duskAmber);
    px(ctx, 29, 6, 1, 1, phase === 1 ? PAL512.goldLight : PAL512.duskAmber);
    px(ctx, 26, 12, 1, 1, PAL512.duskAmber);
  } else {
    // relic_dark: museum display cabinet backdrop
    px(ctx, 0, 0, SPECIMEN_W, SPECIMEN_H, PAL512.nightSky);
    px(ctx, 2, 2, SPECIMEN_W - 4, SPECIMEN_H - 4, c512(1, 1, 3));
    // Subtle corner display ticks
    px(ctx, 2, 2, 2, 1, PAL512.moonHalo);
    px(ctx, 2, 2, 1, 2, PAL512.moonHalo);
    px(ctx, SPECIMEN_W - 4, 2, 2, 1, PAL512.moonHalo);
    px(ctx, SPECIMEN_W - 3, 2, 1, 2, PAL512.moonHalo);
  }
}

export function drawPedestal(
  ctx: CanvasRenderingContext2D,
  kind: PedestalKind,
  cx = 18,
  cy = 23,
) {
  switch (kind) {
    case "carpet": {
      const w = BLOCK_CATALOG.wood_plank;
      drawIsoPrism(ctx, cx, cy, 12, 5, 3, w.top, w.left, w.right, w.line);
      drawIsoDiamond(ctx, cx, cy, 8, 3, PAL512.carpetTop, PAL512.carpetRight);
      break;
    }
    case "snow_cobble": {
      const b = BLOCK_CATALOG.cobble;
      drawIsoPrism(ctx, cx, cy, 12, 5, 3, b.top, b.left, b.right, b.line);
      // Frost highlight flecks
      px(ctx, cx - 7, cy, 2, 1, PAL512.snowTop);
      px(ctx, cx + 5, cy + 1, 2, 1, PAL512.snowTop);
      px(ctx, cx - 2, cy - 2, 3, 1, PAL512.snowLeft);
      break;
    }
    case "wood_floor": {
      const b = BLOCK_CATALOG.wood_plank;
      drawIsoPrism(ctx, cx, cy, 12, 5, 3, b.top, b.left, b.right, b.line);
      px(ctx, cx - 4, cy - 1, 5, 1, PAL512.woodTop2);
      px(ctx, cx - 2, cy + 1, 6, 1, PAL512.woodLeft);
      break;
    }
    case "monastery_stone": {
      const b = BLOCK_CATALOG.snow;
      drawIsoPrism(ctx, cx, cy, 12, 5, 3, b.top, b.left, b.right, PAL512.slateLeft);
      drawIsoDiamond(ctx, cx, cy, 7, 3, PAL512.cream, PAL512.cloudRight);
      break;
    }
    case "plaster_blue": {
      const b = BLOCK_CATALOG.roof_slate;
      drawIsoPrism(ctx, cx, cy, 12, 5, 3, PAL512.snowTop, b.left, b.right, b.line);
      drawIsoDiamond(ctx, cx, cy, 7, 3, PAL512.dawnMid, PAL512.slateTop);
      break;
    }
    case "warm_wood": {
      const b = BLOCK_CATALOG.wood_wall;
      drawIsoPrism(ctx, cx, cy, 12, 5, 3, b.top, b.left, b.right, b.line);
      drawIsoDiamond(ctx, cx, cy, 7, 3, PAL512.carpetTop, PAL512.vermilionDark);
      break;
    }
    case "cloud": {
      const b = BLOCK_CATALOG.cloud;
      drawIsoPrism(ctx, cx, cy, 12, 5, 3, b.top, b.left, b.right, b.line);
      px(ctx, cx - 6, cy - 1, 4, 1, PAL512.white);
      px(ctx, cx + 2, cy + 1, 3, 1, PAL512.cloudLeft);
      break;
    }
    case "island_water": {
      const b = BLOCK_CATALOG.water;
      drawIsoPrism(ctx, cx, cy, 13, 5, 3, b.top, b.left, b.right, b.line);
      px(ctx, cx - 6, cy, 3, 1, PAL512.seaFoam);
      px(ctx, cx + 4, cy + 1, 3, 1, PAL512.seaLight);
      break;
    }
    case "velvet_plinth": {
      const b = BLOCK_CATALOG.wood_dark;
      drawIsoPrism(ctx, cx, cy, 11, 5, 3, PAL512.slateTop, b.left, b.right, b.line);
      drawIsoDiamond(ctx, cx, cy, 7, 3, PAL512.slateLeft, PAL512.ink);
      break;
    }
  }
}
