import type { BlockPlacement, BlockStage } from "@dotbook/core";
import { fillBlockBox, stackBlocks } from "./blockBuilders";

/**
 * Helper to build a cutaway L-shaped interior room (back-left x=0 and back-right y=0 walls)
 * so the 2:1 isometric camera looks clearly into the room.
 */
function buildRoomWalls(
  sizeX: number,
  sizeY: number,
  wallBlock: BlockPlacement["block"],
  height: number,
  windows: Array<[number, number]> = [],
): BlockPlacement[] {
  const blocks: BlockPlacement[] = [];
  const winSet = new Set(windows.map(([x, y]) => `${x},${y}`));

  // Back-left wall (x = 0, y = 0..sizeY)
  for (let y = 0; y <= sizeY; y++) {
    for (let z = 1; z <= height; z++) {
      const isWin = z === 2 && winSet.has(`0,${y}`);
      blocks.push({
        x: 0,
        y,
        z,
        block: isWin ? "window_lit" : wallBlock,
        phase: "structure",
      });
    }
  }

  // Back-right wall (x = 1..sizeX, y = 0)
  for (let x = 1; x <= sizeX; x++) {
    for (let z = 1; z <= height; z++) {
      const isWin = z === 2 && winSet.has(`${x},0`);
      blocks.push({
        x,
        y: 0,
        z,
        block: isWin ? "window_lit" : wallBlock,
        phase: "structure",
      });
    }
  }

  return blocks;
}

/**
 * The Brothers Karamazov Chapter 1 ("フョードルと三人の息子 — 修道院での家族会議へ")
 * 6 handcrafted 3D voxel BlockStages using the series-agnostic 512-color block engine.
 */
