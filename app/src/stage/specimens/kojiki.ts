import { BLOCK_CATALOG, PAL512 } from "../blockCatalog";
import {
  drawIsoPrism,
  fillIsoDiamond as drawIsoDiamond,
  px,
} from "../isoPrimitives";
import {
  characterSpecimen,
  customSpecimen,
  drawPedestal,
  type SpecimenSpec,
} from "./primitives";

type KojikiIslandVariant = "peak" | "twin" | "flower" | "rock" | "reed" | "standard";

function drawTakamagahara(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  const bob = Math.floor(elapsedMs / 560) % 2;
  drawPedestal(ctx, "cloud", 18, 24);
  // Secondary floating cloud terrace
  const cl = BLOCK_CATALOG.cloud;
  drawIsoPrism(ctx, 18, 18 - bob, 8, 3, 2, cl.top, cl.left, cl.right, cl.line);
  // Vermilion celestial Torii gate
  px(ctx, 13, 8 - bob, 10, 2, PAL512.vermilion);
  px(ctx, 14, 11 - bob, 8, 1, PAL512.vermilionDark);
  px(ctx, 15, 10 - bob, 1, 8, PAL512.vermilion);
  px(ctx, 20, 10 - bob, 1, 8, PAL512.vermilion);
  px(ctx, 17, 9 - bob, 2, 2, PAL512.goldLight);
}

function drawOnogoro(ctx: CanvasRenderingContext2D) {
  drawPedestal(ctx, "island_water", 18, 24);
  const sand = BLOCK_CATALOG.sand;
  const grass = BLOCK_CATALOG.grass;
  drawIsoPrism(ctx, 18, 21, 9, 4, 2, sand.top, sand.left, sand.right, sand.line);
  drawIsoPrism(ctx, 18, 19, 6, 3, 2, grass.top, grass.left, grass.right, grass.line);
  // Sacred Pillar (天の御柱)
  px(ctx, 17, 8, 2, 11, PAL512.woodPost);
  px(ctx, 18, 8, 1, 11, PAL512.woodLeft);
  px(ctx, 16, 11, 4, 1, PAL512.goldLight); // shimenawa
  px(ctx, 17, 7, 2, 1, PAL512.vermilion);
}

function drawAmenonuboko(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  drawPedestal(ctx, "island_water", 18, 24);
  const drop = Math.floor(elapsedMs / 380) % 3;
  // Diagonal golden jeweled spear descending toward sea
  for (let i = 0; i < 14; i++) {
    px(ctx, 11 + i, 6 + i, 2, 1, i % 3 === 0 ? PAL512.goldLight : PAL512.gold);
  }
  // Spearhead jewels
  px(ctx, 24, 19, 2, 2, PAL512.vermilion);
  px(ctx, 13, 8, 2, 2, PAL512.seaFoam);
  // Falling sacred brine drop
  px(ctx, 25, 21 + drop, 1, 1, PAL512.white);
}

function drawAmenomihashira(ctx: CanvasRenderingContext2D) {
  drawPedestal(ctx, "wood_floor", 18, 24);
  const p = BLOCK_CATALOG.pillar_sacred;
  drawIsoPrism(ctx, 18, 10, 3, 2, 14, p.top, p.left, p.right, p.line);
  // Sacred shimenawa rope & white shide paper
  px(ctx, 15, 13, 7, 2, PAL512.gold);
  px(ctx, 16, 15, 1, 2, PAL512.white);
  px(ctx, 19, 15, 1, 2, PAL512.white);
}

function drawYahirodono(ctx: CanvasRenderingContext2D) {
  drawPedestal(ctx, "island_water", 18, 24);
  const g = BLOCK_CATALOG.grass;
  const w = BLOCK_CATALOG.wood_wall;
  const r = BLOCK_CATALOG.roof_thatch;
  drawIsoPrism(ctx, 18, 21, 9, 4, 2, g.top, g.left, g.right, g.line);
  drawIsoPrism(ctx, 18, 16, 6, 3, 5, w.top, w.left, w.right, w.line);
  drawIsoPrism(ctx, 18, 12, 8, 4, 3, r.top, r.left, r.right, r.line);
  // Chigi roof horns
  px(ctx, 15, 9, 1, 3, PAL512.goldLight);
  px(ctx, 20, 9, 1, 3, PAL512.goldLight);
}

function drawOyashima(ctx: CanvasRenderingContext2D) {
  drawPedestal(ctx, "island_water", 18, 24);
  const g = BLOCK_CATALOG.grass;
  const s = BLOCK_CATALOG.sand;
  // Three miniature isometric islands forming an archipelago
  drawIsoPrism(ctx, 18, 17, 5, 2, 2, g.top, g.left, g.right, g.line);
  drawIsoPrism(ctx, 12, 21, 4, 2, 2, s.top, s.left, s.right, s.line);
  px(ctx, 11, 20, 3, 1, PAL512.grassLight);
  drawIsoPrism(ctx, 24, 21, 4, 2, 2, g.top, g.left, g.right, g.line);
  px(ctx, 18, 15, 2, 1, PAL512.pink);
}

