import { BLOCK_CATALOG, PAL512 } from "../blockCatalog";
import { drawIsoPrism, px } from "../isoPrimitives";
import {
  characterSpecimen,
  customSpecimen,
  drawPedestal,
  type SpecimenSpec,
} from "./primitives";

function drawKaramazovHouse(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  drawPedestal(ctx, "snow_cobble", 18, 24);
  const wall = BLOCK_CATALOG.plaster_wall;
  const roof = BLOCK_CATALOG.roof_slate;
  // Main mansion body
  drawIsoPrism(ctx, 18, 17, 8, 4, 7, wall.top, wall.left, wall.right, wall.line);
  // Warm lit windows on both visible faces
  const flicker = Math.floor(elapsedMs / 360) % 2;
  const glow = flicker === 0 ? PAL512.windowGlow : PAL512.goldLight;
  px(ctx, 13, 19, 2, 2, PAL512.ink);
  px(ctx, 13, 19, 2, 2, glow);
  px(ctx, 21, 19, 2, 2, glow);
  // Pitched slate roof + snow edge
  drawIsoPrism(ctx, 18, 13, 9, 4, 3, roof.top, roof.left, roof.right, roof.line);
  px(ctx, 15, 11, 6, 1, PAL512.snowTop);
  // Brick chimney + gentle rising smoke puff
  drawIsoPrism(
    ctx,
    21,
    10,
    2,
    1,
    3,
    PAL512.brickTop,
    PAL512.brickLeft,
    PAL512.brickRight,
    PAL512.ink,
  );
  px(ctx, 21 + flicker, 6, 2, 1, PAL512.cloudLeft);
  px(ctx, 22 - flicker, 4, 2, 1, PAL512.cloudTop);
}

function drawMonastery(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  drawPedestal(ctx, "monastery_stone", 18, 24);
  const wall = BLOCK_CATALOG.plaster_wall;
  // White stone chapel base
  drawIsoPrism(ctx, 18, 18, 7, 3, 6, wall.top, wall.left, wall.right, wall.line);
  px(ctx, 17, 21, 2, 3, PAL512.woodDarkLeft); // arched door
  // Drum tower
  drawIsoPrism(ctx, 18, 14, 4, 2, 4, wall.top, wall.left, wall.right, wall.line);
  // Iconic golden onion dome (matching BitmapView Scene 4-6)
  px(ctx, 16, 11, 5, 2, PAL512.gold);
  px(ctx, 15, 9, 7, 2, PAL512.gold);
  px(ctx, 16, 8, 5, 1, PAL512.goldLight);
  px(ctx, 17, 7, 3, 1, PAL512.goldLight);
  px(ctx, 18, 6, 1, 1, PAL512.goldDark);
  // Orthodox gold cross at spire tip
  const glint = Math.floor(elapsedMs / 500) % 2 === 0 ? PAL512.white : PAL512.goldLight;
  px(ctx, 18, 3, 1, 4, glint);
  px(ctx, 17, 4, 3, 1, glint);
}

function drawZosimaCell(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  drawPedestal(ctx, "carpet", 18, 24);
  // Icon stand with gleaming gold Orthodox icon
  const stand = BLOCK_CATALOG.wood_dark;
  drawIsoPrism(ctx, 15, 16, 4, 2, 7, stand.top, stand.left, stand.right, stand.line);
  px(ctx, 13, 10, 5, 6, PAL512.ink);
  px(ctx, 14, 11, 3, 4, PAL512.gold);
  px(ctx, 15, 12, 1, 2, PAL512.goldLight);
  // Glowing wax candle beside the icon
  px(ctx, 22, 16, 2, 6, PAL512.cream);
  px(ctx, 23, 16, 1, 6, PAL512.creamShade);
  const flicker = Math.floor(elapsedMs / 240) % 2;
  px(ctx, 22, 14 - flicker, 2, 2, PAL512.lava);
  px(ctx, 22, 13 - flicker, 1, 1, PAL512.goldLight);
}

function drawTavern(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  drawPedestal(ctx, "wood_floor", 18, 24);
  const brick = BLOCK_CATALOG.brick_wall;
  const roof = BLOCK_CATALOG.wood_dark;
  // Warm brick tavern building
  drawIsoPrism(ctx, 18, 17, 8, 4, 7, brick.top, brick.left, brick.right, brick.line);
  const glow = Math.floor(elapsedMs / 400) % 2 === 0 ? PAL512.windowGlow : PAL512.goldLight;
  // Warm glowing tavern windows + sign
  px(ctx, 12, 19, 3, 2, glow);
  px(ctx, 21, 19, 3, 2, glow);
  drawIsoPrism(ctx, 18, 13, 9, 4, 3, roof.top, roof.left, roof.right, roof.line);
  // Golden tavern signboard sticking out
  px(ctx, 25, 17, 3, 2, PAL512.gold);
  px(ctx, 26, 17, 1, 1, PAL512.vermilion);
}

