import type { BlockPlacement, BlockStage } from "@dotbook/core";
import { fillBlockBox, stackBlocks } from "./blockRenderer";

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
const ISLAND_SADO: Array<[number, number]> = [[3, -2]];
const ISLAND_AWAJI: Array<[number, number]> = [[8, 5]];
const ISLAND_SHIKOKU: Array<[number, number]> = [
  [7, 9],
  [8, 9],
  [8, 8],
  [9, 8],
];
const ISLAND_HONSHU: Array<[number, number]> = [
  // Chugoku -> Kansai -> Chubu -> Kanto (W -> E)
  [4, 3],
  [4, 2],
  [5, 2],
  [5, 1],
  [6, 1],
  [6, 0],
  [7, 0],
  // Tohoku curving NE up to Aomori
  [7, -1],
  [7, -2],
  [7, -3],
  [6, -3],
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
      { type: "birds", count: 2, yBand: 14 },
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
    buildupMs: 1350,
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
      // Story beat 3: Erect 天の御柱 AFTER deities land on island
      ...stackBlocks(5, 5, 2, 4, "pillar_sacred", {
        appearAtMs: 1100,
        appearMotion: "drop",
      }),
      {
        x: 5,
        y: 5,
        z: 5,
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
          // Move to back-left of pillar, then walk around left outer edge to front-left (NEVER swaps sides!)
          { atMs: 3200, x: 3.7, y: 4.8, pose: "walk" },
          { atMs: 4400, x: 3.7, y: 4.8, facing: "se", pose: "bow" },
          { atMs: 5000, x: 3.2, y: 6.3, pose: "walk" },
          { atMs: 6500, x: 4.5, y: 7.1, pose: "walk" },
          { atMs: 7600, x: 5.8, y: 6.9, facing: "se", pose: "idle" },
          { atMs: 8400, x: 5.8, y: 6.9, facing: "se", pose: "happy", emote: "spark" },
          { atMs: 10500, x: 5.8, y: 6.9, facing: "se", pose: "idle" },
          { atMs: 11200, x: 5.8, y: 6.9, facing: "se", pose: "idle" },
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
          // Move to back-right of pillar, then walk around right outer edge to front-right (NEVER swaps sides!)
          { atMs: 3200, x: 4.8, y: 3.7, pose: "walk" },
          { atMs: 4400, x: 4.8, y: 3.7, facing: "sw", pose: "bow" },
          { atMs: 5000, x: 6.3, y: 3.2, pose: "walk" },
          { atMs: 6500, x: 7.1, y: 4.5, pose: "walk" },
          { atMs: 7600, x: 6.9, y: 5.8, facing: "sw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 8400, x: 6.9, y: 5.8, facing: "sw", pose: "happy", emote: "heart" },
          { atMs: 10500, x: 6.9, y: 5.8, facing: "sw", pose: "idle" },
          { atMs: 11200, x: 6.9, y: 5.8, facing: "sw", pose: "idle" },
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
  // boat drifts smoothly toward bottom-right (SE) -> watch in silence (...) -> sweat/? -> look to Takamagahara!
  // ---------------------------------------------------------------------------
  "kuniumi-03": {
    id: "kuniumi-03",
    backdrop: "ocean_dusk",
    originX: 106,
    originY: 26,
    buildupMs: 900,
    durationMs: 10800,
    blocks: [
      ...fillBlockBox(0, 2, 4, 7, 0, "sand", undefined, { phase: "ground" }),
      ...fillBlockBox(0, 2, 3, 6, 1, "grass", (x, y) => (x + y) % 2, {
        phase: "ground",
      }),
      { x: 1, y: 4, z: 1, block: "grass_flower", phase: "ground" },
      // Pier jutting SE to meet the waiting reed boat
      { x: 4, y: 5, z: 1, block: "wood_plank", phase: "structure" },
      { x: 5, y: 5, z: 1, block: "wood_plank", variant: 1, phase: "structure" },
      { x: 4, y: 4, z: 2, block: "bridge_rail", phase: "structure" },
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 3.5,
        y: 4.5,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 1.8, y: 3.8, facing: "se", pose: "walk" },
          { atMs: 1800, x: 3.5, y: 4.5, facing: "se", pose: "idle" },
          { atMs: 2400, x: 3.5, y: 4.5, facing: "se", pose: "bow" },
          { atMs: 3600, x: 3.5, y: 4.5, facing: "se", pose: "idle" },
          { atMs: 6400, x: 3.5, y: 4.5, facing: "se", pose: "idle", emote: "?" },
          { atMs: 8200, x: 3.5, y: 4.5, facing: "ne", pose: "bow", emote: "!" },
          { atMs: 9800, x: 3.5, y: 4.5, facing: "ne", pose: "idle" },
          { atMs: 10800, x: 3.5, y: 4.5, facing: "ne", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 5.0,
        y: 5.1,
        z: 1,
        facing: "se",
        timeline: [
          // Carry swaddled Hiruko out onto the wooden pier
          { atMs: 0, x: 2.6, y: 4.9, facing: "se", pose: "walk", carrying: "baby" },
          { atMs: 1900, x: 5.0, y: 5.1, facing: "se", pose: "bow", carrying: "baby" },
          // Place Hiruko gently into the boat at 2600ms (baby leaves arms & appears inside boat!)
          { atMs: 2600, x: 5.0, y: 5.1, facing: "se", pose: "bow" },
          { atMs: 3400, x: 4.3, y: 5.3, facing: "se", pose: "walk" },
          { atMs: 4200, x: 4.3, y: 5.3, facing: "se", pose: "idle", emote: "..." },
          { atMs: 6400, x: 4.3, y: 5.3, facing: "nw", pose: "shock", hopPx: 2, emote: "sweat" },
          { atMs: 8200, x: 4.3, y: 5.3, facing: "ne", pose: "bow" },
          { atMs: 9800, x: 4.3, y: 5.3, facing: "ne", pose: "idle" },
          { atMs: 10800, x: 4.3, y: 5.3, facing: "ne", pose: "idle" },
        ],
      },
    ],
    effects: [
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
      { type: "birds", count: 2, yBand: 16 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 4: いちばんはじめの島、淡路と四国
  // Clear call-and-response acting:
  // Meet silently -> Izanagi steps half-pace forward & bows/speaks first (heart) ->
  // Izanami reacts & replies (bow + heart) -> Awaji rises -> Shikoku rises!
  // ---------------------------------------------------------------------------
  "kuniumi-04": {
    id: "kuniumi-04",
    backdrop: "ocean_day",
    originX: 104,
    originY: 26,
    buildupMs: 920,
    durationMs: 11400,
    blocks: [
      // Starting stage: Onogoro Island + central sacred pillar
      ...buildIslandPad(3, 5, 2, [[2, 6]], { phase: "ground" }),
      ...stackBlocks(3, 5, 2, 4, "pillar_sacred", { phase: "structure" }),
      { x: 3, y: 5, z: 5, block: "gold_ornament", phase: "structure" },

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

      // Newly born #2: Iyo-no-futana / Shikoku (四国・4つの花角) rises next!
      ...buildShapedIsland(
        [
          [7, 7],
          [8, 6],
          [8, 7],
          [9, 7],
        ],
        {
          flowers: [
            [7, 7],
            [8, 6],
            [8, 7],
            [9, 7],
          ],
          extra: { appearAtMs: 7800, appearMotion: "rise" },
        },
      ),
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 3.4,
        y: 6.5,
        z: 1,
        facing: "se",
        timeline: [
          // 1) Determined nod behind pillar -> walk around left outer side to front-left
          { atMs: 0, x: 1.9, y: 4.5, facing: "se", pose: "bow" },
          { atMs: 700, x: 1.7, y: 5.9, pose: "walk" },
          { atMs: 2100, x: 2.7, y: 6.8, pose: "walk" },
          // 2) Arrive & hold a brief quiet beat facing Izanami
          { atMs: 3200, x: 3.3, y: 6.6, facing: "se", pose: "idle" },
          // 3) Izanagi steps slightly closer and speaks FIRST ("あなにやし、えをとめを！")
          { atMs: 3800, x: 3.6, y: 6.4, facing: "se", pose: "bow", emote: "!" },
          { atMs: 4400, x: 3.6, y: 6.4, facing: "se", pose: "idle", emote: "heart" },
          // 4) Listen attentively while Izanami replies
          { atMs: 4950, x: 3.6, y: 6.4, facing: "se", pose: "idle" },
          // 5) Celebrate together, then greet Awaji & Shikoku rising from the sea!
          { atMs: 5750, x: 3.6, y: 6.4, facing: "se", pose: "happy", emote: "spark" },
          { atMs: 6350, x: 3.6, y: 6.4, facing: "ne", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 7950, x: 3.6, y: 6.4, facing: "se", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 10400, x: 3.6, y: 6.4, facing: "se", pose: "idle" },
          { atMs: 11400, x: 3.6, y: 6.4, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 4.6,
        y: 5.6,
        z: 1,
        facing: "sw",
        timeline: [
          // 1) Nod behind pillar -> walk around right outer side to front-right
          { atMs: 0, x: 3.5, y: 3.7, facing: "sw", pose: "bow" },
          { atMs: 700, x: 4.7, y: 4.0, pose: "walk" },
          { atMs: 2100, x: 4.8, y: 5.2, pose: "walk" },
          // 2) Arrive & wait quietly while Izanagi speaks first!
          { atMs: 3200, x: 4.6, y: 5.6, facing: "sw", pose: "idle" },
          { atMs: 3800, x: 4.6, y: 5.6, facing: "sw", pose: "idle" },
          // 3) Respond warmly AFTER Izanagi ("あなにやし、えをとこを！")
          { atMs: 4950, x: 4.5, y: 5.7, facing: "sw", pose: "shock", hopPx: 1, emote: "heart" },
          { atMs: 5300, x: 4.5, y: 5.7, facing: "sw", pose: "bow", emote: "heart" },
          // 4) Celebrate together & greet Awaji & Shikoku!
          { atMs: 5750, x: 4.5, y: 5.7, facing: "sw", pose: "happy", emote: "heart" },
          { atMs: 6350, x: 4.5, y: 5.7, facing: "ne", pose: "happy", hopPx: 2 },
          { atMs: 7950, x: 4.5, y: 5.7, facing: "se", pose: "happy", hopPx: 2, emote: "heart" },
          { atMs: 10400, x: 4.5, y: 5.7, facing: "sw", pose: "idle" },
          { atMs: 11400, x: 4.5, y: 5.7, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 18, y: 14, scale: 0.85, drift: 3 },
      { type: "floating_cloud", x: 180, y: 16, scale: 0.85, drift: 3 },
    ],
    cues: [
      { type: "birds", count: 2, yBand: 14 },
      { type: "splash", startMs: 6150, endMs: 6900, x: 7.5, y: 2, z: 0 },
      { type: "sparkle_burst", startMs: 6250, endMs: 7500, x: 7.5, y: 2, z: 1 },
      { type: "splash", startMs: 7750, endMs: 8500, x: 8, y: 7, z: 0 },
      { type: "sparkle_burst", startMs: 7850, endMs: 9600, x: 8, y: 7, z: 1 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 5: 西へ南へ、島がどんどんふえる
  // Uses the exact Japan archipelago coordinates & organic shapes shared with Scene 6!
  // Starts with Awaji + Shikoku already born, then Oki -> Kyushu -> Iki -> Tsushima -> Sado rise in order!
  // ---------------------------------------------------------------------------
  "kuniumi-05": {
    id: "kuniumi-05",
    backdrop: "ocean_day",
    originX: 106,
    originY: 26,
    buildupMs: 880,
    durationMs: 10600,
    blocks: [
      // Already born in Scene 4: Awaji & Shikoku (deities watch from Shikoku)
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
        extra: { appearAtMs: 1400, appearMotion: "rise" },
      }),
      // 2) 筑紫島 (縦長の九州 + 阿蘇火山) rises in the southwest
      ...buildShapedIsland(ISLAND_KYUSHU, {
        flowers: [[3, 10]],
        volcanoAt: [4, 11],
        extra: { appearAtMs: 2900, appearMotion: "rise" },
      }),
      // 3) 伊伎島 (壱岐) rises in the Genkai Sea
      ...buildShapedIsland(ISLAND_IKI, {
        flowers: [[0, 8]],
        extra: { appearAtMs: 4700, appearMotion: "rise" },
      }),
      // 4) 津島 (細長い対馬) rises in the Korea Strait
      ...buildShapedIsland(ISLAND_TSUSHIMA, {
        extra: { appearAtMs: 6000, appearMotion: "rise" },
      }),
      // 5) 佐度島 (佐渡) rises in the northeast Sea of Japan
      ...buildShapedIsland(ISLAND_SADO, {
        extra: { appearAtMs: 7300, appearMotion: "rise" },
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
          { atMs: 1450, x: 7.7, y: 8.9, facing: "ne", pose: "happy", emote: "spark" },
          { atMs: 2800, x: 7.7, y: 8.9, facing: "sw", pose: "raise" },
          { atMs: 3200, x: 7.7, y: 8.9, facing: "sw", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 4700, x: 7.7, y: 8.9, facing: "nw", pose: "raise" },
          { atMs: 6000, x: 7.7, y: 8.9, facing: "nw", pose: "happy" },
          { atMs: 7300, x: 7.7, y: 8.9, facing: "ne", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 9800, x: 7.7, y: 8.9, facing: "se", pose: "idle" },
          { atMs: 10600, x: 7.7, y: 8.9, facing: "se", pose: "idle" },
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
          { atMs: 1450, x: 8.6, y: 8.4, facing: "ne", pose: "happy" },
          { atMs: 2950, x: 8.6, y: 8.4, facing: "sw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 4700, x: 8.6, y: 8.4, facing: "nw", pose: "happy", emote: "heart" },
          { atMs: 6000, x: 8.6, y: 8.4, facing: "nw", pose: "happy" },
          { atMs: 7300, x: 8.6, y: 8.4, facing: "ne", pose: "happy", hopPx: 2, emote: "heart" },
          { atMs: 9800, x: 8.6, y: 8.4, facing: "sw", pose: "idle" },
          { atMs: 10600, x: 8.6, y: 8.4, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 16, y: 12, scale: 0.75, drift: 3 },
      { type: "floating_cloud", x: 184, y: 14, scale: 0.75, drift: 3 },
    ],
    cues: [
      { type: "birds", count: 2, yBand: 12 },
      { type: "splash", startMs: 1350, endMs: 2050, x: 0, y: 1, z: 0 },
      { type: "sparkle_burst", startMs: 1450, endMs: 2400, x: 0, y: 1, z: 1 },
      { type: "splash", startMs: 2850, endMs: 3650, x: 4, y: 11, z: 0 },
      { type: "sparkle_burst", startMs: 2950, endMs: 4200, x: 4, y: 11, z: 3 },
      { type: "splash", startMs: 4650, endMs: 5350, x: 0, y: 8, z: 0 },
      { type: "splash", startMs: 5950, endMs: 6650, x: -4, y: 5.5, z: 0 },
      { type: "splash", startMs: 7250, endMs: 8000, x: 3, y: -2, z: 0 },
      { type: "sparkle_burst", startMs: 7350, endMs: 8800, x: 3, y: -2, z: 1 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 6: おおやまと、大八島のたんじょう
  // Authentic Japan archipelago geography & silhouettes — all 8 islands clearly sea-separated:
  // 7 islands from Scenes 4-5 are already in place, then the sweeping Honshu arc (Chugoku ->
  // Kansai -> Chubu/Mt. Fuji -> Kanto -> NE Tohoku) rises at 1800ms to complete 大八島国!
  // ---------------------------------------------------------------------------
  "kuniumi-06": {
    id: "kuniumi-06",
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
      // Island 7: 佐度島 (佐渡 — Sea of Japan north of Chubu, west of Tohoku)
      ...buildShapedIsland(ISLAND_SADO, { extra: { phase: "ground" } }),

      // Island 8 (FINAL & LARGEST): 大倭豊秋津島 (本州 — sweeping W->E->NE Japan arc with snowy Mt. Fuji!)
      ...buildShapedIsland(ISLAND_HONSHU, {
        flowers: [
          [4, 2],
          [6, 0],
          [7, -2],
        ],
        peakAt: [7, 0],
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
      { type: "floating_cloud", x: 14, y: 11, scale: 0.7, drift: 3 },
      { type: "floating_cloud", x: 186, y: 12, scale: 0.7, drift: 3 },
    ],
    cues: [
      { type: "birds", count: 3, yBand: 12 },
      { type: "splash", startMs: 1750, endMs: 2650, x: 7, y: 0, z: 0 },
      { type: "sparkle_burst", startMs: 1900, endMs: 4000, x: 7, y: 0, z: 2 },
      { type: "sparkle_burst", startMs: 6800, endMs: 8800, x: 8.2, y: 8.7, z: 2 },
    ],
  },
};
