import type { BlockPlacement, BlockStage } from "@dotbook/core";
import { fillBlockBox, stackBlocks } from "./blockBuilders";

type DynamicExtra = Partial<
  Pick<BlockPlacement, "phase" | "appearAtMs" | "appearMotion">
>;

/** Builds a rounded-corner diamond island pad (sand base z=0 + grass plateau z=1). */
function buildIslandPad(
  cx: number,
  cy: number,
  radius: number,
  flowerSeeds: Array<[number, number]> = [],
  extra?: DynamicExtra,
): BlockPlacement[] {
  const blocks: BlockPlacement[] = [];
  const flowerSet = new Set(flowerSeeds.map(([x, y]) => `${x},${y}`));

  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      if (Math.abs(dx) === radius && Math.abs(dy) === radius) continue;
      blocks.push({ x: cx + dx, y: cy + dy, z: 0, block: "sand", ...extra });
    }
  }

  const gr = Math.max(1, radius - 1);
  for (let dx = -gr; dx <= gr; dx++) {
    for (let dy = -gr; dy <= gr; dy++) {
      if (gr >= 2 && Math.abs(dx) === gr && Math.abs(dy) === gr) continue;
      const gx = cx + dx;
      const gy = cy + dy;
      blocks.push({
        x: gx,
        y: gy,
        z: 1,
        block: flowerSet.has(`${gx},${gy}`) ? "grass_flower" : "grass",
        variant: Math.abs(gx + gy) % 2,
        ...extra,
      });
    }
  }
  return blocks;
}

/** Builds an organic custom-silhouette island from an explicit list of (x, y) cells. */
function buildShapedIsland(
  cells: Array<[number, number]>,
  opts?: {
    flowers?: Array<[number, number]>;
    peakAt?: [number, number];
    volcanoAt?: [number, number];
    extra?: DynamicExtra;
  },
): BlockPlacement[] {
  const blocks: BlockPlacement[] = [];
  const extra = opts?.extra;
  const flowerSet = new Set((opts?.flowers ?? []).map(([x, y]) => `${x},${y}`));

  for (const [x, y] of cells) {
    blocks.push({ x, y, z: 0, block: "sand", ...extra });
    blocks.push({
      x,
      y,
      z: 1,
      block: flowerSet.has(`${x},${y}`) ? "grass_flower" : "grass",
      variant: Math.abs(x + y) % 2,
      ...extra,
    });
  }
  if (opts?.peakAt) {
    const [px, py] = opts.peakAt;
    blocks.push({ x: px, y: py, z: 2, block: "rock", variant: 1, ...extra });
  }
  if (opts?.volcanoAt) {
    const [vx, vy] = opts.volcanoAt;
    blocks.push({ x: vx, y: vy, z: 2, block: "rock", variant: 1, ...extra });
    blocks.push({ x: vx, y: vy, z: 3, block: "lava", ...extra });
  }
  return blocks;
}

// Reusable Japan-archipelago-inspired island silhouettes shared across Scenes 5 & 6
// (originX: 106, originY: 26 => +x goes SE, -y goes NE; dx=0,dy=-1 is SW->NE, dx=+1,dy=-1 is W->E)
const ISLAND_TSUSHIMA: Array<[number, number]> = [
  [-4, 6],
  [-4, 5],
];
const ISLAND_IKI: Array<[number, number]> = [[0, 8]];
const ISLAND_KYUSHU: Array<[number, number]> = [
  [3, 10],
  [4, 10],
  [3, 11],
  [4, 11],
  [5, 11],
  [5, 12],
];
const ISLAND_OKI: Array<[number, number]> = [[0, 1]];
const ISLAND_SADO: Array<[number, number]> = [[4, -3]];
const ISLAND_AWAJI: Array<[number, number]> = [[8, 5]];
const ISLAND_SHIKOKU: Array<[number, number]> = [
  [7, 9],
  [8, 9],
  [8, 8],
  [9, 8],
];
const ISLAND_HONSHU: Array<[number, number]> = [
  // Chugoku (west)
  [4, 3],
  [4, 2],
  [5, 2],
  // Kansai + southward-jutting Kii Peninsula (紀伊半島)
  [5, 1],
  [6, 2],
  [7, 2],
  // Hokuriku + northward-jutting Noto Peninsula (能登半島)
  [5, 0],
  [4, 0],
  // Wide Chubu (Mt. Fuji) + Kanto/Boso belly
  [6, 1],
  [6, 0],
  [7, 1],
  [7, 0],
  [8, 0],
  [8, -1],
  // Tohoku climbing NE up to Aomori
  [8, -2],
  [8, -3],
  [7, -3],
  [7, -4],
];

/**
 * Kojiki Chapter 1 ("国生み") scenes expressed purely as standardized 3D voxel
 * `BlockStage` data with story-faithful phased reveals and Illusion City / Xak III timelines.
 */
