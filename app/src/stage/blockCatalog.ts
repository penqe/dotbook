import type { BlockId } from "@dotbook/core";

const RGB8 = [0, 36, 73, 109, 146, 182, 219, 255] as const;

/** Strictly quantizes any RGB channel 0..7 into the 512-color (9-bit) RGB cube. */
export function c512(r: number, g: number, b: number): string {
  const cr = RGB8[Math.max(0, Math.min(7, Math.round(r)))];
  const cg = RGB8[Math.max(0, Math.min(7, Math.round(g)))];
  const cb = RGB8[Math.max(0, Math.min(7, Math.round(b)))];
  return `rgb(${cr},${cg},${cb})`;
}

/** Curated 512-color palette tokens shared across all dotbook series. */
export const PAL512 = {
  ink: c512(1, 1, 1),
  white: c512(7, 7, 7),
  cream: c512(7, 7, 6),
  creamShade: c512(6, 6, 5),
  gold: c512(7, 6, 2),
  goldLight: c512(7, 7, 4),
  goldDark: c512(5, 4, 1),
  vermilion: c512(6, 2, 2),
  vermilionLight: c512(7, 4, 3),
  vermilionDark: c512(4, 1, 1),
  blueCloth: c512(2, 4, 6),

  seaDeep: c512(1, 3, 5),
  seaMid: c512(2, 4, 6),
  seaLight: c512(3, 5, 7),
  seaFoam: c512(5, 7, 7),
  seaShadow: c512(0, 2, 4),

  duskSea: c512(2, 2, 4),
  duskMid: c512(4, 3, 5),
  duskGlow: c512(5, 3, 4),
  duskWave: c512(6, 4, 4),
  duskAmber: c512(7, 5, 3),
  duskShadow: c512(1, 1, 3),

  dawnSea: c512(2, 4, 5),
  dawnMid: c512(4, 5, 6),
  dawnBlush: c512(6, 5, 5),
  dawnGold: c512(7, 6, 4),
  dawnShadow: c512(1, 3, 4),

  nightSky: c512(1, 1, 2),
  nightMid: c512(2, 2, 4),
  moonHalo: c512(3, 3, 5),
  nightStar: c512(6, 6, 7),

  interiorBg: c512(2, 1, 1),
  interiorMid: c512(3, 2, 1),
  interiorWarm: c512(5, 3, 2),

  sandTop: c512(7, 6, 4),
  sandLeft: c512(6, 5, 3),
  sandRight: c512(5, 4, 2),

  grassTop: c512(3, 5, 2),
  grassLight: c512(4, 6, 3),
  grassLeft: c512(2, 4, 2),
  grassRight: c512(1, 3, 1),
  forestTop: c512(2, 4, 2),
  forestLeft: c512(1, 3, 1),
  forestRight: c512(1, 2, 1),

  woodTop: c512(6, 4, 2),
  woodTop2: c512(6, 5, 3),
  woodPost: c512(7, 5, 3),
  woodLeft: c512(4, 2, 1),
  woodRight: c512(3, 2, 1),
  woodDarkTop: c512(4, 2, 1),
  woodDarkLeft: c512(3, 1, 1),
  woodDarkRight: c512(2, 1, 0),

  cloudTop: c512(7, 7, 7),
  cloudLeft: c512(6, 6, 7),
  cloudRight: c512(5, 5, 6),
  cloudLine: c512(3, 4, 6),

  rockTop: c512(5, 4, 4),
  rockLeft: c512(4, 3, 3),
  rockRight: c512(3, 2, 2),

  snowTop: c512(7, 7, 7),
  snowLeft: c512(6, 7, 7),
  snowRight: c512(5, 6, 7),

  iceTop: c512(5, 7, 7),
  iceLeft: c512(4, 6, 7),
  iceRight: c512(3, 5, 6),

  cobbleTop: c512(5, 5, 5),
  cobbleLeft: c512(4, 4, 4),
  cobbleRight: c512(3, 3, 4),

  brickTop: c512(5, 3, 2),
  brickLeft: c512(5, 2, 2),
  brickRight: c512(4, 2, 1),

  slateTop: c512(3, 4, 5),
  slateLeft: c512(2, 3, 4),
  slateRight: c512(1, 2, 3),

  carpetTop: c512(6, 1, 2),
  carpetLeft: c512(5, 1, 1),
  carpetRight: c512(4, 1, 1),

  lava: c512(7, 3, 1),
  lavaBright: c512(7, 6, 2),
  pink: c512(7, 5, 6),
  windowGlow: c512(7, 6, 3),
} as const;

export type BlockFootprint = "full" | "post" | "rail" | "slab" | "spire";

export type BlockDetail =
  | "none"
  | "water_ripple"
  | "flowers"
  | "wood_grain"
  | "cobble_seams"
  | "window_pane"
  | "books"
  | "flame"
  | "candle_flame"
  | "onion_dome"
  | "thatch_ridge"
  | "timber_wall"
  | "snow_cap"
  | "icon_gold";