export const KARAMAZOV_STAGES: Record<string, BlockStage> = {
  // ---------------------------------------------------------------------------
  // Scene 1: 騒がしき地主フョードルと、三人の息子（カラマーゾフ家の屋敷・客間）
  // ---------------------------------------------------------------------------
  "karamazov-01": {
    id: "karamazov-01",
    backdrop: "interior_warm",
    originX: 112,
    originY: 48,
    buildupMs: 920,
    durationMs: 9600,
    blocks: [
      // Wooden parquet floor + crimson center rug
      ...fillBlockBox(0, 0, 6, 6, 0, "wood_plank", (x, y) => (x + y) % 2, {
        phase: "ground",
      }),
      ...fillBlockBox(2, 2, 4, 4, 0, "carpet_red", undefined, {
        phase: "ground",
      }),
      // Cutaway plaster walls with snowy night windows
      ...buildRoomWalls(6, 6, "plaster_wall", 3, [
        [0, 5],
        [5, 0],
      ]),
      // Roaring brick hearth on back-left wall
      { x: 0, y: 2, z: 1, block: "hearth", phase: "structure" },
      { x: 0, y: 2, z: 2, block: "brick_wall", phase: "structure" },
      { x: 0, y: 2, z: 3, block: "brick_wall", phase: "structure" },
      // Bookshelves on back-right wall
      { x: 2, y: 1, z: 1, block: "bookshelf", phase: "structure" },
      { x: 3, y: 1, z: 1, block: "bookshelf", phase: "structure" },
      // Wine table + glowing candle
      { x: 4, y: 2, z: 1, block: "table_wood", phase: "structure" },
      { x: 4, y: 2, z: 2, block: "candle", phase: "structure" },
    ],
    actors: [
      {
        sprite: "fyodor",
        x: 2.8,
        y: 3.1,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 2.4, y: 2.8, facing: "se", pose: "idle" },
          { atMs: 1400, x: 3.4, y: 3.2, facing: "se", pose: "walk" },
          { atMs: 2400, x: 3.4, y: 3.2, facing: "se", pose: "happy", emote: "!" },
          { atMs: 4200, x: 2.6, y: 3.6, facing: "sw", pose: "walk" },
          { atMs: 5600, x: 2.6, y: 3.6, facing: "se", pose: "raise", emote: "spark" },
          { atMs: 7400, x: 2.4, y: 2.8, facing: "se", pose: "walk" },
          { atMs: 9600, x: 2.4, y: 2.8, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "dmitri",
        x: 5.0,
        y: 4.0,
        z: 1,
        facing: "nw",
        timeline: [
          { atMs: 0, x: 5.0, y: 4.0, facing: "nw", pose: "idle" },
          { atMs: 2600, x: 5.0, y: 4.0, facing: "nw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 5200, x: 4.6, y: 4.2, facing: "nw", pose: "walk" },
          { atMs: 7200, x: 4.6, y: 4.2, facing: "nw", pose: "idle", emote: "sweat" },
          { atMs: 9600, x: 5.0, y: 4.0, facing: "nw", pose: "idle" },
        ],
      },
      {
        sprite: "ivan",
        x: 2.2,
        y: 1.8,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 2.2, y: 1.8, facing: "se", pose: "idle" },
          { atMs: 3600, x: 2.2, y: 1.8, facing: "se", pose: "idle", emote: "..." },
          { atMs: 9600, x: 2.2, y: 1.8, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "alyosha",
        x: 2.0,
        y: 5.0,
        z: 1,
        facing: "ne",
        timeline: [
          { atMs: 0, x: 2.0, y: 5.0, facing: "ne", pose: "idle" },
          { atMs: 4200, x: 2.3, y: 4.8, facing: "ne", pose: "bow", emote: "heart" },
          { atMs: 7800, x: 2.0, y: 5.0, facing: "se", pose: "idle" },
          { atMs: 9600, x: 2.0, y: 5.0, facing: "ne", pose: "idle" },
        ],
      },
    ],
    effects: [],
    cues: [],
  },

  // ---------------------------------------------------------------------------
  // Scene 2: 雪の石畳と、長男ミーチャの焦り（スコトプリゴニエフスクの雪通り）
  // ---------------------------------------------------------------------------
  "karamazov-02": {
    id: "karamazov-02",
    backdrop: "snow_night",
    originX: 112,
    originY: 48,
    buildupMs: 920,
    durationMs: 9600,
    blocks: [
      // Snowy ground & frozen side creek
      ...fillBlockBox(0, 0, 6, 6, 0, "snow", undefined, { phase: "ground" }),
      ...fillBlockBox(0, 5, 6, 6, 0, "ice", undefined, { phase: "ground" }),
      // Central cobblestone street
      ...fillBlockBox(0, 2, 6, 4, 0, "cobble", (x, y) => (x + y) % 2, {
        phase: "ground",
      }),
      // Wooden bridge railings along the frozen creek edge
      { x: 1, y: 5, z: 1, block: "bridge_rail", phase: "structure" },
      { x: 3, y: 5, z: 1, block: "bridge_rail", phase: "structure" },
      { x: 5, y: 5, z: 1, block: "bridge_rail", phase: "structure" },
      // Warm Russian townhouse facade along back-right edge (y=0..1)
      ...stackBlocks(1, 0, 1, 2, "brick_wall", { phase: "structure" }),
      { x: 1, y: 0, z: 3, block: "roof_slate", phase: "structure" },
      { x: 2, y: 0, z: 1, block: "plaster_wall", phase: "structure" },
      { x: 2, y: 0, z: 2, block: "window_lit", phase: "structure" },
      { x: 2, y: 0, z: 3, block: "roof_slate", phase: "structure" },
      ...stackBlocks(3, 0, 1, 2, "plaster_wall", { phase: "structure" }),
      { x: 3, y: 0, z: 3, block: "roof_slate", phase: "structure" },
      { x: 4, y: 0, z: 1, block: "plaster_wall", phase: "structure" },
      { x: 4, y: 0, z: 2, block: "window_lit", phase: "structure" },
      { x: 4, y: 0, z: 3, block: "roof_slate", phase: "structure" },
      ...stackBlocks(5, 0, 1, 2, "brick_wall", { phase: "structure" }),
      { x: 5, y: 0, z: 3, block: "roof_slate", phase: "structure" },
      // Street lamp post + pine tree on the snowy back-left corner
      { x: 0, y: 0, z: 1, block: "forest", phase: "structure" },
      { x: 0, y: 1, z: 1, block: "wood_post", phase: "structure" },
      { x: 0, y: 1, z: 2, block: "candle", phase: "structure" },
    ],
    actors: [
      {
        sprite: "grushenka",
        entityId: "person:grushenka",
        x: 1.0,
        y: 3.6,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 1.0, y: 3.6, facing: "se", pose: "happy", emote: "heart" },
          { atMs: 2800, x: 1.1, y: 3.6, facing: "se", pose: "idle" },
          { atMs: 5200, x: 1.0, y: 3.6, facing: "se", pose: "happy", emote: "heart" },
          { atMs: 8200, x: 1.0, y: 3.6, facing: "se", pose: "idle" },
          { atMs: 9600, x: 1.0, y: 3.6, facing: "se", pose: "happy", emote: "heart" },
        ],
      },
      {
        sprite: "dmitri",
        entityId: "person:dmitri",
        x: 3.4,
        y: 3.9,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 3.2, y: 3.8, facing: "sw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 1800, x: 3.8, y: 4.0, facing: "se", pose: "walk" },
          { atMs: 3200, x: 3.8, y: 4.0, facing: "se", pose: "raise", emote: "sweat" },
          { atMs: 5000, x: 3.0, y: 3.8, facing: "sw", pose: "walk" },
          { atMs: 6400, x: 3.0, y: 3.8, facing: "sw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 8200, x: 3.5, y: 3.9, facing: "se", pose: "walk" },
          { atMs: 9600, x: 3.2, y: 3.8, facing: "sw", pose: "shock", hopPx: 1, emote: "sweat" },
        ],
      },
      {
        sprite: "katerina",
        entityId: "person:katerina",
        x: 5.0,
        y: 2.0,
        z: 1,
        facing: "sw",
        timeline: [
          { atMs: 0, x: 5.0, y: 2.0, facing: "sw", pose: "idle", emote: "..." },
          { atMs: 2800, x: 4.9, y: 2.1, facing: "sw", pose: "walk" },
          { atMs: 4000, x: 4.9, y: 2.1, facing: "sw", pose: "shock", hopPx: 1, emote: "!" },
          { atMs: 7000, x: 5.0, y: 2.0, facing: "sw", pose: "idle", emote: "..." },
          { atMs: 9600, x: 5.0, y: 2.0, facing: "sw", pose: "idle", emote: "..." },
        ],
      },
    ],
    effects: [{ type: "snowfall", density: 24 }],
    cues: [],
  },

  // ---------------------------------------------------------------------------
  // Scene 3: 居酒屋『メトロポリ』、次男イワンの問い（燭台のテーブル対話）
  // ---------------------------------------------------------------------------
  "karamazov-03": {
    id: "karamazov-03",
    backdrop: "interior_warm",
    originX: 112,
    originY: 48,
    buildupMs: 920,
    durationMs: 9600,
    blocks: [
      // Dark timber tavern floor + red carpet booth
      ...fillBlockBox(0, 0, 6, 6, 0, "wood_dark", undefined, {
        phase: "ground",
      }),
      ...fillBlockBox(2, 2, 4, 4, 0, "carpet_red", undefined, {
        phase: "ground",
      }),
      // Timber & brick tavern walls with glowing leaded windows
      ...buildRoomWalls(6, 6, "wood_wall", 3, [
        [0, 3],
        [4, 0],
      ]),
      // Warm tavern hearth & shelves
      { x: 0, y: 1, z: 1, block: "hearth", phase: "structure" },
      { x: 2, y: 1, z: 1, block: "bookshelf", phase: "structure" },
      // Booth table in center with glowing candle
      { x: 3, y: 2, z: 1, block: "table_wood", phase: "structure" },
      { x: 3, y: 3, z: 1, block: "table_wood", phase: "structure" },
      { x: 3, y: 2, z: 2, block: "candle", phase: "structure" },
    ],
    actors: [
      {
        sprite: "ivan",
        x: 2.0,
        y: 2.7,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 2.0, y: 2.7, facing: "se", pose: "idle" },
          { atMs: 2000, x: 2.0, y: 2.7, facing: "se", pose: "idle", emote: "..." },
          { atMs: 4200, x: 2.1, y: 2.7, facing: "se", pose: "raise", emote: "?" },
          { atMs: 7000, x: 2.0, y: 2.7, facing: "se", pose: "idle", emote: "..." },
          { atMs: 9600, x: 2.0, y: 2.7, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "alyosha",
        x: 4.2,
        y: 2.8,
        z: 1,
        facing: "nw",
        timeline: [
          { atMs: 0, x: 4.2, y: 2.8, facing: "nw", pose: "idle" },
          { atMs: 4500, x: 4.1, y: 2.8, facing: "nw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 6600, x: 4.2, y: 2.8, facing: "nw", pose: "bow", emote: "..." },
          { atMs: 9600, x: 4.2, y: 2.8, facing: "nw", pose: "idle" },
        ],
      },
    ],
    effects: [],
    cues: [],
  },

  // ---------------------------------------------------------------------------
  // Scene 4: 雪の森の修道院と、長老ゾシマの教え（金色玉ねぎドームの修道院）
  // ---------------------------------------------------------------------------
  "karamazov-04": {
    id: "karamazov-04",
    backdrop: "snow_night",
    originX: 112,
    originY: 50,
    buildupMs: 960,
    durationMs: 9600,
    blocks: [
      // Snowy monastery courtyard + cobble approach path
      ...fillBlockBox(0, 0, 6, 6, 0, "snow", undefined, { phase: "ground" }),
      ...fillBlockBox(3, 3, 4, 6, 0, "cobble", undefined, { phase: "ground" }),
      // Snow-dusted pine grove flanking the sanctuary
      { x: 0, y: 4, z: 1, block: "forest", phase: "structure" },
      { x: 0, y: 5, z: 1, block: "forest", phase: "structure" },
      { x: 6, y: 2, z: 1, block: "forest", phase: "structure" },
      { x: 6, y: 4, z: 1, block: "forest", phase: "structure" },
      // White-walled Russian Orthodox monastery chapel (x=1..4, y=0..2)
      ...fillBlockBox(1, 0, 4, 2, 1, "plaster_wall", undefined, {
        phase: "structure",
      }),
      ...fillBlockBox(1, 0, 4, 2, 2, "plaster_wall", undefined, {
        phase: "structure",
      }),
      // Warm arched church windows
      { x: 2, y: 2, z: 2, block: "window_lit", phase: "structure" },
      { x: 3, y: 2, z: 2, block: "window_lit", phase: "structure" },
      // Golden onion domes & ornaments crowning the monastery
      { x: 1, y: 1, z: 3, block: "roof_onion", phase: "structure" },
      { x: 2, y: 1, z: 3, block: "plaster_wall", phase: "structure" },
      { x: 3, y: 1, z: 3, block: "plaster_wall", phase: "structure" },
      { x: 2, y: 1, z: 4, block: "roof_onion", phase: "structure" },
      { x: 3, y: 1, z: 4, block: "roof_onion", phase: "structure" },
      { x: 2, y: 1, z: 5, block: "gold_ornament", phase: "structure" },
      { x: 4, y: 1, z: 3, block: "roof_onion", phase: "structure" },
      // Lantern beside the sanctuary path
      { x: 2, y: 4, z: 1, block: "wood_post", phase: "structure" },
      { x: 2, y: 4, z: 2, block: "candle", phase: "structure" },
    ],
    actors: [
      {
        sprite: "zosima",
        x: 3.1,
        y: 3.2,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 3.1, y: 3.2, facing: "se", pose: "idle" },
          { atMs: 3200, x: 3.1, y: 3.2, facing: "se", pose: "raise", emote: "spark" },
          { atMs: 6200, x: 3.1, y: 3.2, facing: "se", pose: "idle" },
          { atMs: 9600, x: 3.1, y: 3.2, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "alyosha",
        x: 3.8,
        y: 5.2,
        z: 1,
        facing: "nw",
        timeline: [
          { atMs: 0, x: 3.8, y: 5.6, facing: "nw", pose: "walk" },
          { atMs: 2200, x: 3.5, y: 4.3, facing: "nw", pose: "walk" },
          { atMs: 3400, x: 3.5, y: 4.3, facing: "nw", pose: "bow", emote: "heart" },
          { atMs: 6400, x: 3.5, y: 4.3, facing: "se", pose: "idle", emote: "..." },
          { atMs: 9600, x: 3.5, y: 4.3, facing: "nw", pose: "idle" },
        ],
      },
    ],
    effects: [{ type: "snowfall", density: 20 }],
    cues: [
      {
        type: "sparkle_burst",
        startMs: 3200,
        endMs: 5200,
        x: 3.1,
        y: 3.2,
        z: 2,
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 5: 僧房の家族会議、道化の爆弾（長老の僧房・全員集合スキャンダル）
  // ---------------------------------------------------------------------------
  "karamazov-05": {
    id: "karamazov-05",
    backdrop: "interior_warm",
    originX: 112,
    originY: 48,
    buildupMs: 920,
    durationMs: 9800,
    blocks: [
      // Simple wooden cell floor
      ...fillBlockBox(0, 0, 6, 6, 0, "wood_plank", (x, y) => (x + y) % 2, {
        phase: "ground",
      }),
      // Whitewashed monastery cell walls
      ...buildRoomWalls(6, 6, "plaster_wall", 3, [
        [0, 4],
        [4, 0],
      ]),
      // Sacred icon stand corner + prayer candles + bookshelf
      { x: 1, y: 1, z: 1, block: "icon_stand", phase: "structure" },
      { x: 1, y: 2, z: 1, block: "candle", phase: "structure" },
      { x: 2, y: 1, z: 1, block: "candle", phase: "structure" },
      { x: 5, y: 1, z: 1, block: "bookshelf", phase: "structure" },
      { x: 3, y: 1, z: 1, block: "table_wood", phase: "structure" },
    ],
    actors: [
      {
        sprite: "zosima",
        x: 2.0,
        y: 2.1,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 2.0, y: 2.1, facing: "se", pose: "idle" },
          { atMs: 4200, x: 2.0, y: 2.1, facing: "se", pose: "idle", emote: "..." },
          { atMs: 9800, x: 2.0, y: 2.1, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "fyodor",
        x: 3.1,
        y: 3.4,
        z: 1,
        facing: "nw",
        timeline: [
          { atMs: 0, x: 3.0, y: 3.2, facing: "nw", pose: "bow" },
          { atMs: 1800, x: 3.4, y: 3.6, facing: "se", pose: "happy", emote: "!" },
          { atMs: 3800, x: 3.2, y: 3.4, facing: "se", pose: "raise", emote: "spark" },
          { atMs: 5600, x: 2.9, y: 3.5, facing: "se", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 9800, x: 3.0, y: 3.2, facing: "nw", pose: "idle" },
        ],
      },
      {
        sprite: "dmitri",
        x: 5.2,
        y: 4.8,
        z: 1,
        facing: "nw",
        timeline: [
          { atMs: 0, x: 5.8, y: 5.2, facing: "nw", pose: "idle" },
          { atMs: 3200, x: 5.6, y: 5.0, facing: "nw", pose: "walk" },
          { atMs: 5000, x: 4.2, y: 4.0, facing: "nw", pose: "walk" },
          { atMs: 5600, x: 4.2, y: 4.0, facing: "nw", pose: "shock", hopPx: 3, emote: "!" },
          { atMs: 7800, x: 4.4, y: 4.1, facing: "nw", pose: "raise", emote: "!" },
          { atMs: 9800, x: 4.4, y: 4.1, facing: "nw", pose: "idle" },
        ],
      },
      {
        sprite: "ivan",
        x: 1.8,
        y: 4.6,
        z: 1,
        facing: "ne",
        timeline: [
          { atMs: 0, x: 1.8, y: 4.6, facing: "ne", pose: "idle" },
          { atMs: 5800, x: 1.8, y: 4.6, facing: "ne", pose: "idle", emote: "..." },
          { atMs: 9800, x: 1.8, y: 4.6, facing: "ne", pose: "idle" },
        ],
      },
      {
        sprite: "alyosha",
        x: 4.4,
        y: 2.1,
        z: 1,
        facing: "sw",
        timeline: [
          { atMs: 0, x: 4.4, y: 2.1, facing: "sw", pose: "idle" },
          { atMs: 5600, x: 4.4, y: 2.1, facing: "sw", pose: "shock", hopPx: 1, emote: "sweat" },
          { atMs: 9800, x: 4.4, y: 2.1, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [],
    cues: [
      {
        type: "screen_shake",
        startMs: 5500,
        endMs: 6000,
        amplitude: 1,
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 6: ゾシマの平伏と、嵐の前夜（聖者がドミートリーの前にひざまずく）
  // ---------------------------------------------------------------------------
  "karamazov-06": {
    id: "karamazov-06",
    backdrop: "interior_warm",
    originX: 112,
    originY: 48,
    buildupMs: 920,
    durationMs: 10200,
    blocks: [
      ...fillBlockBox(0, 0, 6, 6, 0, "wood_plank", (x, y) => (x + y) % 2, {
        phase: "ground",
      }),
      ...buildRoomWalls(6, 6, "plaster_wall", 3, [
        [0, 3],
        [3, 0],
        [5, 0],
      ]),
      // Sacred icon stand & flickering tall candles
      { x: 1, y: 1, z: 1, block: "icon_stand", phase: "structure" },
      { x: 1, y: 2, z: 1, block: "candle", phase: "structure" },
      { x: 2, y: 1, z: 1, block: "candle", phase: "structure" },
      { x: 4, y: 1, z: 1, block: "bookshelf", phase: "structure" },
    ],
    actors: [
      {
        sprite: "zosima",
        x: 2.2,
        y: 2.3,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 2.0, y: 2.1, facing: "se", pose: "idle" },
          { atMs: 1800, x: 2.8, y: 2.9, facing: "se", pose: "walk" },
          { atMs: 3200, x: 3.1, y: 3.1, facing: "se", pose: "bow", emote: "spark" },
          { atMs: 7400, x: 3.1, y: 3.1, facing: "se", pose: "bow", emote: "..." },
          { atMs: 10200, x: 3.1, y: 3.1, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "dmitri",
        x: 4.3,
        y: 3.8,
        z: 1,
        facing: "nw",
        timeline: [
          { atMs: 0, x: 4.2, y: 3.7, facing: "nw", pose: "raise", emote: "!" },
          { atMs: 3200, x: 4.3, y: 3.8, facing: "nw", pose: "shock", hopPx: 3, emote: "!" },
          { atMs: 5400, x: 4.8, y: 4.4, facing: "nw", pose: "shock", hopPx: 2, emote: "sweat" },
          { atMs: 7400, x: 5.8, y: 5.6, facing: "se", pose: "walk" },
          { atMs: 10200, x: 5.8, y: 5.6, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "alyosha",
        x: 4.4,
        y: 2.0,
        z: 1,
        facing: "sw",
        timeline: [
          { atMs: 0, x: 4.4, y: 2.0, facing: "sw", pose: "idle" },
          { atMs: 3400, x: 4.4, y: 2.0, facing: "sw", pose: "shock", hopPx: 1, emote: "!" },
          { atMs: 7400, x: 3.9, y: 2.6, facing: "sw", pose: "walk" },
          { atMs: 8400, x: 3.9, y: 2.6, facing: "sw", pose: "bow", emote: "..." },
          { atMs: 10200, x: 3.9, y: 2.6, facing: "sw", pose: "idle" },
        ],
      },
      {
        sprite: "fyodor",
        entityId: "person:fyodor",
        x: 1.7,
        y: 4.6,
        z: 1,
        facing: "ne",
        timeline: [
          { atMs: 0, x: 1.7, y: 4.6, facing: "ne", pose: "raise", emote: "!" },
          { atMs: 3400, x: 1.7, y: 4.6, facing: "ne", pose: "shock", hopPx: 2, emote: "?" },
          { atMs: 6800, x: 1.7, y: 4.6, facing: "ne", pose: "idle", emote: "..." },
          { atMs: 10200, x: 1.7, y: 4.6, facing: "ne", pose: "idle" },
        ],
      },
    ],
    effects: [],
    cues: [
      {
        type: "sparkle_burst",
        startMs: 3200,
        endMs: 5400,
        x: 3.1,
        y: 3.1,
        z: 2,
      },
    ],
  },
};