function drawCobbleStreet(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  drawPedestal(ctx, "snow_cobble", 18, 24);
  // Second raised snowy sidewalk curb
  const snow = BLOCK_CATALOG.snow;
  drawIsoPrism(ctx, 13, 20, 6, 3, 2, snow.top, snow.left, snow.right, PAL512.slateLeft);
  // Iron streetlamp standing on the snowy curb
  px(ctx, 14, 9, 1, 11, PAL512.ink);
  px(ctx, 13, 19, 3, 1, PAL512.ink);
  px(ctx, 14, 9, 4, 1, PAL512.ink);
  // Warm lantern glow
  const pulse = Math.floor(elapsedMs / 420) % 2;
  px(ctx, 17, 10, 3, 3, PAL512.windowGlow);
  px(ctx, 18, 11, 1, 1, pulse === 0 ? PAL512.white : PAL512.goldLight);
  // Tiny light halo on snow below
  px(ctx, 17, 22, 3, 1, PAL512.goldLight);
}

function drawKaterinaHouse(ctx: CanvasRenderingContext2D) {
  drawPedestal(ctx, "plaster_blue", 18, 24);
  const wall = BLOCK_CATALOG.plaster_wall;
  // Aristocratic ivory manor with blue mansard roof
  drawIsoPrism(ctx, 18, 17, 8, 4, 7, wall.top, wall.left, wall.right, wall.line);
  px(ctx, 13, 19, 2, 3, PAL512.windowGlow);
  px(ctx, 21, 19, 2, 3, PAL512.windowGlow);
  drawIsoPrism(
    ctx,
    18,
    13,
    8,
    4,
    3,
    PAL512.seaLight,
    PAL512.blueCloth,
    PAL512.seaDeep,
    PAL512.ink,
  );
  px(ctx, 16, 11, 4, 1, PAL512.white);
}

function drawGrushenkaHouse(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  // Riverbank water + snowy wood cottage
  drawPedestal(ctx, "island_water", 18, 24);
  const wall = BLOCK_CATALOG.wood_wall;
  drawIsoPrism(ctx, 18, 18, 7, 3, 5, wall.top, wall.left, wall.right, wall.line);
  const glow = Math.floor(elapsedMs / 360) % 2 === 0 ? PAL512.lavaBright : PAL512.windowGlow;
  px(ctx, 14, 19, 2, 2, glow);
  px(ctx, 20, 19, 2, 2, glow);
  // Crimson-trimmed snowy roof
  drawIsoPrism(
    ctx,
    18,
    14,
    8,
    3,
    3,
    PAL512.snowTop,
    PAL512.vermilion,
    PAL512.vermilionDark,
    PAL512.ink,
  );
}

function drawSkotoprigonyevsk(ctx: CanvasRenderingContext2D) {
  drawPedestal(ctx, "snow_cobble", 18, 24);
  // Mini town cluster: church dome in back, two cottages in front
  const wall = BLOCK_CATALOG.plaster_wall;
  drawIsoPrism(ctx, 18, 16, 4, 2, 5, wall.top, wall.left, wall.right, wall.line);
  px(ctx, 16, 11, 5, 3, PAL512.gold);
  px(ctx, 17, 10, 3, 1, PAL512.goldLight);
  px(ctx, 18, 8, 1, 2, PAL512.white);
  // Left cottage
  drawIsoPrism(ctx, 12, 20, 4, 2, 3, PAL512.slateTop, wall.left, wall.right, wall.line);
  px(ctx, 11, 21, 1, 1, PAL512.windowGlow);
  // Right cottage
  drawIsoPrism(ctx, 24, 20, 4, 2, 3, PAL512.brickTop, PAL512.woodLeft, PAL512.woodRight, PAL512.ink);
  px(ctx, 24, 21, 1, 1, PAL512.windowGlow);
}

function drawInheritance(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  drawPedestal(ctx, "carpet", 18, 24);
  const bob = Math.floor(elapsedMs / 500) % 2;
  // Wax-sealed 3,000 ruble envelope
  px(ctx, 10, 13 - bob, 11, 8, PAL512.ink);
  px(ctx, 11, 14 - bob, 9, 6, PAL512.cream);
  px(ctx, 12, 15 - bob, 7, 1, PAL512.creamShade);
  px(ctx, 14, 16 - bob, 3, 3, PAL512.vermilion); // crimson wax seal
  px(ctx, 15, 17 - bob, 1, 1, PAL512.vermilionLight);
  // Gleaming gold ruble coin stack beside it
  px(ctx, 21, 15, 5, 6, PAL512.ink);
  px(ctx, 22, 16, 3, 1, PAL512.goldLight);
  px(ctx, 22, 17, 3, 1, PAL512.gold);
  px(ctx, 22, 18, 3, 1, PAL512.goldLight);
  px(ctx, 22, 19, 3, 1, PAL512.goldDark);
}