export interface BlockSpec {
  id: BlockId;
  label: string;
  category: "nature" | "architecture" | "interior";
  top: string;
  topAlt?: string;
  left: string;
  right: string;
  line: string;
  heightPx: number;
  footprint: BlockFootprint;
  detail?: BlockDetail;
}

/**
 * Standardized 512-color voxel block catalog.
 * Designed as reusable Lego/Nanoblock-like diorama bricks across all series.
 */
export const BLOCK_CATALOG: Record<BlockId, BlockSpec> = {
  // Nature & terrain
  water: {
    id: "water",
    label: "海ブロック",
    category: "nature",
    top: PAL512.seaMid,
    topAlt: PAL512.seaLight,
    left: PAL512.seaDeep,
    right: PAL512.seaShadow,
    line: PAL512.seaShadow,
    heightPx: 3,
    footprint: "slab",
    detail: "water_ripple",
  },
  water_shallow: {
    id: "water_shallow",
    label: "浅瀬ブロック",
    category: "nature",
    top: PAL512.seaLight,
    topAlt: PAL512.seaFoam,
    left: PAL512.seaMid,
    right: PAL512.seaDeep,
    line: PAL512.seaDeep,
    heightPx: 3,
    footprint: "slab",
    detail: "water_ripple",
  },
  sand: {
    id: "sand",
    label: "砂浜ブロック",
    category: "nature",
    top: PAL512.sandTop,
    left: PAL512.sandLeft,
    right: PAL512.sandRight,
    line: PAL512.ink,
    heightPx: 5,
    footprint: "full",
  },
  grass: {
    id: "grass",
    label: "草原ブロック",
    category: "nature",
    top: PAL512.grassTop,
    topAlt: PAL512.grassLight,
    left: PAL512.grassLeft,
    right: PAL512.grassRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
  },
  grass_flower: {
    id: "grass_flower",
    label: "花草ブロック",
    category: "nature",
    top: PAL512.grassLight,
    left: PAL512.grassLeft,
    right: PAL512.grassRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
    detail: "flowers",
  },
  forest: {
    id: "forest",
    label: "森ブロック",
    category: "nature",
    top: PAL512.forestTop,
    left: PAL512.forestLeft,
    right: PAL512.forestRight,
    line: PAL512.ink,
    heightPx: 7,
    footprint: "full",
  },
  rock: {
    id: "rock",
    label: "岩山ブロック",
    category: "nature",
    top: PAL512.rockTop,
    left: PAL512.rockLeft,
    right: PAL512.rockRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
    detail: "snow_cap",
  },
  snow: {
    id: "snow",
    label: "雪ブロック",
    category: "nature",
    top: PAL512.snowTop,
    left: PAL512.snowLeft,
    right: PAL512.snowRight,
    line: PAL512.cloudLine,
    heightPx: 5,
    footprint: "full",
  },
  ice: {
    id: "ice",
    label: "氷ブロック",
    category: "nature",
    top: PAL512.iceTop,
    left: PAL512.iceLeft,
    right: PAL512.iceRight,
    line: PAL512.seaMid,
    heightPx: 4,
    footprint: "slab",
  },
  cloud: {
    id: "cloud",
    label: "雲ブロック",
    category: "nature",
    top: PAL512.cloudTop,
    left: PAL512.cloudLeft,
    right: PAL512.cloudRight,
    line: PAL512.cloudLine,
    heightPx: 4,
    footprint: "slab",
  },
  lava: {
    id: "lava",
    label: "火山口ブロック",
    category: "nature",
    top: PAL512.lava,
    topAlt: PAL512.lavaBright,
    left: PAL512.rockLeft,
    right: PAL512.rockRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
    detail: "flame",
  },

  // Architecture, street & interior
  wood_plank: {
    id: "wood_plank",
    label: "木板ブロック",
    category: "architecture",
    top: PAL512.woodTop,
    topAlt: PAL512.woodTop2,
    left: PAL512.woodLeft,
    right: PAL512.woodRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
    detail: "wood_grain",
  },
  wood_dark: {
    id: "wood_dark",
    label: "濃木ブロック",
    category: "architecture",
    top: PAL512.woodDarkTop,
    left: PAL512.woodDarkLeft,
    right: PAL512.woodDarkRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
  },
  wood_post: {
    id: "wood_post",
    label: "木柱ブロック",
    category: "architecture",
    top: PAL512.woodPost,
    left: PAL512.woodLeft,
    right: PAL512.woodRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "post",
  },
  wood_wall: {
    id: "wood_wall",
    label: "素木板壁ブロック",
    category: "architecture",
    top: PAL512.sandTop,
    left: PAL512.woodTop2,
    right: PAL512.woodTop,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
    detail: "timber_wall",
  },
  bridge_rail: {
    id: "bridge_rail",
    label: "欄干ポスト",
    category: "architecture",
    top: PAL512.woodPost,
    left: PAL512.woodLeft,
    right: PAL512.woodRight,
    line: PAL512.ink,
    heightPx: 5,
    footprint: "rail",
  },
  cobble: {
    id: "cobble",
    label: "石畳ブロック",
    category: "architecture",
    top: PAL512.cobbleTop,
    left: PAL512.cobbleLeft,
    right: PAL512.cobbleRight,
    line: PAL512.ink,
    heightPx: 5,
    footprint: "full",
    detail: "cobble_seams",
  },
  carpet_red: {
    id: "carpet_red",
    label: "赤絨毯ブロック",
    category: "interior",
    top: PAL512.carpetTop,
    left: PAL512.carpetLeft,
    right: PAL512.carpetRight,
    line: PAL512.ink,
    heightPx: 4,
    footprint: "slab",
  },
  plaster_wall: {
    id: "plaster_wall",
    label: "漆喰壁ブロック",
    category: "architecture",
    top: PAL512.cream,
    left: PAL512.creamShade,
    right: PAL512.cloudRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
  },
  brick_wall: {
    id: "brick_wall",
    label: "煉瓦壁ブロック",
    category: "architecture",
    top: PAL512.brickTop,
    left: PAL512.brickLeft,
    right: PAL512.brickRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
  },
  window_lit: {
    id: "window_lit",
    label: "明かり窓ブロック",
    category: "architecture",
    top: PAL512.cream,
    left: PAL512.creamShade,
    right: PAL512.cloudRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
    detail: "window_pane",
  },
  roof_vermilion: {
    id: "roof_vermilion",
    label: "朱屋根ブロック",
    category: "architecture",
    top: PAL512.vermilionLight,
    left: PAL512.vermilion,
    right: PAL512.vermilionDark,
    line: PAL512.ink,
    heightPx: 4,
    footprint: "slab",
  },
  roof_thatch: {
    id: "roof_thatch",
    label: "茅葺き屋根（千木・鰹木）",
    category: "architecture",
    top: PAL512.sandLeft,
    topAlt: PAL512.woodTop2,
    left: PAL512.woodLeft,
    right: PAL512.woodRight,
    line: PAL512.ink,
    heightPx: 5,
    footprint: "full",
    detail: "thatch_ridge",
  },
  roof_slate: {
    id: "roof_slate",
    label: "スレート屋根",
    category: "architecture",
    top: PAL512.slateTop,
    left: PAL512.slateLeft,
    right: PAL512.slateRight,
    line: PAL512.ink,
    heightPx: 5,
    footprint: "full",
  },
  roof_onion: {
    id: "roof_onion",
    label: "黄金玉ネギ屋根",
    category: "architecture",
    top: PAL512.goldLight,
    left: PAL512.gold,
    right: PAL512.goldDark,
    line: PAL512.ink,
    heightPx: 7,
    footprint: "spire",
    detail: "onion_dome",
  },
  gold_ornament: {
    id: "gold_ornament",
    label: "金飾りブロック",
    category: "architecture",
    top: PAL512.goldLight,
    left: PAL512.gold,
    right: PAL512.goldDark,
    line: PAL512.ink,
    heightPx: 4,
    footprint: "post",
  },
  pillar_sacred: {
    id: "pillar_sacred",
    label: "御柱ブロック",
    category: "architecture",
    top: PAL512.woodPost,
    left: PAL512.woodTop,
    right: PAL512.woodLeft,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "post",
  },
  hearth: {
    id: "hearth",
    label: "暖炉ブロック",
    category: "interior",
    top: PAL512.brickTop,
    left: PAL512.brickLeft,
    right: PAL512.rockRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
    detail: "flame",
  },
  bookshelf: {
    id: "bookshelf",
    label: "本棚ブロック",
    category: "interior",
    top: PAL512.woodDarkTop,
    left: PAL512.woodDarkLeft,
    right: PAL512.woodDarkRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "full",
    detail: "books",
  },
  table_wood: {
    id: "table_wood",
    label: "木机ブロック",
    category: "interior",
    top: PAL512.woodTop2,
    left: PAL512.woodLeft,
    right: PAL512.woodRight,
    line: PAL512.ink,
    heightPx: 4,
    footprint: "slab",
    detail: "wood_grain",
  },
  icon_stand: {
    id: "icon_stand",
    label: "イコン台ブロック",
    category: "interior",
    top: PAL512.goldLight,
    left: PAL512.woodDarkLeft,
    right: PAL512.woodDarkRight,
    line: PAL512.ink,
    heightPx: 6,
    footprint: "post",
    detail: "icon_gold",
  },
  candle: {
    id: "candle",
    label: "ロウソクブロック",
    category: "interior",
    top: PAL512.cream,
    left: PAL512.creamShade,
    right: PAL512.goldDark,
    line: PAL512.ink,
    heightPx: 5,
    footprint: "rail",
    detail: "candle_flame",
  },
};
