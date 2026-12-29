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

/** Builds a crisp, compact independent island separated cleanly by sea. */
function buildRectIsland(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  opts?: {
    feature?: "volcano" | "flowers" | "peak";
    extra?: DynamicExtra;
  },
): BlockPlacement[] {
  const blocks: BlockPlacement[] = [];
  const extra = opts?.extra;
  const cx = Math.floor((x0 + x1) / 2);
  const cy = Math.floor((y0 + y1) / 2);

  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      blocks.push({ x, y, z: 0, block: "sand", ...extra });
      const isCenter = x === cx && y === cy;
      blocks.push({
        x,
        y,
        z: 1,
        block:
          opts?.feature === "flowers" && isCenter ? "grass_flower" : "grass",
        variant: Math.abs(x + y) % 2,
        ...extra,
      });
    }
  }
  if (opts?.feature === "volcano") {
    blocks.push({ x: cx, y: cy, z: 2, block: "rock", variant: 1, ...extra });
    blocks.push({ x: cx, y: cy, z: 3, block: "lava", ...extra });
  } else if (opts?.feature === "peak") {
    blocks.push({ x: cx, y: cy, z: 2, block: "rock", variant: 1, ...extra });
  }
  return blocks;
}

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
  // Only Onogoro Island exists at start -> redo pillar ritual properly ->
  // Awaji rises from sea (appearAtMs: 4700) -> 4-faced Shikoku rises (appearAtMs: 6500)!
  // ---------------------------------------------------------------------------
  "kuniumi-04": {
    id: "kuniumi-04",
    backdrop: "ocean_day",
    originX: 104,
    originY: 26,
    buildupMs: 920,
    durationMs: 10800,
    blocks: [
      // Starting stage: Onogoro Island + central sacred pillar
      ...buildIslandPad(3, 5, 2, [[2, 6]], { phase: "ground" }),
      ...stackBlocks(3, 5, 2, 4, "pillar_sacred", { phase: "structure" }),
      { x: 3, y: 5, z: 5, block: "gold_ornament", phase: "structure" },

      // Newly born #1: Awaji Island (淡路島) rises from sea AFTER ritual succeeds!
      ...buildRectIsland(7, 2, 8, 3, {
        feature: "flowers",
        extra: { appearAtMs: 4700, appearMotion: "rise" },
      }),

      // Newly born #2: Iyo-no-futana / Shikoku (四国・4つの花角) rises next!
      ...buildIslandPad(
        8,
        7,
        2,
        [
          [7, 6],
          [9, 6],
          [7, 8],
          [9, 8],
        ],
        { appearAtMs: 6500, appearMotion: "rise" },
      ),
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 3.6,
        y: 6.4,
        z: 1,
        facing: "se",
        timeline: [
          // Start back-left of pillar, walk around left to front-left (no side swap!)
          { atMs: 0, x: 1.9, y: 4.5, facing: "se", pose: "bow", emote: "!" },
          { atMs: 1000, x: 1.7, y: 5.9, pose: "walk" },
          { atMs: 2400, x: 2.8, y: 6.8, pose: "walk" },
          { atMs: 3600, x: 3.6, y: 6.5, facing: "se", pose: "raise", emote: "!" },
          { atMs: 4700, x: 3.6, y: 6.5, facing: "ne", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 6500, x: 3.6, y: 6.5, facing: "se", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 9800, x: 3.6, y: 6.5, facing: "se", pose: "idle" },
          { atMs: 10800, x: 3.6, y: 6.5, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 4.5,
        y: 5.6,
        z: 1,
        facing: "sw",
        timeline: [
          // Start back-right of pillar, walk around right to front-right (no side swap!)
          { atMs: 0, x: 3.5, y: 3.7, facing: "sw", pose: "bow" },
          { atMs: 1000, x: 4.7, y: 4.0, pose: "walk" },
          { atMs: 2400, x: 4.8, y: 5.2, pose: "walk" },
          { atMs: 3600, x: 4.5, y: 5.6, facing: "sw", pose: "bow", emote: "heart" },
          { atMs: 4700, x: 4.5, y: 5.6, facing: "ne", pose: "happy", hopPx: 2 },
          { atMs: 6500, x: 4.5, y: 5.6, facing: "se", pose: "happy", hopPx: 2, emote: "heart" },
          { atMs: 9800, x: 4.5, y: 5.6, facing: "sw", pose: "idle" },
          { atMs: 10800, x: 4.5, y: 5.6, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 18, y: 14, scale: 0.85, drift: 3 },
      { type: "floating_cloud", x: 180, y: 16, scale: 0.85, drift: 3 },
    ],
    cues: [
      { type: "birds", count: 2, yBand: 14 },
      { type: "splash", startMs: 4650, endMs: 5400, x: 7.5, y: 2.5, z: 0 },
      { type: "sparkle_burst", startMs: 4750, endMs: 6100, x: 7.5, y: 2.5, z: 1 },
      { type: "splash", startMs: 6450, endMs: 7200, x: 8, y: 7, z: 0 },
      { type: "sparkle_burst", startMs: 6550, endMs: 8200, x: 8, y: 7, z: 1 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 5: 西へ南へ、島がどんどんふえる
  // Only the deities' central lookout islet exists initially ->
  // Oki (1400ms) -> Kyushu+Volcano (2800ms) -> Iki (4500ms) -> Tsushima (5800ms) -> Sado (7000ms) rise one by one!
  // ---------------------------------------------------------------------------
  "kuniumi-05": {
    id: "kuniumi-05",
    backdrop: "ocean_day",
    originX: 112,
    originY: 22,
    buildupMs: 860,
    durationMs: 10400,
    blocks: [
      // Starting central perch (Onogoro) where deities perform creation
      ...buildRectIsland(4, 4, 6, 5, {
        feature: "flowers",
        extra: { phase: "ground" },
      }),

      // 1) 隠岐之三子島 rises back-center
      ...buildRectIsland(3, 1, 3, 1, {
        feature: "flowers",
        extra: { appearAtMs: 1400, appearMotion: "rise" },
      }),
      // 2) 筑紫島 (九州 + 火山) rises southwest
      ...buildRectIsland(1, 8, 3, 9, {
        feature: "volcano",
        extra: { appearAtMs: 2800, appearMotion: "rise" },
      }),
      // 3) 伊伎島 (壱岐) rises west
      ...buildRectIsland(0, 6, 0, 6, {
        feature: "flowers",
        extra: { appearAtMs: 4500, appearMotion: "rise" },
      }),
      // 4) 津島 (対馬) rises far west
      ...buildRectIsland(-2, 4, -2, 4, {
        extra: { appearAtMs: 5800, appearMotion: "rise" },
      }),
      // 5) 佐度島 (佐渡) rises north-east
      ...buildRectIsland(9, 1, 9, 1, {
        extra: { appearAtMs: 7000, appearMotion: "rise" },
      }),
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 4.5,
        y: 4.8,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 4.5, y: 4.8, facing: "nw", pose: "raise", emote: "!" },
          { atMs: 1400, x: 4.5, y: 4.8, facing: "nw", pose: "happy", emote: "spark" },
          { atMs: 2600, x: 4.5, y: 4.8, facing: "sw", pose: "raise" },
          { atMs: 3200, x: 4.5, y: 4.8, facing: "sw", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 4500, x: 4.5, y: 4.8, facing: "sw", pose: "raise" },
          { atMs: 5800, x: 4.5, y: 4.8, facing: "nw", pose: "raise" },
          { atMs: 7000, x: 4.5, y: 4.8, facing: "ne", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 9600, x: 4.5, y: 4.8, facing: "se", pose: "idle" },
          { atMs: 10400, x: 4.5, y: 4.8, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 5.7,
        y: 4.8,
        z: 1,
        facing: "sw",
        timeline: [
          { atMs: 0, x: 5.7, y: 4.8, facing: "nw", pose: "bow" },
          { atMs: 1400, x: 5.7, y: 4.8, facing: "nw", pose: "happy" },
          { atMs: 2800, x: 5.7, y: 4.8, facing: "sw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 4500, x: 5.7, y: 4.8, facing: "sw", pose: "happy", emote: "heart" },
          { atMs: 5800, x: 5.7, y: 4.8, facing: "nw", pose: "happy" },
          { atMs: 7000, x: 5.7, y: 4.8, facing: "ne", pose: "happy", hopPx: 2, emote: "heart" },
          { atMs: 9600, x: 5.7, y: 4.8, facing: "sw", pose: "idle" },
          { atMs: 10400, x: 5.7, y: 4.8, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 18, y: 12, scale: 0.85, drift: 3 },
      { type: "floating_cloud", x: 178, y: 14, scale: 0.85, drift: 3 },
    ],
    cues: [
      { type: "birds", count: 2, yBand: 12 },
      { type: "splash", startMs: 1350, endMs: 2050, x: 3, y: 1, z: 0 },
      { type: "sparkle_burst", startMs: 1450, endMs: 2400, x: 3, y: 1, z: 1 },
      { type: "splash", startMs: 2750, endMs: 3500, x: 2, y: 8.5, z: 0 },
      { type: "sparkle_burst", startMs: 2850, endMs: 4100, x: 2, y: 8.5, z: 3 },
      { type: "splash", startMs: 4450, endMs: 5150, x: 0, y: 6, z: 0 },
      { type: "splash", startMs: 5750, endMs: 6450, x: -2, y: 4, z: 0 },
      { type: "splash", startMs: 6950, endMs: 7700, x: 9, y: 1, z: 0 },
      { type: "sparkle_burst", startMs: 7050, endMs: 8500, x: 9, y: 1, z: 1 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 6: おおやまと、大八島のたんじょう (8つの島すべてが海で明確に分離した朝焼けパノラマ)
  // 7 distinct sea-separated islands are already present;
  // then the 8th & largest island 大倭豊秋津島 (Honshu) rises majestically at 1800ms!
  // ---------------------------------------------------------------------------
  "kuniumi-06": {
    id: "kuniumi-06",
    backdrop: "ocean_dawn",
    originX: 112,
    originY: 24,
    buildupMs: 1000,
    durationMs: 10200,
    blocks: [
      // Island 1: 対馬 (top-left, sx=48, sy=32)
      ...buildRectIsland(-3, 5, -3, 5, { extra: { phase: "ground" } }),
      // Island 2: 壱岐 (far-left, sx=24, sy=52)
      ...buildRectIsland(-2, 9, -2, 9, {
        feature: "flowers",
        extra: { phase: "ground" },
      }),
      // Island 3: 筑紫・九州 (bottom-left with volcanic peak, sx=40, sy=80)
      ...buildRectIsland(2, 11, 3, 12, {
        feature: "peak",
        extra: { phase: "ground" },
      }),
      // Island 4: 隠岐 (top-center, sx=120, sy=36)
      ...buildRectIsland(2, 1, 2, 1, { extra: { phase: "ground" } }),
      // Island 5: 淡路 (center sea, sx=120, sy=68 — completely clear of deities!)
      ...buildRectIsland(6, 5, 6, 5, {
        feature: "flowers",
        extra: { phase: "ground" },
      }),
      // Island 6: 伊予之二名・四国 (bottom-center where deities stand, sx=80, sy=92)
      ...buildRectIsland(6, 10, 7, 11, {
        feature: "flowers",
        extra: { phase: "ground" },
      }),
      // Island 7: 佐渡 (top-right, sx=184, sy=44)
      ...buildRectIsland(7, -2, 7, -2, { extra: { phase: "ground" } }),

      // Island 8 (FINAL & LARGEST): 大倭豊秋津島 (本州, bottom-right sx=156, sy=90) rises at 1800ms!
      ...buildRectIsland(10, 5, 12, 6, {
        feature: "peak",
        extra: { appearAtMs: 1800, appearMotion: "rise" },
      }),
      {
        x: 12,
        y: 6,
        z: 2,
        block: "grass_flower",
        appearAtMs: 1960,
        appearMotion: "rise",
      },
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 6.1,
        y: 10.6,
        z: 1,
        facing: "ne",
        timeline: [
          { atMs: 0, x: 6.1, y: 10.6, facing: "ne", pose: "raise", emote: "!" },
          { atMs: 1800, x: 6.1, y: 10.6, facing: "se", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 2800, x: 6.1, y: 10.6, facing: "se", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 5600, x: 6.1, y: 10.6, facing: "se", pose: "bow" },
          { atMs: 6800, x: 6.1, y: 10.6, facing: "se", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 9500, x: 6.1, y: 10.6, facing: "ne", pose: "idle" },
          { atMs: 10200, x: 6.1, y: 10.6, facing: "ne", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 7.0,
        y: 10.6,
        z: 1,
        facing: "ne",
        timeline: [
          { atMs: 0, x: 7.0, y: 10.6, facing: "ne", pose: "idle" },
          { atMs: 1800, x: 7.0, y: 10.6, facing: "se", pose: "shock", hopPx: 2 },
          { atMs: 2800, x: 7.0, y: 10.6, facing: "se", pose: "happy", hopPx: 2, emote: "heart" },
          { atMs: 5600, x: 7.0, y: 10.6, facing: "sw", pose: "bow", emote: "heart" },
          { atMs: 6800, x: 7.0, y: 10.6, facing: "sw", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 9500, x: 7.0, y: 10.6, facing: "ne", pose: "idle" },
          { atMs: 10200, x: 7.0, y: 10.6, facing: "ne", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 16, y: 12, scale: 0.75, drift: 3 },
      { type: "floating_cloud", x: 186, y: 14, scale: 0.75, drift: 3 },
    ],
    cues: [
      { type: "birds", count: 3, yBand: 13 },
      { type: "splash", startMs: 1750, endMs: 2600, x: 11, y: 5.5, z: 0 },
      { type: "sparkle_burst", startMs: 1900, endMs: 3900, x: 11, y: 5.5, z: 2 },
      { type: "sparkle_burst", startMs: 6800, endMs: 8800, x: 6.5, y: 10.5, z: 2 },
    ],
  },
};
