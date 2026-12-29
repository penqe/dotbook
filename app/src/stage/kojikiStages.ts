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

  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      if (Math.abs(dx) === radius && Math.abs(dy) === radius) continue;
      blocks.push({ x: cx + dx, y: cy + dy, z: 0, block: "sand" });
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
        block: feature === "flowers" && isCenter ? "grass_flower" : "grass",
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
 * `BlockStage` data with Illusion City / Xak III-inspired multi-beat timelines.
 */
export const KOJIKI_STAGES: Record<string, BlockStage> = {
  // ---------------------------------------------------------------------------
  // Scene 1: 天の浮橋で、こおろこおろ
  // Walk onto floating bridge -> exchange nod -> plunge jeweled spear -> stir vortex -> lift salt drop!
  // ---------------------------------------------------------------------------
  "kuniumi-01": {
    id: "kuniumi-01",
    backdrop: "ocean_day",
    originX: 124,
    originY: 20,
    buildupMs: 920,
    durationMs: 10000,
    floatingShadowOffsetY: 16,
    blocks: [
      ...fillBlockBox(2, -13, 4, 21, 1, "wood_plank", (_x, y) => Math.abs(y) % 2),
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
        timeline: [
          { atMs: 0, x: 3, y: 0.8, facing: "sw", pose: "walk" },
          { atMs: 1600, x: 3, y: 3.2, facing: "sw", pose: "idle" },
          { atMs: 2000, x: 3, y: 3.2, facing: "sw", pose: "bow", emote: "!" },
          { atMs: 2700, x: 3, y: 3.2, facing: "se", pose: "idle" },
          { atMs: 3600, x: 3, y: 3.2, facing: "se", pose: "shock", hopPx: 3, emote: "!" },
          { atMs: 4400, x: 3, y: 3.2, facing: "se", pose: "idle" },
          { atMs: 7200, x: 3, y: 3.2, facing: "se", pose: "happy", emote: "spark" },
          { atMs: 9300, x: 3, y: 3.2, facing: "sw", pose: "idle" },
          { atMs: 10000, x: 3, y: 3.2, facing: "sw", pose: "idle" },
        ],
      },
      {
        sprite: "izanagi",
        x: 3,
        y: 5.4,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 3, y: 3.0, facing: "sw", pose: "walk" },
          { atMs: 1600, x: 3, y: 5.4, facing: "ne", pose: "idle" },
          { atMs: 2100, x: 3, y: 5.4, facing: "ne", pose: "bow" },
          { atMs: 2700, x: 3, y: 5.4, facing: "se", pose: "raise" },
          { atMs: 3500, x: 3, y: 5.4, facing: "se", pose: "idle" },
          { atMs: 7000, x: 3, y: 5.4, facing: "se", pose: "raise", emote: "spark" },
          { atMs: 8000, x: 3, y: 5.4, facing: "se", pose: "happy" },
          { atMs: 9300, x: 3, y: 5.4, facing: "ne", pose: "idle" },
          { atMs: 10000, x: 3, y: 5.4, facing: "ne", pose: "idle" },
        ],
      },
    ],
    effects: [{ type: "floating_cloud", x: 34, y: 18, scale: 1, drift: 4 }],
    cues: [
      { type: "birds", count: 2, yBand: 14 },
      {
        type: "spear_drama",
        fromX: 3.3,
        fromY: 5.4,
        fromZ: 1,
        targetX: 8.6,
        targetY: 6.2,
        targetZ: 0,
        aimStartMs: 2700,
        stirStartMs: 3500,
        liftStartMs: 7000,
        endMs: 9500,
      },
      { type: "screen_shake", startMs: 3450, endMs: 3680, amplitude: 1 },
      { type: "splash", startMs: 3450, endMs: 4100, x: 8.6, y: 6.2, z: 0 },
      { type: "splash", startMs: 5300, endMs: 5900, x: 8.6, y: 6.2, z: 0 },
      { type: "sparkle_burst", startMs: 7300, endMs: 8800, x: 3, y: 4.3, z: 1 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 2: しずくがぽとり、オノゴロ島
  // Radial island growth from salt drops -> land with dust -> bow -> orbit pillar -> meet!
  // ---------------------------------------------------------------------------
  "kuniumi-02": {
    id: "kuniumi-02",
    backdrop: "ocean_day",
    originX: 112,
    originY: 26,
    buildupMs: 1700,
    buildupStyle: "center_out",
    durationMs: 10400,
    blocks: [
      ...buildIslandPad(5, 5, 4, [
        [3, 4],
        [7, 4],
        [3, 7],
        [7, 7],
      ]),
      ...fillBlockBox(5, 2, 6, 2, 2, "plaster_wall"),
      ...fillBlockBox(5, 2, 6, 2, 3, "roof_vermilion"),
      { x: 5, y: 2, z: 4, block: "gold_ornament" },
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
        timeline: [
          { atMs: 0, x: 6.1, y: 6.9, facing: "nw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 900, x: 6.1, y: 6.9, facing: "ne", pose: "bow" },
          {
            atMs: 1700,
            x: 6.85,
            y: 6.85,
            pose: "walk",
            orbit: {
              centerX: 5,
              centerY: 5,
              radius: 1.85,
              clockwise: true,
              startCorner: 0,
              turns: 1,
            },
          },
          { atMs: 6500, x: 6.1, y: 6.9, facing: "se", pose: "idle" },
          { atMs: 7300, x: 6.1, y: 6.9, facing: "se", pose: "happy", emote: "spark" },
          { atMs: 9600, x: 6.1, y: 6.9, facing: "se", pose: "idle" },
          { atMs: 10400, x: 6.1, y: 6.9, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 6.9,
        y: 6.1,
        z: 1,
        facing: "sw",
        timeline: [
          { atMs: 0, x: 6.9, y: 6.1, facing: "nw", pose: "shock", hopPx: 2 },
          { atMs: 900, x: 6.9, y: 6.1, facing: "sw", pose: "bow", emote: "spark" },
          {
            atMs: 1700,
            x: 6.85,
            y: 6.85,
            pose: "walk",
            orbit: {
              centerX: 5,
              centerY: 5,
              radius: 1.85,
              clockwise: false,
              startCorner: 0,
              turns: 1,
            },
          },
          { atMs: 6500, x: 6.9, y: 6.1, facing: "sw", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 7300, x: 6.9, y: 6.1, facing: "sw", pose: "happy", emote: "heart" },
          { atMs: 9600, x: 6.9, y: 6.1, facing: "sw", pose: "idle" },
          { atMs: 10400, x: 6.9, y: 6.1, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 24, y: 15, scale: 0.9, drift: 3 },
      { type: "floating_cloud", x: 180, y: 18, scale: 0.85, drift: 3 },
      { type: "salt_drop", targetX: 5, targetY: 5, targetZ: 0 },
    ],
    cues: [
      { type: "screen_shake", startMs: 0, endMs: 220, amplitude: 1 },
      { type: "dust", startMs: 0, endMs: 550, x: 6.1, y: 6.9, z: 1 },
      { type: "dust", startMs: 0, endMs: 550, x: 6.9, y: 6.1, z: 1 },
      { type: "sparkle_burst", startMs: 7200, endMs: 8800, x: 5, y: 5, z: 3 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 3: ちょっと順番ちがったかも (夕暮れの浜辺と葦船)
  // Walk to pier -> bow & launch reed boat -> watch drift in silence (...) -> sweat/? -> look up to Takamagahara!
  // ---------------------------------------------------------------------------
  "kuniumi-03": {
    id: "kuniumi-03",
    backdrop: "ocean_dusk",
    originX: 112,
    originY: 26,
    buildupMs: 900,
    durationMs: 10400,
    blocks: [
      ...fillBlockBox(0, 2, 4, 7, 0, "sand"),
      ...fillBlockBox(0, 2, 3, 6, 1, "grass", (x, y) => (x + y) % 2),
      { x: 1, y: 4, z: 1, block: "grass_flower" },
      { x: 5, y: 5, z: 0, block: "wood_plank" },
      { x: 6, y: 5, z: 0, block: "wood_plank", variant: 1 },
      { x: 5, y: 4, z: 1, block: "bridge_rail" },
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 2.6,
        y: 4.7,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 1.6, y: 3.9, facing: "se", pose: "walk" },
          { atMs: 1600, x: 2.6, y: 4.7, facing: "se", pose: "idle" },
          { atMs: 2200, x: 2.6, y: 4.7, facing: "se", pose: "bow" },
          { atMs: 3200, x: 2.6, y: 4.7, facing: "se", pose: "idle" },
          { atMs: 5800, x: 2.6, y: 4.7, facing: "se", pose: "idle", emote: "?" },
          { atMs: 7600, x: 2.6, y: 4.7, facing: "ne", pose: "bow", emote: "!" },
          { atMs: 9200, x: 2.6, y: 4.7, facing: "ne", pose: "idle" },
          { atMs: 10400, x: 2.6, y: 4.7, facing: "ne", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 3.3,
        y: 5.6,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 2.3, y: 4.8, facing: "se", pose: "walk" },
          { atMs: 1600, x: 3.3, y: 5.6, facing: "se", pose: "bow" },
          { atMs: 2800, x: 3.3, y: 5.6, facing: "se", pose: "idle", emote: "..." },
          { atMs: 5600, x: 3.3, y: 5.6, facing: "nw", pose: "shock", hopPx: 2, emote: "sweat" },
          { atMs: 7600, x: 3.3, y: 5.6, facing: "ne", pose: "bow" },
          { atMs: 9200, x: 3.3, y: 5.6, facing: "ne", pose: "idle" },
          { atMs: 10400, x: 3.3, y: 5.6, facing: "ne", pose: "idle" },
        ],
      },
    ],
    effects: [
      {
        type: "drift_boat",
        startX: 7.0,
        startY: 5.4,
        endX: 11.6,
        endY: 10.0,
        z: 0,
        launchAtMs: 2000,
        arriveAtMs: 9600,
      },
    ],
    cues: [
      { type: "splash", startMs: 2000, endMs: 2700, x: 7.0, y: 5.4, z: 0 },
      { type: "birds", count: 2, yBand: 16 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 4: いちばんはじめの島、淡路と四国
  // Determined nod -> redo pillar orbit (Izanagi leads!) -> celebrate -> Awaji & 4-faced Shikoku sparkle!
  // ---------------------------------------------------------------------------
  "kuniumi-04": {
    id: "kuniumi-04",
    backdrop: "ocean_day",
    originX: 112,
    originY: 26,
    buildupMs: 940,
    durationMs: 10000,
    blocks: [
      ...buildMiniIsland(7, 2, 1, 1, "flowers"),
      ...buildIslandPad(4, 6, 3, [
        [2, 5],
        [6, 5],
        [3, 8],
        [5, 4],
      ]),
      ...stackBlocks(4, 6, 2, 4, "pillar_sacred"),
      { x: 4, y: 6, z: 5, block: "gold_ornament" },
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 5.1,
        y: 7.9,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 5.1, y: 7.9, facing: "ne", pose: "bow", emote: "!" },
          {
            atMs: 1200,
            x: 5.9,
            y: 7.9,
            pose: "walk",
            orbit: {
              centerX: 4,
              centerY: 6,
              radius: 1.9,
              clockwise: false,
              startCorner: 0,
              turns: 1,
            },
          },
          { atMs: 6000, x: 5.1, y: 7.9, facing: "se", pose: "raise", emote: "!" },
          { atMs: 7000, x: 5.1, y: 7.9, facing: "se", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 9200, x: 5.1, y: 7.9, facing: "se", pose: "idle" },
          { atMs: 10000, x: 5.1, y: 7.9, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 6.0,
        y: 7.0,
        z: 1,
        facing: "sw",
        timeline: [
          { atMs: 0, x: 6.0, y: 7.0, facing: "sw", pose: "bow" },
          {
            atMs: 1200,
            x: 5.9,
            y: 7.9,
            pose: "walk",
            orbit: {
              centerX: 4,
              centerY: 6,
              radius: 1.9,
              clockwise: true,
              startCorner: 0,
              turns: 1,
            },
          },
          { atMs: 6000, x: 6.0, y: 7.0, facing: "sw", pose: "bow", emote: "heart" },
          { atMs: 7000, x: 6.0, y: 7.0, facing: "sw", pose: "happy", hopPx: 2, emote: "heart" },
          { atMs: 9200, x: 6.0, y: 7.0, facing: "sw", pose: "idle" },
          { atMs: 10000, x: 6.0, y: 7.0, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 20, y: 15, scale: 0.85, drift: 3 },
      { type: "floating_cloud", x: 180, y: 18, scale: 0.85, drift: 3 },
    ],
    cues: [
      { type: "birds", count: 2, yBand: 14 },
      { type: "sparkle_burst", startMs: 6800, endMs: 8400, x: 7, y: 2, z: 1 },
      { type: "sparkle_burst", startMs: 7100, endMs: 8800, x: 4, y: 6, z: 3 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 5: 西へ南へ、島がどんどんふえる
  // Survey west & north islands -> Kyushu volcano rumble -> celebrate rapid island creation!
  // ---------------------------------------------------------------------------
  "kuniumi-05": {
    id: "kuniumi-05",
    backdrop: "ocean_day",
    originX: 112,
    originY: 22,
    buildupMs: 1020,
    durationMs: 9600,
    blocks: [
      ...buildMiniIsland(3, 1, 1, 0, "flowers"),
      ...buildMiniIsland(8, 1, 1, 0),
      ...buildMiniIsland(0, 5, 0, 1),
      ...buildMiniIsland(2, 6, 0, 0, "flowers"),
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
        timeline: [
          { atMs: 0, x: 3.9, y: 8.2, facing: "nw", pose: "raise", emote: "spark" },
          { atMs: 2400, x: 4.1, y: 8.2, facing: "ne", pose: "shock", hopPx: 2, emote: "!" },
          { atMs: 4200, x: 4.4, y: 8.2, facing: "se", pose: "walk" },
          { atMs: 5200, x: 4.4, y: 8.2, facing: "se", pose: "bow" },
          { atMs: 6400, x: 4.4, y: 8.2, facing: "se", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 8800, x: 4.1, y: 8.2, facing: "nw", pose: "walk" },
          { atMs: 9600, x: 3.9, y: 8.2, facing: "nw", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 6.1,
        y: 8.2,
        z: 1,
        facing: "sw",
        timeline: [
          { atMs: 0, x: 6.2, y: 8.2, facing: "nw", pose: "idle" },
          { atMs: 2400, x: 6.2, y: 8.2, facing: "ne", pose: "raise", emote: "spark" },
          { atMs: 4200, x: 5.8, y: 8.2, facing: "sw", pose: "walk" },
          { atMs: 5200, x: 5.8, y: 8.2, facing: "sw", pose: "bow", emote: "heart" },
          { atMs: 6400, x: 5.8, y: 8.2, facing: "sw", pose: "happy", hopPx: 2 },
          { atMs: 8800, x: 6.1, y: 8.2, facing: "nw", pose: "walk" },
          { atMs: 9600, x: 6.2, y: 8.2, facing: "nw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 18, y: 12, scale: 0.85, drift: 3 },
      { type: "floating_cloud", x: 178, y: 14, scale: 0.85, drift: 3 },
    ],
    cues: [
      { type: "birds", count: 2, yBand: 12 },
      { type: "sparkle_burst", startMs: 400, endMs: 1800, x: 2, y: 6, z: 1 },
      { type: "screen_shake", startMs: 2400, endMs: 2660, amplitude: 1 },
      { type: "sparkle_burst", startMs: 2450, endMs: 4000, x: 5, y: 7, z: 3 },
      { type: "sparkle_burst", startMs: 6400, endMs: 8200, x: 8, y: 1, z: 1 },
    ],
  },

  // ---------------------------------------------------------------------------
  // Scene 6: おおやまと、大八島のたんじょう (朝焼けのフィナーレ)
  // Walk together to lookout -> gaze at Honshu sacred peak -> nod -> grand celebration!
  // ---------------------------------------------------------------------------
  "kuniumi-06": {
    id: "kuniumi-06",
    backdrop: "ocean_dawn",
    originX: 112,
    originY: 22,
    buildupMs: 1080,
    durationMs: 10000,
    blocks: [
      ...buildMiniIsland(2, 2, 0, 0),
      ...buildMiniIsland(7, 1, 0, 0),
      ...buildMiniIsland(0, 6, 0, 0),
      ...buildMiniIsland(2, 7, 0, 0),
      ...buildMiniIsland(7, 4, 2, 1, "volcano"),
      { x: 8, y: 4, z: 2, block: "grass_flower" },
      ...buildMiniIsland(5, 6, 1, 1, "flowers"),
      ...buildMiniIsland(3, 9, 1, 1, "volcano"),
      ...buildMiniIsland(7, 8, 1, 1, "flowers"),
    ],
    actors: [
      {
        sprite: "izanagi",
        x: 4.5,
        y: 6.1,
        z: 1,
        facing: "se",
        timeline: [
          { atMs: 0, x: 4.1, y: 6.5, facing: "ne", pose: "walk" },
          { atMs: 1800, x: 4.5, y: 6.1, facing: "ne", pose: "idle", emote: "!" },
          { atMs: 3600, x: 4.5, y: 6.1, facing: "se", pose: "bow" },
          { atMs: 5200, x: 4.5, y: 6.1, facing: "se", pose: "happy", hopPx: 2, emote: "spark" },
          { atMs: 8200, x: 4.5, y: 6.1, facing: "se", pose: "raise", emote: "heart" },
          { atMs: 10000, x: 4.5, y: 6.1, facing: "se", pose: "idle" },
        ],
      },
      {
        sprite: "izanami",
        x: 5.7,
        y: 6.1,
        z: 1,
        facing: "sw",
        timeline: [
          { atMs: 0, x: 6.0, y: 6.5, facing: "ne", pose: "walk" },
          { atMs: 1800, x: 5.7, y: 6.1, facing: "ne", pose: "idle" },
          { atMs: 3600, x: 5.7, y: 6.1, facing: "sw", pose: "bow", emote: "heart" },
          { atMs: 5200, x: 5.7, y: 6.1, facing: "sw", pose: "happy", hopPx: 2, emote: "heart" },
          { atMs: 8200, x: 5.7, y: 6.1, facing: "sw", pose: "raise", emote: "spark" },
          { atMs: 10000, x: 5.7, y: 6.1, facing: "sw", pose: "idle" },
        ],
      },
    ],
    effects: [
      { type: "floating_cloud", x: 18, y: 12, scale: 0.8, drift: 3 },
      { type: "floating_cloud", x: 182, y: 14, scale: 0.8, drift: 3 },
    ],
    cues: [
      { type: "birds", count: 3, yBand: 13 },
      { type: "sparkle_burst", startMs: 2000, endMs: 3800, x: 7, y: 4, z: 2 },
      { type: "sparkle_burst", startMs: 5400, endMs: 7400, x: 5, y: 6, z: 2 },
      { type: "sparkle_burst", startMs: 7600, endMs: 9600, x: 3, y: 9, z: 2 },
    ],
  },
};