function drawKoworokoworo(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  drawPedestal(ctx, "island_water", 18, 24);
  const phase = Math.floor(elapsedMs / 320) % 2;
  // Concentric swirling sea foam vortex
  drawIsoDiamond(ctx, 18, 22, 8, 3, PAL512.seaLight, PAL512.seaFoam);
  drawIsoDiamond(ctx, 18, 22, 4, 2, PAL512.seaMid, phase === 0 ? PAL512.white : PAL512.seaFoam);
  // Golden spear tip stirring the center
  px(ctx, 18, 8, 1, 14, PAL512.gold);
  px(ctx, 17, 9, 1, 2, PAL512.goldLight);
  px(ctx, 14 + phase, 20, 2, 1, PAL512.white);
  px(ctx, 21 - phase, 23, 2, 1, PAL512.white);
}

function drawKojikiIsland(
  ctx: CanvasRenderingContext2D,
  variant: KojikiIslandVariant = "standard",
) {
  drawPedestal(ctx, "island_water", 18, 24);
  const s = BLOCK_CATALOG.sand;
  const g = BLOCK_CATALOG.grass;
  const r = BLOCK_CATALOG.rock;

  if (variant === "twin") {
    drawIsoPrism(ctx, 13, 20, 5, 2, 2, g.top, g.left, g.right, g.line);
    drawIsoPrism(ctx, 23, 20, 5, 2, 2, g.top, g.left, g.right, g.line);
    px(ctx, 13, 18, 2, 1, PAL512.grassLight);
    px(ctx, 23, 18, 2, 1, PAL512.grassLight);
    return;
  }

  drawIsoPrism(ctx, 18, 21, 9, 4, 2, s.top, s.left, s.right, s.line);
  if (variant === "reed") {
    drawIsoPrism(ctx, 18, 19, 6, 2, 1, PAL512.sandTop, s.left, s.right, s.line);
    px(ctx, 16, 16, 1, 3, PAL512.grassTop);
    px(ctx, 19, 15, 1, 4, PAL512.grassLight);
    return;
  }

  drawIsoPrism(ctx, 18, 19, 7, 3, 2, g.top, g.left, g.right, g.line);
  if (variant === "peak") {
    drawIsoPrism(ctx, 18, 15, 4, 2, 4, r.top, r.left, r.right, r.line);
    px(ctx, 17, 13, 3, 1, PAL512.snowTop);
  } else if (variant === "rock") {
    drawIsoPrism(ctx, 17, 16, 4, 2, 3, r.top, r.left, r.right, r.line);
  } else if (variant === "flower") {
    px(ctx, 15, 18, 1, 1, PAL512.pink);
    px(ctx, 20, 19, 1, 1, PAL512.goldLight);
    px(ctx, 18, 17, 1, 1, PAL512.white);
  } else {
    // Mini pine/forest tuft
    px(ctx, 17, 15, 3, 3, PAL512.forestTop);
    px(ctx, 18, 14, 1, 1, PAL512.grassLight);
  }
}

const islandSpecimen = (variant: KojikiIslandVariant) =>
  customSpecimen("myth_sea", (ctx) => drawKojikiIsland(ctx, variant));

export const KOJIKI_SPECIMENS: Record<string, SpecimenSpec> = {
  // Cast (exact 16x24 BitmapView ISO_SPRITES)
  "deity:izanagi": characterSpecimen("izanagi", "myth_heaven", "cloud"),
  "deity:izanami": characterSpecimen("izanami", "myth_heaven", "cloud"),

  // Signature places, items & concepts
  "place:takamagahara": customSpecimen("myth_heaven", drawTakamagahara),
  "place:onogoro": customSpecimen("myth_sea", drawOnogoro),
  "item:amenonuboko": customSpecimen("myth_heaven", drawAmenonuboko),
  "item:amenomihashira": customSpecimen("myth_sea", drawAmenomihashira),
  "concept:yahirodono": customSpecimen("myth_sea", drawYahirodono),
  "concept:oyashima": customSpecimen("myth_sea", drawOyashima),
  "concept:koworokoworo": customSpecimen("myth_sea", drawKoworokoworo),

  // Islands with distinct miniature diorama silhouettes
  "place:oyamato": islandSpecimen("peak"),
  "place:awashima": islandSpecimen("reed"),
  "place:futago": islandSpecimen("twin"),
  "place:iyo-no-futana": islandSpecimen("flower"),
  "place:tsukushi": islandSpecimen("flower"),
  "place:oki": islandSpecimen("rock"),
  "place:sado": islandSpecimen("rock"),
  "place:awaji": islandSpecimen("standard"),
  "place:iki": islandSpecimen("standard"),
  "place:tsushima": islandSpecimen("twin"),
  "place:kibi-no-kojima": islandSpecimen("standard"),
  "place:azukijima": islandSpecimen("flower"),
  "place:ooshima": islandSpecimen("standard"),
  "place:himejima": islandSpecimen("flower"),
  "place:chika": islandSpecimen("rock"),
};
