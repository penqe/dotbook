import type { BlockPlacement, BlockStage } from "@dotbook/core";
import { fillBlockBox, stackBlocks } from "./blockRenderer";

/** Builds a rounded-corner diamond island pad (sand base z=0 + grass plateau z=1). */
function buildIslandPad(
  cx: number,
  cy: number,
  radius: number,
  flowerSeeds: Array<[number, number]> = [],
): BlockPlacement[] {
  const blocks: BlockPlacement[] = [];
  const flowerSet = new Set(flowerSeeds.map(([x, y]) => `${x},${y}`));

  // Sand base at z=0
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      if (Math.abs(dx) === radius && Math.abs(dy) === radius) continue;
      blocks.push({ x: cx + dx, y: cy + dy, z: 0, block: "sand" });
    }
  }

  // Lush grass plateau at z=1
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
      });
    }
  }
  return blocks;
}

/** Builds a miniature block island (for the Oyashima archipelago panorama). */
function buildMiniIsland(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  feature?: "volcano" | "flowers",
): BlockPlacement[] {
  const blocks: BlockPlacement[] = [];
  for (let dx = -rx; dx <= rx; dx++) {
    for (let dy = -ry; dy <= ry; dy++) {
      blocks.push({ x: cx + dx, y: cy + dy, z: 0, block: "sand" });
    }
  }
  for (let dx = -Math.max(0, rx - 1); dx <= Math.max(0, rx - 1); dx++) {
    for (let dy = -Math.max(0, ry - 1); dy <= Math.max(0, ry - 1); dy++) {
      const isCenter = dx === 0 && dy === 0;
      blocks.push({
        x: cx + dx,
        y: cy + dy,
        z: 1,
        block:
          feature === "flowers" && isCenter ? "grass_flower" : "grass",
        variant: Math.abs(cx + dx + cy + dy) % 2,
      });
    }
  }
  if (feature === "volcano") {
    blocks.push({ x: cx, y: cy, z: 2, block: "rock", variant: 1 });
  }
  return blocks;
}

/**
 * Kojiki Chapter 1 ("国生み") scenes expressed purely as standardized 3D voxel
 * `BlockStage` data — ready for diorama buildup wipe and future BOM export.
 */
