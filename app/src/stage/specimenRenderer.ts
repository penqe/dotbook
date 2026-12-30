import { BLOCK_CATALOG, c512, PAL512 } from "./blockCatalog";
import { ISO_SPRITE_PALETTE, ISO_SPRITES, type SpriteKey } from "./isoSprites";
import { PIXEL_ICON_PALETTE, resolvePixelIconRows } from "../components/PixelIcon";

export const SPECIMEN_W = 36;
export const SPECIMEN_H = 32;

export interface SpecimenRenderOptions {
  entityId: string;
  roles?: readonly string[];
  locked?: boolean;
  elapsedMs?: number;
  celebrate?: boolean;
}

type BackdropKind =
  | "warm_interior"
  | "winter_night"
  | "myth_sea"
  | "myth_heaven"
  | "relic_dark";

type PedestalKind =
  | "carpet"
  | "snow_cobble"
  | "wood_floor"
  | "monastery_stone"
  | "plaster_blue"
  | "warm_wood"
  | "cloud"
  | "island_water"
  | "velvet_plinth";

interface CharacterSpecimen {
  kind: "character";
  spriteId: string;
  backdrop: BackdropKind;
  pedestal: PedestalKind;
}

interface CustomSpecimen {
  kind:
    | "karamazov_house"
    | "monastery"
    | "zosima_cell"
    | "tavern"
    | "cobble_street"
    | "katerina_house"
    | "grushenka_house"
    | "skotoprigonyevsk"
    | "inheritance"
    | "everything_permitted"
    | "starets"
    | "buffoonery"
    | "takamagahara"
    | "onogoro"
    | "amenonuboko"
    | "amenomihashira"
    | "yahirodono"
    | "oyashima"
    | "koworokoworo"
    | "kojiki_island";
  backdrop: BackdropKind;
  variant?: "peak" | "twin" | "flower" | "rock" | "reed" | "standard";
}

type SpecimenSpec = CharacterSpecimen | CustomSpecimen;