function drawEverythingPermitted(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  drawPedestal(ctx, "velvet_plinth", 18, 24);
  const tilt = Math.floor(elapsedMs / 550) % 2;
  // Glowing golden-silver balance scales floating above plinth
  px(ctx, 17, 8, 2, 13, PAL512.gold);
  px(ctx, 15, 20, 6, 2, PAL512.goldDark);
  // Crossbeam tilting gently
  px(ctx, 10, 10 + tilt, 16, 1, PAL512.goldLight);
  // Left pan
  px(ctx, 11, 11 + tilt, 1, 4, PAL512.cloudLeft);
  px(ctx, 9, 15 + tilt, 5, 2, PAL512.seaLight);
  // Right pan
  px(ctx, 24, 11 - tilt, 1, 4, PAL512.cloudLeft);
  px(ctx, 22, 15 - tilt, 5, 2, PAL512.vermilionLight);
  // Star above
  px(ctx, 17, 5, 2, 2, PAL512.white);
}

function drawStarets(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  drawPedestal(ctx, "monastery_stone", 18, 24);
  const pulse = Math.floor(elapsedMs / 450) % 2;
  // Radiant golden Orthodox halo + cross floating over plinth
  px(ctx, 14, 7, 8, 1, PAL512.goldLight);
  px(ctx, 13, 8, 1, 8, PAL512.gold);
  px(ctx, 22, 8, 1, 8, PAL512.gold);
  px(ctx, 14, 16, 8, 1, PAL512.goldDark);
  // Inner glowing cross
  const core = pulse === 0 ? PAL512.white : PAL512.goldLight;
  px(ctx, 17, 9, 2, 10, core);
  px(ctx, 15, 11, 6, 2, core);
  px(ctx, 16, 15, 4, 1, PAL512.gold);
}

function drawBuffoonery(ctx: CanvasRenderingContext2D, elapsedMs: number) {
  drawPedestal(ctx, "carpet", 18, 24);
  const bob = Math.floor(elapsedMs / 420) % 2;
  // Crimson & gold jester crown + sparkling bells
  px(ctx, 12, 14 - bob, 12, 5, PAL512.ink);
  px(ctx, 13, 15 - bob, 5, 3, PAL512.vermilion);
  px(ctx, 18, 15 - bob, 5, 3, PAL512.blueCloth);
  px(ctx, 13, 17 - bob, 10, 1, PAL512.gold);
  // Three jester prongs with golden bells
  px(ctx, 11, 11 - bob, 3, 4, PAL512.vermilion);
  px(ctx, 10, 10 - bob, 2, 2, PAL512.goldLight);
  px(ctx, 17, 9 - bob, 2, 6, PAL512.gold);
  px(ctx, 17, 8 - bob, 2, 2, PAL512.white);
  px(ctx, 22, 11 - bob, 3, 4, PAL512.blueCloth);
  px(ctx, 24, 10 - bob, 2, 2, PAL512.goldLight);
}

export const KARAMAZOV_SPECIMENS: Record<string, SpecimenSpec> = {
  // Cast (exact 16x24 BitmapView ISO_SPRITES)
  "person:fyodor": characterSpecimen("fyodor", "warm_interior", "carpet"),
  "person:dmitri": characterSpecimen("dmitri", "winter_night", "snow_cobble"),
  "person:ivan": characterSpecimen("ivan", "warm_interior", "wood_floor"),
  "person:alexey": characterSpecimen("alyosha", "winter_night", "monastery_stone"),
  "person:zosima": characterSpecimen("zosima", "warm_interior", "wood_floor"),
  "person:grushenka": characterSpecimen("grushenka", "warm_interior", "warm_wood"),
  "person:katerina": characterSpecimen("katerina", "winter_night", "plaster_blue"),
  "person:smerdyakov": characterSpecimen("smerdyakov", "warm_interior", "wood_floor"),

  // Places, items & concepts
  "place:skotoprigonyevsk": customSpecimen("winter_night", drawSkotoprigonyevsk),
  "place:karamazov-house": customSpecimen("winter_night", drawKaramazovHouse),
  "place:cobble-street": customSpecimen("winter_night", drawCobbleStreet),
  "place:katerina-house": customSpecimen("winter_night", drawKaterinaHouse),
  "place:tavern": customSpecimen("warm_interior", drawTavern),
  "place:monastery": customSpecimen("winter_night", drawMonastery),
  "place:zosima-cell": customSpecimen("warm_interior", drawZosimaCell),
  "place:grushenka-house": customSpecimen("winter_night", drawGrushenkaHouse),
  "item:inheritance": customSpecimen("relic_dark", drawInheritance),
  "concept:everything-permitted": customSpecimen("relic_dark", drawEverythingPermitted),
  "concept:starets": customSpecimen("warm_interior", drawStarets),
  "concept:buffoonery": customSpecimen("relic_dark", drawBuffoonery),
};