export const KOJIKI_STAGES: Record<string, BlockStage> = {
  // ---------------------------------------------------------------------------
  // Scene 1: 天の浮橋で、こおろこおろ (橋脚なしの浮橋＋両端見切れ)
  // ---------------------------------------------------------------------------
  "kuniumi-01": {
    id: "kuniumi-01",
    backdrop: "ocean_day",
    originX: 124,
    originY: 20,
    buildupMs: 920,
    floatingShadowOffsetY: 16,
    blocks: [
      // Floating 3-wide wooden bridge deck extending cleanly beyond both NE and SW viewport edges (no piers!)
      ...fillBlockBox(2, -13, 4, 21, 1, "wood_plank", (_x, y) => Math.abs(y) % 2),
      // Symmetric NW (far, x=2) and SE (front, x=4) handrail posts (z=2)
      ...[-12, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20].flatMap(
        (y) => [
          { x: 2, y, z: 2, block: "bridge_rail" as const },
          { x: 4, y, z: 2, block: "bridge_rail" as const },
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
        happyAfterRatio: 0.72,
        emote: { kind: "!", afterRatio: 0.45, untilRatio: 0.8, alternateWith: "spark" },
      },
      {
        sprite: "izanagi",
        x: 3,
        y: 5.4,
        z: 1,
        facing: "se",
      },
    ],
    effects: [
      { type: "floating_cloud", x: 34, y: 18, scale: 1, drift: 4 },
      {
        type: "vortex_spear",
        fromX: 3.3,
        fromY: 5.4,
        fromZ: 1,
        targetX: 8.6,
        targetY: 6.2,
        targetZ: 0,
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 2: しずくがぽとり、オノゴロ島 (塩のしずくから放射状に島が育ち、柱をぐるり)
  // ---------------------------------------------------------------------------
  "kuniumi-02": {
    id: "kuniumi-02",
    backdrop: "ocean_day",
    originX: 112,
    originY: 26,
    buildupMs: 1700,
    buildupStyle: "center_out",
    blocks: [
      ...buildIslandPad(5, 5, 4, [
        [3, 4],
        [7, 4],
        [3, 7],
        [7, 7],
      ]),
      // Yahiro-dono mini shrine (八尋殿) tucked neatly on the rear edge of the island
      ...fillBlockBox(5, 2, 6, 2, 2, "plaster_wall"),
      ...fillBlockBox(5, 2, 6, 2, 3, "roof_vermilion"),
      { x: 5, y: 2, z: 4, block: "gold_ornament" },
      // Central sacred wooden pillar (天の御柱) — deities orbit cleanly around it
      ...stackBlocks(5, 5, 2, 4, "pillar_sacred"),
      { x: 5, y: 5, z: 5, block: "gold_ornament" },
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 6.1,
        y: 6.9,
        z: 1,
        facing: "se",
        orbit: {
          centerX: 5,
          centerY: 5,
          radius: 1.85,
          clockwise: true,
          meetRatio: 0.74,
          meetX: 6.1,
          meetY: 6.9,
          meetFacing: "se",
        },
        emote: { kind: "spark", afterRatio: 0.75, alternateWith: "heart" },
      },
      {
        sprite: "izanami",
        x: 6.9,
        y: 6.1,
        z: 1,
        facing: "sw",
        orbit: {
          centerX: 5,
          centerY: 5,
          radius: 1.85,
          clockwise: false,
          meetRatio: 0.74,
          meetX: 6.9,
          meetY: 6.1,
          meetFacing: "sw",
        },
      },
    ],
    effects: [
      { type: "floating_cloud", x: 24, y: 15, scale: 0.9, drift: 3 },
      { type: "floating_cloud", x: 180, y: 18, scale: 0.85, drift: 3 },
      { type: "salt_drop", targetX: 5, targetY: 5, targetZ: 0 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 3: ちょっと順番ちがったかも (夕暮れの浜辺と葦船)
  // ---------------------------------------------------------------------------
  "kuniumi-03": {
    id: "kuniumi-03",
    backdrop: "ocean_dusk",
    originX: 112,
    originY: 26,
    buildupMs: 900,
    blocks: [
      // Sandy dusk shoreline on upper-left
      ...fillBlockBox(0, 2, 4, 7, 0, "sand"),
      ...fillBlockBox(0, 2, 3, 6, 1, "grass", (x, y) => (x + y) % 2),
      { x: 1, y: 4, z: 1, block: "grass_flower" },
      // Small wooden pier jutting SE into dusk ocean
      { x: 5, y: 5, z: 0, block: "wood_plank" },
      { x: 6, y: 5, z: 0, block: "wood_plank", variant: 1 },
      { x: 5, y: 4, z: 1, block: "bridge_rail" },
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 2.2,
        y: 4.5,
        z: 1,
        facing: "se",
      },
      {
        sprite: "izanami",
        x: 3.1,
        y: 5.7,
        z: 1,
        facing: "se",
        turnFacingAfterRatio: { ratio: 0.62, facing: "nw" },
        emote: { kind: "?", afterRatio: 0.25 },
      },
    ],
    effects: [
      {
        type: "drift_boat",
        startX: 7.4,
        startY: 5.6,
        endX: 11.4,
        endY: 9.6,
        z: 0,
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 4: いちばんはじめの島、淡路と四国 (やり直し儀式＆4つの顔の四国)
  // ---------------------------------------------------------------------------
  "kuniumi-04": {
    id: "kuniumi-04",
    backdrop: "ocean_day",
    originX: 112,
    originY: 26,
    buildupMs: 940,
    blocks: [
      // Awaji Island (淡路島) on back-right
      ...buildMiniIsland(7, 2, 1, 1, "flowers"),
      // Iyo-no-futana / Shikoku (四国) center-front with 4 distinct corner faces
      ...buildIslandPad(4, 6, 3, [
        [2, 5],
        [6, 5],
        [3, 8],
        [5, 4],
      ]),
      // Central sacred pillar marking the successful redo ritual
      ...stackBlocks(4, 6, 2, 4, "pillar_sacred"),
      { x: 4, y: 6, z: 5, block: "gold_ornament" },
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 5.2,
        y: 7.9,
        z: 1,
        facing: "se",
        orbit: {
          centerX: 4,
          centerY: 6,
          radius: 1.9,
          clockwise: false,
          meetRatio: 0.7,
          meetX: 5.1,
          meetY: 7.9,
          meetFacing: "se",
        },
        emote: { kind: "heart", afterRatio: 0.72, alternateWith: "spark" },
      },
      {
        sprite: "izanami",
        x: 6.0,
        y: 7.1,
        z: 1,
        facing: "sw",
        orbit: {
          centerX: 4,
          centerY: 6,
          radius: 1.9,
          clockwise: true,
          meetRatio: 0.7,
          meetX: 6.0,
          meetY: 7.0,
          meetFacing: "sw",
        },
      },
    ],
    effects: [
      { type: "floating_cloud", x: 20, y: 15, scale: 0.85, drift: 3 },
      { type: "floating_cloud", x: 180, y: 18, scale: 0.85, drift: 3 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 5: 西へ南へ、島がどんどんふえる (隠岐・筑紫・壱岐・対馬・佐渡)
  // ---------------------------------------------------------------------------
  "kuniumi-05": {
    id: "kuniumi-05",
    backdrop: "ocean_day",
    originX: 112,
    originY: 22,
    buildupMs: 1020,
    blocks: [
      // Back: 隠岐之三子島 & 佐度島
      ...buildMiniIsland(3, 1, 1, 0, "flowers"),
      ...buildMiniIsland(8, 1, 1, 0),
      // West: 津島 (対馬) & 伊伎島 (壱岐)
      ...buildMiniIsland(0, 5, 0, 1),
      ...buildMiniIsland(2, 6, 0, 0, "flowers"),
      // Big Southwest Island: 筑紫島 (九州・火山と四つの顔)
      ...buildIslandPad(5, 7, 2, [
        [4, 6],
        [6, 6],
        [4, 8],
        [6, 8],
      ]),
      { x: 5, y: 7, z: 2, block: "rock", variant: 1 },
      { x: 5, y: 7, z: 3, block: "lava" },
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 4.1,
        y: 8.2,
        z: 1,
        facing: "se",
        happy: true,
        emote: { kind: "spark", afterRatio: 0.25 },
      },
      {
        sprite: "izanami",
        x: 6.1,
        y: 8.2,
        z: 1,
        facing: "sw",
        happy: true,
      },
    ],
    effects: [
      { type: "floating_cloud", x: 18, y: 12, scale: 0.85, drift: 3 },
      { type: "floating_cloud", x: 178, y: 14, scale: 0.85, drift: 3 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 6: おおやまと、大八島のたんじょう (朝焼けの大八島国パノラマ)
  // ---------------------------------------------------------------------------
  "kuniumi-06": {
    id: "kuniumi-06",
    backdrop: "ocean_dawn",
    originX: 112,
    originY: 22,
    buildupMs: 1080,
    blocks: [
      // Back: 隠岐 & 佐渡
      ...buildMiniIsland(2, 2, 0, 0),
      ...buildMiniIsland(7, 1, 0, 0),
      // Left: 対馬 & 壱岐
      ...buildMiniIsland(0, 6, 0, 0),
      ...buildMiniIsland(2, 7, 0, 0),
      // Center-right: 大倭豊秋津島 (本州) + 雪を戴く霊峰 + 花の丘
      ...buildMiniIsland(7, 4, 2, 1, "volcano"),
      { x: 8, y: 4, z: 2, block: "grass_flower" },
      ...buildMiniIsland(5, 6, 1, 1, "flowers"),
      // Front-left: 筑紫 (九州) + 火山岩
      ...buildMiniIsland(3, 9, 1, 1, "volcano"),
      // Front-center: 伊予之二名島 (四国)
      ...buildMiniIsland(7, 8, 1, 1, "flowers"),
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 4.5,
        y: 6.1,
        z: 1,
        facing: "se",
        happy: true,
        emote: { kind: "spark", afterRatio: 0.1, alternateWith: "heart" },
      },
      {
        sprite: "izanami",
        x: 5.7,
        y: 6.1,
        z: 1,
        facing: "sw",
        happy: true,
      },
    ],
    effects: [
      { type: "floating_cloud", x: 18, y: 12, scale: 0.8, drift: 3 },
      { type: "floating_cloud", x: 182, y: 14, scale: 0.8, drift: 3 },
    ],
  },
};