export const KOJIKI_STAGES: Record<string, BlockStage> = {
  // ---------------------------------------------------------------------------
  // Scene 1: 天の浮橋で、こおろこおろ
  // Fixed-length spear carried from the start -> aim & gently dip (no shake) ->
  // jellyfish-like primordial drift coagulates into solid core -> lift & drip salt!
  // ---------------------------------------------------------------------------
  "kuniumi-01": {
    id: "kuniumi-01",
    backdrop: "ocean_day",
    originX: 124,
    originY: 20,
    buildupMs: 920,
    durationMs: 10200,
    floatingShadowOffsetY: 16,
    blocks: [
      ...fillBlockBox(
        2,
        -13,
        4,
        21,
        1,
        "wood_plank",
        (_x, y) => Math.abs(y) % 2,
        { phase: "ground" },
      ),
      ...[-12, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20].flatMap(
        (y) => [
          { x: 2, y, z: 2, block: "bridge_rail" as const, phase: "structure" as const },
          { x: 4, y, z: 2, block: "bridge_rail" as const, phase: "structure" as const },
        ],
      ),
    ],
    actors: [
      {
        sprite: "izanami",
        x: 3,
        y: 3.2,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 3, y: 0.8, facing: "sw", pose: "walk" },
          { atMs: 1600, x: 3, y: 3.2, facing: "sw", pose: "idle" },
          { atMs: 2000, x: 3, y: 3.2, facing: "sw", pose: "bow", emote: "!" },
          { atMs: 2600, x: 3, y: 3.2, facing: "se", pose: "idle" },
          { atMs: 5200, x: 3, y: 3.2, facing: "se", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 6000, x: 3, y: 3.2, facing: "se", pose: "idle" },
          { atMs: 7400, x: 3, y: 3.2, facing: "se", pose: "happy", emote: "spark" },
          { atMs: 9500, x: 3, y: 3.2, facing: "sw", pose: "idle" },
          { atMs: 10200, x: 3, y: 3.2, facing: "sw", pose: "idle" },
        ],
      },
      {
        sprite: "izanagi",
        x: 3,
        y: 5.4,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 3, y: 3.0, facing: "sw", pose: "walk", carrying: "spear" },
          { atMs: 1600, x: 3, y: 5.4, facing: "ne", pose: "idle", carrying: "spear" },
          { atMs: 2050, x: 3, y: 5.4, facing: "ne", pose: "bow", carrying: "spear" },
          { atMs: 2600, x: 3, y: 5.4, facing: "se", pose: "idle", carrying: "spear" },
          { atMs: 7000, x: 3, y: 5.4, facing: "se", pose: "raise", emote: "spark", carrying: "spear" },
          { atMs: 8200, x: 3, y: 5.4, facing: "se", pose: "happy", carrying: "spear" },
          { atMs: 9500, x: 3, y: 5.4, facing: "ne", pose: "idle", carrying: "spear" },
          { atMs: 10200, x: 3, y: 5.4, facing: "ne", pose: "idle", carrying: "spear" },
        ],
      },
    ],
    effects: [{ type: "floating_cloud", x: 34, y: 18, scale: 1, drift: 4 }],
    cues: [
      {
        type: "primordial_drift",
        centerX: 7.4,
        centerY: 6.1,
        z: 0,
        coagulateStartMs: 3400,
        coagulateEndMs: 6900,
      },
      {
        type: "spear_drama",
        fromX: 3.2,
        fromY: 5.4,
        fromZ: 1,
        targetX: 7.4,
        targetY: 6.1,
        targetZ: 0,
        aimStartMs: 2600,
        stirStartMs: 3400,
        liftStartMs: 7000,
        endMs: 9500,
      },
      { type: "splash", startMs: 3400, endMs: 4050, x: 7.4, y: 6.1, z: 0 },
      { type: "sparkle_burst", startMs: 7300, endMs: 8900, x: 3, y: 4.3, z: 1 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 2: しずくがぽとり、オノゴロ島
  // Story-faithful sequence:
  // 1) Salt drops -> island ground forms radially
  // 2) Izanagi (left) & Izanami (right) descend onto the bare island
  // 3) Erect 天の御柱 at center (appearAtMs: 1100)
  // 4) Build ancient plain-timber & thatched-chigi 八尋殿 (appearAtMs: 2200)
  // 5) Walk around pillar from back -> meet in front WITHOUT swapping left/right sides!
  // ---------------------------------------------------------------------------
  "kuniumi-02": {
    id: "kuniumi-02",
    backdrop: "ocean_day",
    originX: 112,
    originY: 26,
    buildupMs: 2400,
    buildupStyle: "center_out",
    durationMs: 11200,
    blocks: [
      // Phase 1: Bare Onogoro island ground grows from salt drops
      ...buildIslandPad(
        5,
        5,
        4,
        [
          [3, 4],
          [7, 4],
          [3, 7],
          [7, 7],
        ],
        { phase: "ground" },
      ),
      // Story beat 3: Erect tall 天の御柱 AFTER deities land on island
      ...stackBlocks(5, 5, 2, 5, "pillar_sacred", {
        appearAtMs: 1100,
        appearMotion: "drop",
      }),
      {
        x: 5,
        y: 5,
        z: 6,
        block: "gold_ornament",
        appearAtMs: 1320,
        appearMotion: "drop",
      },
      // Story beat 4: Build ancient plain-wood & thatched-roof 八尋殿 (with Chigi & Katsuogi)
      ...fillBlockBox(5, 2, 6, 2, 2, "wood_wall", (x) => (x === 5 ? 1 : 0), {
        appearAtMs: 2200,
        appearMotion: "drop",
      }),
      ...fillBlockBox(5, 2, 6, 2, 3, "roof_thatch", (x) => (x === 5 ? 1 : 0), {
        appearAtMs: 2420,
        appearMotion: "drop",
      }),
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 3.8,
        y: 6.2,
        z: 1,
        facing: "se",
        timeline: [
          // Land on left side of island, watch pillar & Yahirodono rise
          { atMs: 0, x: 3.8, y: 6.2, facing: "ne", pose: "idle" },
          { atMs: 900, x: 3.8, y: 6.2, facing: "ne", pose: "raise", emote: "!" },
          { atMs: 2000, x: 3.8, y: 6.2, facing: "ne", pose: "raise" },
          // Move to back-left of pillar, then walk around left outer edge to front-left (framing pillar cleanly!)
          { atMs: 3200, x: 3.6, y: 4.8, pose: "walk" },
          { atMs: 4400, x: 3.6, y: 4.8, facing: "se", pose: "bow" },
          { atMs: 5000, x: 3.2, y: 6.4, pose: "walk" },
          { atMs: 6500, x: 4.3, y: 7.3, pose: "walk" },
          { atMs: 7600, x: 5.4, y: 7.2, facing: "se", pose: "idle" },
          { atMs: 8400, x: 5.4, y: 7.2, facing: "se", pose: "happy", emote: "spark" },
          { atMs: 10500, x: 5.4, y: 7.2, facing: "se", pose: "idle" },
          { atMs: 11200, x: 5.4, y: 7.2, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 6.2,
        y: 3.8,
        z: 1,
        facing: "sw",
        timeline: [
          // Land on right side of island, watch pillar & Yahirodono rise
          { atMs: 0, x: 6.2, y: 3.8, facing: "sw", pose: "idle" },
          { atMs: 900, x: 6.2, y: 3.8, facing: "sw", pose: "bow" },
          { atMs: 2000, x: 6.2, y: 3.8, facing: "nw", pose: "happy", emote: "spark" },
          // Move to back-right of pillar, then walk around right outer edge to front-right (framing pillar cleanly!)
          { atMs: 3200, x: 4.8, y: 3.6, pose: "walk" },
          { atMs: 4400, x: 4.8, y: 3.6, facing: "sw", pose: "bow" },
          { atMs: 5000, x: 6.4, y: 3.2, pose: "walk" },
          { atMs: 6500, x: 7.3, y: 4.3, pose: "walk" },
          { atMs: 7600, x: 7.2, y: 5.4, facing: "sw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 8400, x: 7.2, y: 5.4, facing: "sw", pose: "happy", emote: "heart" },
          { atMs: 10500, x: 7.2, y: 5.4, facing: "sw", pose: "idle" },
          { atMs: 11200, x: 7.2, y: 5.4, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 24, y: 15, scale: 0.9, drift: 3 },
      { type: "floating_cloud", x: 180, y: 18, scale: 0.85, drift: 3 },
      { type: "salt_drop", targetX: 5, targetY: 5, targetZ: 0 },
    ],
    cues: [
      { type: "dust", startMs: 0, endMs: 500, x: 3.8, y: 6.2, z: 1 },
      { type: "dust", startMs: 0, endMs: 500, x: 6.2, y: 3.8, z: 1 },
      { type: "dust", startMs: 1100, endMs: 1650, x: 5, y: 5, z: 1 },
      { type: "sparkle_burst", startMs: 2450, endMs: 3500, x: 5.5, y: 2, z: 3 },
      { type: "sparkle_burst", startMs: 8200, endMs: 9900, x: 6.3, y: 6.3, z: 1 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 3: ちょっと順番ちがったかも (夕暮れの浜辺と葦船)
  // Izanami carries swaddled Hiruko to pier -> gently places baby into woven reed boat ->
  // boat drifts smoothly toward bottom-right (SE) -> couple stands side-by-side (SW-NE separated!)
  // overcome with deep grief (slumped trembling sobs & falling teardrops) before looking to Takamagahara!
  // ---------------------------------------------------------------------------
  "kuniumi-03": {
    id: "kuniumi-03",
    backdrop: "ocean_dusk",
    originX: 106,
    originY: 26,
    buildupMs: 900,
    durationMs: 11200,
    blocks: [
      ...fillBlockBox(0, 2, 4, 7, 0, "sand", undefined, { phase: "ground" }),
      ...fillBlockBox(0, 2, 3, 6, 1, "grass", (x, y) => (x + y) % 2, {
        phase: "ground",
      }),
      { x: 1, y: 4, z: 1, block: "grass_flower", phase: "ground" },
      // Distant 天の御柱 on the upper shore for continuity with Scene 2 & Onogoro specimen
      ...stackBlocks(1, 3, 2, 3, "pillar_sacred", { phase: "structure" }),
      { x: 1, y: 3, z: 4, block: "gold_ornament", phase: "structure" },
      // Pier jutting SE to meet the waiting reed boat
      { x: 4, y: 5, z: 1, block: "wood_plank", phase: "structure" },
      { x: 5, y: 5, z: 1, block: "wood_plank", variant: 1, phase: "structure" },
      { x: 4, y: 4, z: 2, block: "bridge_rail", phase: "structure" },
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 2.3,
        y: 5.4,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 1.2, y: 4.8, facing: "se", pose: "walk" },
          { atMs: 1800, x: 2.3, y: 5.4, facing: "se", pose: "bow" },
          { atMs: 2600, x: 2.3, y: 5.4, facing: "se", pose: "bow", emote: "..." },
          { atMs: 3800, x: 2.3, y: 5.4, facing: "se", pose: "grief", emote: "tear" },
          { atMs: 7400, x: 2.3, y: 5.4, facing: "se", pose: "bow", emote: "..." },
          { atMs: 8800, x: 2.3, y: 5.4, facing: "ne", pose: "bow", emote: "?" },
          { atMs: 10200, x: 2.3, y: 5.4, facing: "ne", pose: "idle" },
          { atMs: 11200, x: 2.3, y: 5.4, facing: "ne", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 5.0,
        y: 5.0,
        z: 1,
        facing: "se",
        timeline: [
          // Carry swaddled Hiruko out onto the wooden pier
          { atMs: 0, x: 2.9, y: 4.6, facing: "se", pose: "walk", carrying: "baby" },
          { atMs: 1900, x: 5.0, y: 5.0, facing: "se", pose: "bow", carrying: "baby" },
          // Place Hiruko gently into the boat at 2600ms (baby leaves arms & appears inside boat!)
          { atMs: 2600, x: 5.0, y: 5.0, facing: "se", pose: "bow" },
          { atMs: 3300, x: 4.2, y: 4.9, facing: "se", pose: "walk" },
          // Deep, trembling grief watching Hiruko drift away on the dusk sea
          { atMs: 3800, x: 4.2, y: 4.9, facing: "se", pose: "grief", emote: "tear" },
          { atMs: 7400, x: 4.2, y: 4.9, facing: "se", pose: "grief", emote: "..." },
          { atMs: 8800, x: 4.2, y: 4.9, facing: "ne", pose: "bow" },
          { atMs: 10200, x: 4.2, y: 4.9, facing: "ne", pose: "idle" },
          { atMs: 11200, x: 4.2, y: 4.9, facing: "ne", pose: "idle" },
        ],
      },
    ],
    effects: [
      {
        type: "water_reflection",
        sourceX: 174,
        preset: "dusk",
        intensity: 1.05,
      },
      {
        type: "drift_boat",
        startX: 6.8,
        startY: 5.1,
        // Drifts clearly toward bottom-right (SE) of the viewport!
        endX: 15.2,
        endY: 7.4,
        z: 0,
        boardAtMs: 2600,
        launchAtMs: 3400,
        arriveAtMs: 10200,
      },
    ],
    cues: [
      { type: "splash", startMs: 2600, endMs: 3200, x: 6.8, y: 5.1, z: 0 },
      { type: "splash", startMs: 3400, endMs: 4000, x: 7.3, y: 5.3, z: 0 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 4: 高天原の相談と「太占（ふとまに）」
  // Spacious celestial cloud terrace in Takamagahara with iconic vermilion Torii gate
  // (matching ずかん specimen!) and a prominently centered, unobstructed Futomani hearth:
  // Izanagi (left) & Izanami (right) flank the sacred fire -> oracle sparks -> nod & depart!
  // ---------------------------------------------------------------------------
  "kuniumi-04": {
    id: "kuniumi-04",
    backdrop: "sky_cloud",
    originX: 112,
    originY: 32,
    buildupMs: 920,
    durationMs: 10200,
    floatingShadowOffsetY: 14,
    blocks: [
      // Spacious cloud terrace base (z=0)
      ...fillBlockBox(1, 1, 7, 7, 0, "cloud", (x, y) => Math.abs(x + y) % 2, {
        phase: "ground",
      }),
      // Elevated plain-timber celestial dais (z=1)
      ...fillBlockBox(2, 2, 6, 6, 1, "wood_plank", (x, y) => Math.abs(x + y) % 2, {
        phase: "ground",
      }),
      // Entry steps at SE edge (z=1)
      { x: 6, y: 7, z: 1, block: "wood_plank", phase: "ground" },
      { x: 7, y: 6, z: 1, block: "wood_plank", phase: "ground" },

      // Vermilion celestial Torii gate framing the back-center (ずかん Takamagahara parity!)
      ...stackBlocks(2, 4, 2, 4, "pillar_sacred", { phase: "structure" }),
      ...stackBlocks(4, 2, 2, 4, "pillar_sacred", { phase: "structure" }),
      { x: 2, y: 4, z: 5, block: "roof_vermilion", phase: "structure" },
      { x: 3, y: 3, z: 5, block: "roof_vermilion", phase: "structure" },
      { x: 4, y: 2, z: 5, block: "roof_vermilion", phase: "structure" },
      { x: 3, y: 3, z: 6, block: "gold_ornament", phase: "structure" },

      // Unobstructed Futomani divination hearth (太占の聖火壇) dead center in front of the Torii
      { x: 4, y: 4, z: 2, block: "hearth", phase: "structure" },
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 3.6,
        y: 5.8,
        z: 1,
        facing: "ne",
        timeline: [
          { atMs: 0, x: 4.5, y: 6.7, facing: "nw", pose: "walk" },
          { atMs: 1400, x: 3.6, y: 5.8, facing: "ne", pose: "walk" },
          { atMs: 2000, x: 3.6, y: 5.8, facing: "ne", pose: "bow", emote: "..." },
          { atMs: 3200, x: 3.6, y: 5.8, facing: "ne", pose: "bow", emote: "sweat" },
          { atMs: 4200, x: 3.6, y: 5.8, facing: "ne", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 5600, x: 3.6, y: 5.8, facing: "ne", pose: "bow" },
          { atMs: 6800, x: 3.6, y: 5.8, facing: "se", pose: "happy", emote: "spark" },
          { atMs: 8800, x: 4.2, y: 6.4, facing: "se", pose: "walk" },
          { atMs: 10200, x: 4.2, y: 6.4, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 5.8,
        y: 3.6,
        z: 1,
        facing: "sw",
        timeline: [
          { atMs: 0, x: 6.7, y: 4.5, facing: "nw", pose: "walk" },
          { atMs: 1400, x: 5.8, y: 3.6, facing: "sw", pose: "walk" },
          { atMs: 2000, x: 5.8, y: 3.6, facing: "sw", pose: "bow", emote: "sweat" },
          { atMs: 3200, x: 5.8, y: 3.6, facing: "sw", pose: "bow", emote: "..." },
          { atMs: 4300, x: 5.8, y: 3.6, facing: "sw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 5600, x: 5.8, y: 3.6, facing: "sw", pose: "bow" },
          { atMs: 6900, x: 5.8, y: 3.6, facing: "sw", pose: "happy", emote: "heart" },
          { atMs: 8800, x: 6.4, y: 4.2, facing: "se", pose: "walk" },
          { atMs: 10200, x: 6.4, y: 4.2, facing: "se", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 22, y: 18, scale: 0.9, drift: 3 },
      { type: "floating_cloud", x: 186, y: 20, scale: 0.85, drift: 3 },
    ],
    cues: [
      { type: "sparkle_burst", startMs: 3400, endMs: 5800, x: 4, y: 4, z: 3 },
      { type: "sparkle_burst", startMs: 6800, endMs: 8400, x: 4, y: 4, z: 3 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 5: やり直し、淡路島と四国の4つの顔
  // Clear call-and-response acting with tall 天の御柱 proudly visible between the couple,
  // and clean open-water separation from newly rising Awaji & 4-faced Shikoku!
  // ---------------------------------------------------------------------------
  "kuniumi-05": {
    id: "kuniumi-05",
    backdrop: "ocean_day",
    originX: 104,
    originY: 26,
    buildupMs: 920,
    durationMs: 11400,
    blocks: [
      // Starting stage: Onogoro Island + tall central sacred pillar
      ...buildIslandPad(2, 4, 2, [[1, 5]], { phase: "ground" }),
      ...stackBlocks(2, 4, 2, 5, "pillar_sacred", { phase: "structure" }),
      { x: 2, y: 4, z: 6, block: "gold_ornament", phase: "structure" },

      // Newly born #1: Awaji Island (淡路島) rises from sea AFTER call-and-response succeeds!
      ...buildShapedIsland(
        [
          [7, 2],
          [8, 2],
        ],
        {
          flowers: [[7, 2]],
          extra: { appearAtMs: 6200, appearMotion: "rise" },
        },
      ),

      // Newly born #2: Iyo-no-futana / Shikoku (四国・4つの花角) rises with clean sea separation!
      ...buildShapedIsland(
        [
          [8, 7],
          [9, 6],
          [9, 7],
          [10, 7],
        ],
        {
          flowers: [
            [8, 7],
            [9, 6],
            [9, 7],
            [10, 7],
          ],
          extra: { appearAtMs: 7800, appearMotion: "rise" },
        },
      ),
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 1.8,
        y: 5.5,
        z: 1,
        facing: "se",
        timeline: [
          // 1) Determined nod behind pillar -> walk around left outer side to front-left
          { atMs: 0, x: 1.0, y: 3.5, facing: "se", pose: "bow" },
          { atMs: 700, x: 0.9, y: 4.8, pose: "walk" },
          { atMs: 2100, x: 1.4, y: 5.6, pose: "walk" },
          // 2) Arrive & hold a brief quiet beat facing Izanami (framing pillar cleanly)
          { atMs: 3200, x: 1.8, y: 5.5, facing: "se", pose: "idle" },
          // 3) Izanagi steps slightly closer and speaks FIRST ("あなにやし、えをとめを！")
          { atMs: 3800, x: 2.0, y: 5.4, facing: "se", pose: "bow", emote: "!" },
          { atMs: 4400, x: 2.0, y: 5.4, facing: "se", pose: "idle", emote: "heart" },
          // 4) Listen attentively while Izanami replies
          { atMs: 4950, x: 2.0, y: 5.4, facing: "se", pose: "idle" },
          // 5) Celebrate together, then greet Awaji & Shikoku rising from the sea!
          { atMs: 5750, x: 2.0, y: 5.4, facing: "se", pose: "happy", emote: "spark" },
          { atMs: 6350, x: 2.0, y: 5.4, facing: "ne", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 7950, x: 2.0, y: 5.4, facing: "se", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 10400, x: 2.0, y: 5.4, facing: "se", pose: "idle" },
          { atMs: 11400, x: 2.0, y: 5.4, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 3.6,
        y: 3.9,
        z: 1,
        facing: "sw",
        timeline: [
          // 1) Nod behind pillar -> walk around right outer side to front-right
          { atMs: 0, x: 2.6, y: 2.7, facing: "sw", pose: "bow" },
          { atMs: 700, x: 3.7, y: 3.0, pose: "walk" },
          { atMs: 2100, x: 3.7, y: 3.8, pose: "walk" },
          // 2) Arrive & wait quietly while Izanagi speaks first!
          { atMs: 3200, x: 3.6, y: 3.9, facing: "sw", pose: "idle" },
          { atMs: 3800, x: 3.6, y: 3.9, facing: "sw", pose: "idle" },
          // 3) Respond warmly AFTER Izanagi ("あなにやし、えをとこを！")
          { atMs: 4950, x: 3.5, y: 4.0, facing: "sw", pose: "shock", hopPx: 1, emote: "heart" },
          { atMs: 5300, x: 3.5, y: 4.0, facing: "sw", pose: "bow", emote: "heart" },
          // 4) Celebrate together & greet Awaji & Shikoku!
          { atMs: 5750, x: 3.5, y: 4.0, facing: "sw", pose: "happy", emote: "heart" },
          { atMs: 6350, x: 3.5, y: 4.0, facing: "ne", pose: "happy", hopPx: 2 },
          { atMs: 7950, x: 3.5, y: 4.0, facing: "se", pose: "happy", hopPx: 2, emote: "heart" },
          { atMs: 10400, x: 3.5, y: 4.0, facing: "sw", pose: "idle" },
          { atMs: 11400, x: 3.5, y: 4.0, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 18, y: 14, scale: 0.85, drift: 3 },
      { type: "floating_cloud", x: 180, y: 16, scale: 0.85, drift: 3 },
    ],
    cues: [
      { type: "splash", startMs: 6150, endMs: 6900, x: 7.5, y: 2, z: 0 },
      { type: "sparkle_burst", startMs: 6250, endMs: 7500, x: 7.5, y: 2, z: 1 },
      { type: "splash", startMs: 7750, endMs: 8500, x: 9, y: 7, z: 0 },
      { type: "sparkle_burst", startMs: 7850, endMs: 9600, x: 9, y: 7, z: 1 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 6: 隠岐と、筑紫島（九州）の4つの顔
  // Uses the shared north-up Japan archipelago grid:
  // Awaji + Shikoku already born -> Oki rises in Sea of Japan -> Kyushu (with Mt. Aso volcano
  // and 4 flowers for its 4 faces!) rises dramatically in the southwest!
  // ---------------------------------------------------------------------------
  "kuniumi-06": {
    id: "kuniumi-06",
    backdrop: "ocean_day",
    originX: 106,
    originY: 26,
    buildupMs: 880,
    durationMs: 10000,
    blocks: [
      // Already born in Scene 5: Awaji & Shikoku
      ...buildShapedIsland(ISLAND_AWAJI, {
        flowers: [[8, 5]],
        extra: { phase: "ground" },
      }),
      ...buildShapedIsland(ISLAND_SHIKOKU, {
        flowers: [
          [7, 9],
          [9, 8],
        ],
        extra: { phase: "ground" },
      }),

      // 1) 隠岐之三子島 rises in the Sea of Japan
      ...buildShapedIsland(ISLAND_OKI, {
        flowers: [[0, 1]],
        extra: { appearAtMs: 1800, appearMotion: "rise" },
      }),
      // 2) 筑紫島 (九州 — 4 faces + Mt. Aso volcano!) rises in the southwest
      ...buildShapedIsland(ISLAND_KYUSHU, {
        flowers: [
          [3, 10],
          [4, 10],
          [3, 11],
          [5, 12],
        ],
        volcanoAt: [4, 11],
        extra: { appearAtMs: 4200, appearMotion: "rise" },
      }),
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 7.7,
        y: 8.9,
        z: 1,
        facing: "nw",
        timeline: [
          { atMs: 0, x: 7.7, y: 8.9, facing: "ne", pose: "raise", emote: "!" },
          { atMs: 1900, x: 7.7, y: 8.9, facing: "ne", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 3600, x: 7.7, y: 8.9, facing: "sw", pose: "raise" },
          { atMs: 4400, x: 7.7, y: 8.9, facing: "sw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 5600, x: 7.7, y: 8.9, facing: "sw", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 9000, x: 7.7, y: 8.9, facing: "se", pose: "idle" },
          { atMs: 10000, x: 7.7, y: 8.9, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 8.6,
        y: 8.4,
        z: 1,
        facing: "nw",
        timeline: [
          { atMs: 0, x: 8.6, y: 8.4, facing: "ne", pose: "bow" },
          { atMs: 1900, x: 8.6, y: 8.4, facing: "ne", pose: "happy", emote: "heart" },
          { atMs: 3600, x: 8.6, y: 8.4, facing: "sw", pose: "idle" },
          { atMs: 4400, x: 8.6, y: 8.4, facing: "sw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 5600, x: 8.6, y: 8.4, facing: "sw", pose: "happy", hopPx: 2, emote: "heart" },
          { atMs: 9000, x: 8.6, y: 8.4, facing: "sw", pose: "idle" },
          { atMs: 10000, x: 8.6, y: 8.4, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 16, y: 12, scale: 0.75, drift: 3 },
      { type: "floating_cloud", x: 184, y: 14, scale: 0.75, drift: 3 },
    ],
    cues: [
      { type: "splash", startMs: 1750, endMs: 2550, x: 0, y: 1, z: 0 },
      { type: "sparkle_burst", startMs: 1850, endMs: 3200, x: 0, y: 1, z: 1 },
      { type: "splash", startMs: 4150, endMs: 5100, x: 4, y: 11, z: 0 },
      { type: "sparkle_burst", startMs: 4300, endMs: 6400, x: 4, y: 11, z: 3 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 7: 壱岐・対馬・佐渡の島々
  // Awaji + Shikoku + Oki + Kyushu are already born ->
  // Iki rises (Genkai Sea) -> slender Tsushima rises (Korea Strait) -> Sado rises (Sea of Japan)!
  // ---------------------------------------------------------------------------
  "kuniumi-07": {
    id: "kuniumi-07",
    backdrop: "ocean_day",
    originX: 106,
    originY: 26,
    buildupMs: 880,
    durationMs: 10200,
    blocks: [
      // Already born in Scenes 5 & 6: Awaji, Shikoku, Oki, Kyushu
      ...buildShapedIsland(ISLAND_AWAJI, {
        flowers: [[8, 5]],
        extra: { phase: "ground" },
      }),
      ...buildShapedIsland(ISLAND_SHIKOKU, {
        flowers: [
          [7, 9],
          [9, 8],
        ],
        extra: { phase: "ground" },
      }),
      ...buildShapedIsland(ISLAND_OKI, {
        flowers: [[0, 1]],
        extra: { phase: "ground" },
      }),
      ...buildShapedIsland(ISLAND_KYUSHU, {
        flowers: [[3, 10]],
        peakAt: [4, 11],
        extra: { phase: "ground" },
      }),

      // 1) 伊伎島 (壱岐) rises in the Genkai Sea
      ...buildShapedIsland(ISLAND_IKI, {
        flowers: [[0, 8]],
        extra: { appearAtMs: 1600, appearMotion: "rise" },
      }),
      // 2) 津島 (細長い対馬) rises in the Korea Strait
      ...buildShapedIsland(ISLAND_TSUSHIMA, {
        extra: { appearAtMs: 3800, appearMotion: "rise" },
      }),
      // 3) 佐度島 (佐渡) rises in the northeastern Sea of Japan
      ...buildShapedIsland(ISLAND_SADO, {
        extra: { appearAtMs: 6200, appearMotion: "rise" },
      }),
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 7.7,
        y: 8.9,
        z: 1,
        facing: "nw",
        timeline: [
          { atMs: 0, x: 7.7, y: 8.9, facing: "nw", pose: "raise" },
          { atMs: 1700, x: 7.7, y: 8.9, facing: "nw", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 3900, x: 7.7, y: 8.9, facing: "nw", pose: "happy", emote: "!" },
          { atMs: 5600, x: 7.7, y: 8.9, facing: "ne", pose: "raise" },
          { atMs: 6350, x: 7.7, y: 8.9, facing: "ne", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 9200, x: 7.7, y: 8.9, facing: "se", pose: "idle" },
          { atMs: 10200, x: 7.7, y: 8.9, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 8.6,
        y: 8.4,
        z: 1,
        facing: "nw",
        timeline: [
          { atMs: 0, x: 8.6, y: 8.4, facing: "nw", pose: "idle" },
          { atMs: 1700, x: 8.6, y: 8.4, facing: "nw", pose: "happy", emote: "heart" },
          { atMs: 3900, x: 8.6, y: 8.4, facing: "nw", pose: "happy", hopPx: 1 },
          { atMs: 5600, x: 8.6, y: 8.4, facing: "ne", pose: "bow" },
          { atMs: 6350, x: 8.6, y: 8.4, facing: "ne", pose: "happy", hopPx: 2, emote: "heart" },
          { atMs: 9200, x: 8.6, y: 8.4, facing: "sw", pose: "idle" },
          { atMs: 10200, x: 8.6, y: 8.4, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 64, y: 9, scale: 0.7, drift: 3 },
      { type: "floating_cloud", x: 196, y: 8, scale: 0.7, drift: 3 },
    ],
    cues: [
      { type: "splash", startMs: 1550, endMs: 2300, x: 0, y: 8, z: 0 },
      { type: "sparkle_burst", startMs: 1650, endMs: 2800, x: 0, y: 8, z: 1 },
      { type: "splash", startMs: 3750, endMs: 4550, x: -4, y: 5.5, z: 0 },
      { type: "sparkle_burst", startMs: 3850, endMs: 5000, x: -4, y: 5.5, z: 1 },
      { type: "splash", startMs: 6150, endMs: 6950, x: 4, y: -3, z: 0 },
      { type: "sparkle_burst", startMs: 6250, endMs: 7800, x: 4, y: -3, z: 1 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 8: おおやまと、大八島国の完成
  // Authentic Japan archipelago geography & silhouettes — all 8 islands clearly sea-separated:
  // 7 islands from Scenes 5-7 are already in place, then the sculpted Honshu (Chugoku, Kii,
  // Noto, Chubu/Mt. Fuji, Kanto, Tohoku) rises at 1800ms to complete 大八島国!
  // ---------------------------------------------------------------------------
  "kuniumi-08": {
    id: "kuniumi-08",
    backdrop: "ocean_dawn",
    originX: 106,
    originY: 26,
    buildupMs: 1000,
    durationMs: 10400,
    blocks: [
      // Island 1: 津島 (対馬 — slender SW->NE twin-cell island, northwest)
      ...buildShapedIsland(ISLAND_TSUSHIMA, { extra: { phase: "ground" } }),
      // Island 2: 伊伎島 (壱岐 — Genkai Sea)
      ...buildShapedIsland(ISLAND_IKI, {
        flowers: [[0, 8]],
        extra: { phase: "ground" },
      }),
      // Island 3: 筑紫島 (九州 — vertical silhouette with Mt. Aso peak, southwest)
      ...buildShapedIsland(ISLAND_KYUSHU, {
        flowers: [[3, 10]],
        peakAt: [4, 11],
        extra: { phase: "ground" },
      }),
      // Island 4: 隠岐之三子島 (隠岐 — Sea of Japan north of Chugoku)
      ...buildShapedIsland(ISLAND_OKI, { extra: { phase: "ground" } }),
      // Island 5: 淡道之穂之狭別島 (淡路 — Seto Inland Sea between Shikoku & Kansai)
      ...buildShapedIsland(ISLAND_AWAJI, {
        flowers: [[8, 5]],
        extra: { phase: "ground" },
      }),
      // Island 6: 伊予之二名島 (四国 — horizontal 4-block island south of Seto Inland Sea)
      ...buildShapedIsland(ISLAND_SHIKOKU, {
        flowers: [
          [7, 9],
          [9, 8],
        ],
        extra: { phase: "ground" },
      }),
      // Island 7: 佐度島 (佐渡 — Sea of Japan bay between Noto & Tohoku)
      ...buildShapedIsland(ISLAND_SADO, { extra: { phase: "ground" } }),

      // Island 8 (FINAL & LARGEST): 大倭豊秋津島 (本州 — Noto, Kii, Mt. Fuji, Kanto & Tohoku!)
      ...buildShapedIsland(ISLAND_HONSHU, {
        flowers: [
          [4, 2],
          [7, 2],
          [8, -2],
        ],
        peakAt: [7, 1],
        extra: { appearAtMs: 1800, appearMotion: "rise" },
      }),
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 7.7,
        y: 8.9,
        z: 1,
        facing: "ne",
        timeline: [
          { atMs: 0, x: 7.7, y: 8.9, facing: "ne", pose: "raise", emote: "!" },
          { atMs: 1800, x: 7.7, y: 8.9, facing: "ne", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 2800, x: 7.7, y: 8.9, facing: "ne", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 5600, x: 7.7, y: 8.9, facing: "se", pose: "bow" },
          { atMs: 6800, x: 7.7, y: 8.9, facing: "se", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 9600, x: 7.7, y: 8.9, facing: "ne", pose: "idle" },
          { atMs: 10400, x: 7.7, y: 8.9, facing: "ne", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 8.6,
        y: 8.4,
        z: 1,
        facing: "ne",
        timeline: [
          { atMs: 0, x: 8.6, y: 8.4, facing: "ne", pose: "idle" },
          { atMs: 1800, x: 8.6, y: 8.4, facing: "ne", pose: "shock", hopPx: 2 },
          { atMs: 2800, x: 8.6, y: 8.4, facing: "ne", pose: "happy", hopPx: 2, emote: "heart" },
          { atMs: 5600, x: 8.6, y: 8.4, facing: "sw", pose: "bow", emote: "heart" },
          { atMs: 6800, x: 8.6, y: 8.4, facing: "sw", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 9600, x: 8.6, y: 8.4, facing: "ne", pose: "idle" },
          { atMs: 10400, x: 8.6, y: 8.4, facing: "ne", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "water_reflection", sourceX: 198, preset: "dawn", intensity: 0.95 },
      { type: "floating_cloud", x: 64, y: 9, scale: 0.65, drift: 3 },
      { type: "floating_cloud", x: 126, y: 8, scale: 0.65, drift: 3 },
    ],
    cues: [
      { type: "splash", startMs: 1750, endMs: 2650, x: 7, y: 1, z: 0 },
      { type: "sparkle_burst", startMs: 1900, endMs: 4000, x: 7, y: 1, z: 2 },
      { type: "sparkle_burst", startMs: 6800, endMs: 8800, x: 8.2, y: 8.7, z: 2 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 9: 帰り道に生まれた、6つの小島
  // All 8 great islands of 大八島国 stand completed under golden dawn skies;
  // then the 6 smaller islets (吉備児島・小豆島・大島・女島・知訶島・両児島) pop up
  // in sequence as low blooming islets in clean open-sea positions, while Izanagi & Izanami
  // turn to each other in a warm celebratory finale bow!
  // ---------------------------------------------------------------------------
  "kuniumi-09": {
    id: "kuniumi-09",
    backdrop: "ocean_dawn",
    originX: 106,
    originY: 26,
    buildupMs: 960,
    durationMs: 11200,
    blocks: [
      // Completed 大八島国 (all 8 main islands)
      ...buildShapedIsland(ISLAND_TSUSHIMA, { extra: { phase: "ground" } }),
      ...buildShapedIsland(ISLAND_IKI, {
        flowers: [[0, 8]],
        extra: { phase: "ground" },
      }),
      ...buildShapedIsland(ISLAND_KYUSHU, {
        flowers: [[3, 10]],
        peakAt: [4, 11],
        extra: { phase: "ground" },
      }),
      ...buildShapedIsland(ISLAND_OKI, { extra: { phase: "ground" } }),
      ...buildShapedIsland(ISLAND_AWAJI, {
        flowers: [[8, 5]],
        extra: { phase: "ground" },
      }),
      ...buildShapedIsland(ISLAND_SHIKOKU, {
        flowers: [
          [7, 9],
          [9, 8],
        ],
        extra: { phase: "ground" },
      }),
      ...buildShapedIsland(ISLAND_SADO, { extra: { phase: "ground" } }),
      ...buildShapedIsland(ISLAND_HONSHU, {
        flowers: [
          [4, 2],
          [7, 2],
          [8, -2],
        ],
        peakAt: [7, 1],
        extra: { phase: "ground" },
      }),

      // The 6 smaller islets (小島 — low z=0 blooming islets, all 6 cleanly separated in open sea)
      // 1) 吉備児島 (Seto / Awaji corridor)
      { x: 9, y: 6, z: 0, block: "grass_flower", appearAtMs: 1400, appearMotion: "rise" },
      // 2) 小豆島 (Seto / Kii corridor)
      { x: 10, y: 4, z: 0, block: "grass_flower", appearAtMs: 2600, appearMotion: "rise" },
      // 3) 大島 (周防大島 — wide open western Seto sea, well clear of Kyushu & Izanagi)
      { x: 2, y: 6, z: 0, block: "grass_flower", appearAtMs: 3800, appearMotion: "rise" },
      // 4) 女島 (姫島 — Bungo Channel between Kyushu & Shikoku)
      { x: 7, y: 11, z: 0, block: "grass_flower", appearAtMs: 5000, appearMotion: "rise" },
      // 5) 知訶島 (五島列島 — west of Kyushu)
      { x: 0, y: 11, z: 0, block: "grass_flower", appearAtMs: 6200, appearMotion: "rise" },
      // 6) 両児島 (男女群島 — far SW of Kyushu)
      { x: 2, y: 13, z: 0, block: "grass_flower", appearAtMs: 7400, appearMotion: "rise" },
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 7.5,
        y: 9.0,
        z: 1,
        facing: "ne",
        timeline: [
          { atMs: 0, x: 7.5, y: 9.0, facing: "ne", pose: "idle" },
          { atMs: 1450, x: 7.5, y: 9.0, facing: "se", pose: "raise", emote: "spark" },
          { atMs: 3850, x: 7.5, y: 9.0, facing: "nw", pose: "happy" },
          { atMs: 6250, x: 7.5, y: 9.0, facing: "sw", pose: "raise", emote: "spark" },
          { atMs: 7600, x: 7.5, y: 9.0, facing: "ne", pose: "bow", emote: "heart" },
          { atMs: 9200, x: 7.5, y: 9.0, facing: "ne", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 11200, x: 7.5, y: 9.0, facing: "ne", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 8.8,
        y: 8.3,
        z: 1,
        facing: "ne",
        timeline: [
          { atMs: 0, x: 8.8, y: 8.3, facing: "ne", pose: "idle" },
          { atMs: 2650, x: 8.8, y: 8.3, facing: "se", pose: "happy", emote: "heart" },
          { atMs: 5050, x: 8.8, y: 8.3, facing: "sw", pose: "happy" },
          { atMs: 7600, x: 8.8, y: 8.3, facing: "sw", pose: "bow", emote: "heart" },
          { atMs: 9200, x: 8.8, y: 8.3, facing: "sw", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 11200, x: 8.8, y: 8.3, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "water_reflection", sourceX: 198, preset: "dawn", intensity: 0.95 },
      { type: "floating_cloud", x: 64, y: 9, scale: 0.65, drift: 3 },
      { type: "floating_cloud", x: 126, y: 8, scale: 0.65, drift: 3 },
    ],
    cues: [
      { type: "splash", startMs: 1350, endMs: 1950, x: 9, y: 6, z: 0 },
      { type: "splash", startMs: 2550, endMs: 3150, x: 10, y: 4, z: 0 },
      { type: "splash", startMs: 3750, endMs: 4350, x: 2, y: 6, z: 0 },
      { type: "splash", startMs: 4950, endMs: 5550, x: 7, y: 11, z: 0 },
      { type: "splash", startMs: 6150, endMs: 6750, x: 0, y: 11, z: 0 },
      { type: "splash", startMs: 7350, endMs: 8050, x: 2, y: 13, z: 0 },
      { type: "sparkle_burst", startMs: 7600, endMs: 10200, x: 8.2, y: 8.7, z: 2 },
    ],
  },
};