/** Single Source of Truth mapping entity IDs to their BitmapView-matched miniature diorama. */
const ENTITY_SPECIMENS: Record<string, SpecimenSpec> = {
  // Karamazov cast (exact 16x24 BitmapView ISO_SPRITES)
  "person:fyodor": {
    kind: "character",
    spriteId: "fyodor",
    backdrop: "warm_interior",
    pedestal: "carpet",
  },
  "person:dmitri": {
    kind: "character",
    spriteId: "dmitri",
    backdrop: "winter_night",
    pedestal: "snow_cobble",
  },
  "person:ivan": {
    kind: "character",
    spriteId: "ivan",
    backdrop: "warm_interior",
    pedestal: "wood_floor",
  },
  "person:alexey": {
    kind: "character",
    spriteId: "alyosha",
    backdrop: "winter_night",
    pedestal: "monastery_stone",
  },
  "person:zosima": {
    kind: "character",
    spriteId: "zosima",
    backdrop: "warm_interior",
    pedestal: "wood_floor",
  },
  "person:grushenka": {
    kind: "character",
    spriteId: "grushenka",
    backdrop: "warm_interior",
    pedestal: "warm_wood",
  },
  "person:katerina": {
    kind: "character",
    spriteId: "katerina",
    backdrop: "winter_night",
    pedestal: "plaster_blue",
  },
  "person:smerdyakov": {
    kind: "character",
    spriteId: "smerdyakov",
    backdrop: "warm_interior",
    pedestal: "wood_floor",
  },

  // Karamazov places, items & concepts
  "place:skotoprigonyevsk": { kind: "skotoprigonyevsk", backdrop: "winter_night" },
  "place:karamazov-house": { kind: "karamazov_house", backdrop: "winter_night" },
  "place:cobble-street": { kind: "cobble_street", backdrop: "winter_night" },
  "place:katerina-house": { kind: "katerina_house", backdrop: "winter_night" },
  "place:tavern": { kind: "tavern", backdrop: "warm_interior" },
  "place:monastery": { kind: "monastery", backdrop: "winter_night" },
  "place:zosima-cell": { kind: "zosima_cell", backdrop: "warm_interior" },
  "place:grushenka-house": { kind: "grushenka_house", backdrop: "winter_night" },
  "item:inheritance": { kind: "inheritance", backdrop: "relic_dark" },
  "concept:everything-permitted": { kind: "everything_permitted", backdrop: "relic_dark" },
  "concept:starets": { kind: "starets", backdrop: "warm_interior" },
  "concept:buffoonery": { kind: "buffoonery", backdrop: "relic_dark" },

  // Kojiki cast (exact 16x24 BitmapView ISO_SPRITES)
  "deity:izanagi": {
    kind: "character",
    spriteId: "izanagi",
    backdrop: "myth_heaven",
    pedestal: "cloud",
  },
  "deity:izanami": {
    kind: "character",
    spriteId: "izanami",
    backdrop: "myth_heaven",
    pedestal: "cloud",
  },

  // Kojiki signature places, items & concepts
  "place:takamagahara": { kind: "takamagahara", backdrop: "myth_heaven" },
  "place:onogoro": { kind: "onogoro", backdrop: "myth_sea" },
  "item:amenonuboko": { kind: "amenonuboko", backdrop: "myth_heaven" },
  "item:amenomihashira": { kind: "amenomihashira", backdrop: "myth_sea" },
  "concept:yahirodono": { kind: "yahirodono", backdrop: "myth_sea" },
  "concept:oyashima": { kind: "oyashima", backdrop: "myth_sea" },
  "concept:koworokoworo": { kind: "koworokoworo", backdrop: "myth_sea" },

  // Kojiki islands with distinct miniature diorama silhouettes
  "place:oyamato": { kind: "kojiki_island", backdrop: "myth_sea", variant: "peak" },
  "place:awashima": { kind: "kojiki_island", backdrop: "myth_sea", variant: "reed" },
  "place:futago": { kind: "kojiki_island", backdrop: "myth_sea", variant: "twin" },
  "place:iyo-no-futana": { kind: "kojiki_island", backdrop: "myth_sea", variant: "flower" },
  "place:tsukushi": { kind: "kojiki_island", backdrop: "myth_sea", variant: "flower" },
  "place:oki": { kind: "kojiki_island", backdrop: "myth_sea", variant: "rock" },
  "place:sado": { kind: "kojiki_island", backdrop: "myth_sea", variant: "rock" },
  "place:awaji": { kind: "kojiki_island", backdrop: "myth_sea", variant: "standard" },
  "place:iki": { kind: "kojiki_island", backdrop: "myth_sea", variant: "standard" },
  "place:tsushima": { kind: "kojiki_island", backdrop: "myth_sea", variant: "twin" },
  "place:kibi-no-kojima": { kind: "kojiki_island", backdrop: "myth_sea", variant: "standard" },
  "place:azukijima": { kind: "kojiki_island", backdrop: "myth_sea", variant: "flower" },
  "place:ooshima": { kind: "kojiki_island", backdrop: "myth_sea", variant: "standard" },
  "place:himejima": { kind: "kojiki_island", backdrop: "myth_sea", variant: "flower" },
  "place:chika": { kind: "kojiki_island", backdrop: "myth_sea", variant: "rock" },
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

  // Left & right side walls
  for (let dx = -irx; dx <= irx; dx++) {
    const edgeY = icy + Math.round(iry * (1 - Math.abs(dx) / irx));
    const col = dx < 0 ? leftCol : rightCol;
    px(ctx, icx + dx, edgeY, 1, ih, col);
    px(ctx, icx + dx, edgeY + ih, 1, 1, lineCol);
    if (dx === -irx || dx === irx) {
      px(ctx, icx + dx, edgeY, 1, ih + 1, lineCol);
    }
  }
  // Center front ridge
  px(ctx, icx, icy + iry, 1, ih, lineCol);

  // Top diamond
  for (let dy = -iry; dy <= iry; dy++) {
    const span = Math.round(irx * (1 - Math.abs(dy) / iry));
    px(ctx, icx - span, icy + dy, span * 2 + 1, 1, topCol);
    px(ctx, icx - span, icy + dy, 1, 1, lineCol);
    px(ctx, icx + span, icy + dy, 1, 1, lineCol);
    if (Math.abs(dy) === iry) {
      px(ctx, icx - span, icy + dy, span * 2 + 1, 1, lineCol);
    }
  }
}

function drawIsoDiamond(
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
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  for (let dy = -iry; dy <= iry; dy++) {
    const span = Math.round(irx * (1 - Math.abs(dy) / iry));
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

function drawBackdrop(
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

function drawPedestal(ctx: CanvasRenderingContext2D, kind: PedestalKind, cx = 18, cy = 23) {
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

function drawIsoCharacter(
  ctx: CanvasRenderingContext2D,
  spriteId: string,
  cx: number,
  footY: number,
  elapsedMs: number,
  celebrate: boolean,
) {
  const spriteSet = ISO_SPRITES[spriteId];
  if (!spriteSet) return;

  const frameIndex = Math.floor(elapsedMs / 520) % 2;
  let key: SpriteKey = frameIndex === 0 ? "se_0" : "se_1";
  let bobY = 0;

  if (celebrate) {
    key = frameIndex === 0 ? "se_happy" : "se_0";
    bobY = frameIndex === 0 ? -1 : 0;
  }

  const rows = spriteSet[key] ?? spriteSet.se_0;

  // Ground contact shadow on pedestal
  px(ctx, cx - 4, footY - 1, 8, 2, "rgba(0,0,0,0.28)");

  const ox = Math.round(cx - 8);
  const oy = Math.round(footY - 21 + bobY);

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === ".") continue;
      const col = ISO_SPRITE_PALETTE[ch];
      if (!col) continue;
      px(ctx, ox + x, oy + y, 1, 1, col);
    }
  }
}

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
  variant: CustomSpecimen["variant"] = "standard",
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

function drawElevatedPixelIcon(
  ctx: CanvasRenderingContext2D,
  entityId: string,
  roles: readonly string[] | undefined,
  elapsedMs: number,
) {
  const isDeity = roles?.includes("deity") || entityId.startsWith("deity:");
  const isPlace = roles?.includes("place") || entityId.startsWith("place:");
  const isItem = roles?.includes("item") || entityId.startsWith("item:");

  const backdrop: BackdropKind = isDeity
    ? "myth_heaven"
    : isPlace
      ? "myth_sea"
      : "relic_dark";
  const pedestal: PedestalKind = isDeity
    ? "cloud"
    : isPlace
      ? "island_water"
      : isItem
        ? "wood_floor"
        : "velvet_plinth";

  drawBackdrop(ctx, backdrop, elapsedMs);
  drawPedestal(ctx, pedestal, 18, 24);

  const bob = Math.floor(elapsedMs / 560) % 2;
  // Floating shadow on pedestal
  px(ctx, 14, 22, 8, 2, "rgba(0,0,0,0.28)");

  const rows = resolvePixelIconRows(entityId);
  const ox = 12; // centered 12px inside 36px
  const oy = 7 - bob;

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const col = PIXEL_ICON_PALETTE[ch];
      if (!col) continue;
      px(ctx, ox + x, oy + y, 1, 1, col);
    }
  }
}

