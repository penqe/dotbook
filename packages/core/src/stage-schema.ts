import { z } from "zod";

/**
 * Series-agnostic 3D isometric diorama block catalog IDs.
 * Every block lives on a unified integer (x, y, z) voxel grid and renders in
 * the strict 512-color (RGB 8-step) 2:1 isometric palette, making scenes directly
 * exportable as physical block-toy BOMs / layer assembly blueprints.
 */
export const BlockIdSchema = z.enum([
  // Nature & terrain
  "water",
  "water_shallow",
  "sand",
  "grass",
  "grass_flower",
  "forest",
  "rock",
  "snow",
  "ice",
  "cloud",
  "lava",

  // Architecture, street & interior (Kojiki, Karamazov, and future series)
  "wood_plank",
  "wood_dark",
  "wood_post",
  "bridge_rail",
  "cobble",
  "carpet_red",
  "plaster_wall",
  "brick_wall",
  "window_lit",
  "roof_vermilion",
  "roof_slate",
  "roof_onion",
  "gold_ornament",
  "pillar_sacred",
  "hearth",
  "bookshelf",
  "table_wood",
  "icon_stand",
  "candle",
]);
export type BlockId = z.infer<typeof BlockIdSchema>;

export const BackdropMoodSchema = z.enum([
  "ocean_day",
  "ocean_dusk",
  "ocean_dawn",
  "snow_night",
  "interior_warm",
  "sky_cloud",
]);
export type BackdropMood = z.infer<typeof BackdropMoodSchema>;

export const IsoFacingSchema = z.enum(["se", "sw", "ne", "nw"]);
export type StageFacing = z.infer<typeof IsoFacingSchema>;

export const StageEmoteKindSchema = z.enum(["!", "?", "heart", "spark"]);
export type StageEmoteKind = z.infer<typeof StageEmoteKindSchema>;

export const BlockPlacementSchema = z.object({
  x: z.number().int(),
  y: z.number().int(),
  z: z.number().int().min(0),
  block: BlockIdSchema,
  variant: z.number().int().min(0).max(3).optional(),
});
export type BlockPlacement = z.infer<typeof BlockPlacementSchema>;

export const StageEmoteSchema = z.object({
  kind: StageEmoteKindSchema,
  afterRatio: z.number().min(0).max(1).optional(),
  untilRatio: z.number().min(0).max(1).optional(),
  alternateWith: StageEmoteKindSchema.optional(),
});
export type StageEmote = z.infer<typeof StageEmoteSchema>;

export const StageActorSchema = z.object({
  sprite: z.string().min(1),
  x: z.number(),
  y: z.number(),
  z: z.number().min(0),
  facing: IsoFacingSchema.default("se"),
  happy: z.boolean().optional(),
  happyAfterRatio: z.number().min(0).max(1).optional(),
  turnFacingAfterRatio: z
    .object({
      ratio: z.number().min(0).max(1),
      facing: IsoFacingSchema,
    })
    .optional(),
  orbit: z
    .object({
      centerX: z.number(),
      centerY: z.number(),
      radius: z.number().positive(),
      clockwise: z.boolean(),
      meetRatio: z.number().min(0.1).max(1).default(0.74),
      meetX: z.number(),
      meetY: z.number(),
      meetFacing: IsoFacingSchema,
    })
    .optional(),
  emote: StageEmoteSchema.optional(),
});
export type StageActor = z.infer<typeof StageActorSchema>;

export const StageEffectSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("vortex_spear"),
    fromX: z.number(),
    fromY: z.number(),
    fromZ: z.number(),
    targetX: z.number(),
    targetY: z.number(),
    targetZ: z.number().default(0),
  }),
  z.object({
    type: z.literal("salt_drop"),
    targetX: z.number(),
    targetY: z.number(),
    targetZ: z.number(),
  }),
  z.object({
    type: z.literal("drift_boat"),
    startX: z.number(),
    startY: z.number(),
    endX: z.number(),
    endY: z.number(),
    z: z.number().default(0),
  }),
  z.object({
    type: z.literal("floating_cloud"),
    x: z.number(),
    y: z.number(),
    scale: z.number().positive().default(1),
    drift: z.number().default(0),
  }),
  z.object({
    type: z.literal("snowfall"),
    density: z.number().int().min(4).max(40).default(18),
  }),
]);
export type StageEffect = z.infer<typeof StageEffectSchema>;

export const BuildupStyleSchema = z.enum(["back_to_front", "center_out"]);
export type BuildupStyle = z.infer<typeof BuildupStyleSchema>;

export const BlockStageSchema = z.object({
  id: z.string().min(1),
  backdrop: BackdropMoodSchema.default("ocean_day"),
  /** Logical canvas projection origin for grid (0, 0, 0). Defaults to (112, 26). */
  originX: z.number().optional(),
  originY: z.number().optional(),
  /** Duration of the diorama buildup wipe in ms. Defaults to 920ms. */
  buildupMs: z.number().int().min(0).max(4000).optional(),
  /** Buildup wave pattern: back_to_front (default wipe) or center_out (radial growth). */
  buildupStyle: BuildupStyleSchema.optional(),
  /** Optional vertical drop shadow offset (px) for floating structures with no z=0 piers. */
  floatingShadowOffsetY: z.number().int().min(0).max(40).optional(),
  blocks: z.array(BlockPlacementSchema).min(1),
  actors: z.array(StageActorSchema).default([]),
  effects: z.array(StageEffectSchema).default([]),
});
export type BlockStage = z.infer<typeof BlockStageSchema>;

export interface StageBomSummary {
  stageId: string;
  totalBlocks: number;
  maxLayerZ: number;
  countsByBlock: Partial<Record<BlockId, number>>;
  layers: Array<{
    z: number;
    blocks: BlockPlacement[];
  }>;
}

/**
 * Pure-data Bill of Materials (BOM) & layer slicer for a BlockStage.
 * Keeps stage definitions ready for future physical block-toy manuals / merchandise.
 */
export function summarizeStageBom(stage: BlockStage): StageBomSummary {
  const countsByBlock: Partial<Record<BlockId, number>> = {};
  const byLayer = new Map<number, BlockPlacement[]>();
  let maxLayerZ = 0;

  for (const b of stage.blocks) {
    countsByBlock[b.block] = (countsByBlock[b.block] ?? 0) + 1;
    if (b.z > maxLayerZ) maxLayerZ = b.z;
    const list = byLayer.get(b.z) ?? [];
    list.push(b);
    byLayer.set(b.z, list);
  }

  const layers = Array.from(byLayer.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([z, blocks]) => ({
      z,
      blocks: [...blocks].sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x),
    }));

  return {
    stageId: stage.id,
    totalBlocks: stage.blocks.length,
    maxLayerZ,
    countsByBlock,
    layers,
  };
}