function drawLockedSpecimen(ctx: CanvasRenderingContext2D) {
  drawBackdrop(ctx, "relic_dark", 0);
  drawPedestal(ctx, "velvet_plinth", 18, 24);
  px(ctx, 14, 22, 8, 2, "rgba(0,0,0,0.32)");
  // Crisp pixelated "?" silhouette floating over the empty pedestal
  const qRows = [
    "..cccc..",
    ".c....c.",
    "......c.",
    ".....c..",
    "....c...",
    "....c...",
    "........",
    "....c...",
  ];
  const ox = 14;
  const oy = 9;
  for (let y = 0; y < qRows.length; y++) {
    for (let x = 0; x < qRows[y].length; x++) {
      if (qRows[y][x] === "c") {
        px(ctx, ox + x, oy + y, 1, 1, PAL512.moonHalo);
      }
    }
  }
}

/**
 * Renders a unified 36x32 miniature 2:1 isometric diorama specimen matching
 * BitmapView's exact 512-color palette, isometric blocks, and 16x24 sprites.
 */
export function renderSpecimenFrame(
  ctx: CanvasRenderingContext2D,
  options: SpecimenRenderOptions,
) {
  const {
    entityId,
    roles,
    locked = false,
    elapsedMs = 0,
    celebrate = false,
  } = options;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SPECIMEN_W, SPECIMEN_H);

  if (locked) {
    drawLockedSpecimen(ctx);
    return;
  }

  const spec = ENTITY_SPECIMENS[entityId];
  if (!spec) {
    drawElevatedPixelIcon(ctx, entityId, roles, elapsedMs);
    return;
  }

  drawBackdrop(ctx, spec.backdrop, elapsedMs);

  if (spec.kind === "character") {
    drawPedestal(ctx, spec.pedestal, 18, 24);
    drawIsoCharacter(ctx, spec.spriteId, 18, 24, elapsedMs, celebrate);
    return;
  }

  switch (spec.kind) {
    case "karamazov_house":
      drawKaramazovHouse(ctx, elapsedMs);
      break;
    case "monastery":
      drawMonastery(ctx, elapsedMs);
      break;
    case "zosima_cell":
      drawZosimaCell(ctx, elapsedMs);
      break;
    case "tavern":
      drawTavern(ctx, elapsedMs);
      break;
    case "cobble_street":
      drawCobbleStreet(ctx, elapsedMs);
      break;
    case "katerina_house":
      drawKaterinaHouse(ctx);
      break;
    case "grushenka_house":
      drawGrushenkaHouse(ctx, elapsedMs);
      break;
    case "skotoprigonyevsk":
      drawSkotoprigonyevsk(ctx);
      break;
    case "inheritance":
      drawInheritance(ctx, elapsedMs);
      break;
    case "everything_permitted":
      drawEverythingPermitted(ctx, elapsedMs);
      break;
    case "starets":
      drawStarets(ctx, elapsedMs);
      break;
    case "buffoonery":
      drawBuffoonery(ctx, elapsedMs);
      break;
    case "takamagahara":
      drawTakamagahara(ctx, elapsedMs);
      break;
    case "onogoro":
      drawOnogoro(ctx);
      break;
    case "amenonuboko":
      drawAmenonuboko(ctx, elapsedMs);
      break;
    case "amenomihashira":
      drawAmenomihashira(ctx);
      break;
    case "yahirodono":
      drawYahirodono(ctx);
      break;
    case "oyashima":
      drawOyashima(ctx);
      break;
    case "koworokoworo":
      drawKoworokoworo(ctx, elapsedMs);
      break;
    case "kojiki_island":
      drawKojikiIsland(ctx, spec.variant);
      break;
  }
}
