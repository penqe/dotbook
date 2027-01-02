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
  "wood_wall",
  "bridge_rail",
  "cobble",
  "carpet_red",
  "plaster_wall",
  "brick_wall",
  "window_lit",
  "roof_vermilion",
  "roof_thatch",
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

export const StageEmoteKindSchema = z.enum([
  "!",
  "?",
  "heart",
  "spark",
  "...",
  "sweat",
  "tear",
]);
export type StageEmoteKind = z.infer<typeof StageEmoteKindSchema>;

export const ActorPoseSchema = z.enum([
  "idle",
  "walk",
  "happy",
  "raise",
  "bow",
  "shock",
  "grief",
]);
export type ActorPose = z.infer<typeof ActorPoseSchema>;

export const ActorCarrySchema = z.enum(["spear", "baby"]);
export type ActorCarry = z.infer<typeof ActorCarrySchema>;

export const BlockPlacementSchema = z.object({
  x: z.number().int(),
  y: z.number().int(),
  z: z.number().int().min(0),
  block: BlockIdSchema,
  variant: z.number().int().min(0).max(3).optional(),
  /** Optional explicit wipe phase ("ground" -> "structure"). Auto-inferred if omitted. */
  phase: z.enum(["ground", "structure"]).optional(),
  /**
   * Optional story-synchronized appearance time (in post-buildup loopMs).
   * When set, this block appears dynamically during the puppetry timeline
   * (e.g. pillar erected after deities land, or new islands rising after rituals).
   */
  appearAtMs: z.number().min(0).optional(),
  /** Rise from below water ("rise") or drop from above ("drop") when appearAtMs triggers. */
  appearMotion: z.enum(["drop", "rise"]).optional(),
});
export type BlockPlacement = z.infer<typeof BlockPlacementSchema>;

export const StageEmoteSchema = z.object({
  kind: StageEmoteKindSchema,
  afterRatio: z.number().min(0).max(1).optional(),
  untilRatio: z.number().min(0).max(1).optional(),
  alternateWith: StageEmoteKindSchema.optional(),
});
export type StageEmote = z.infer<typeof StageEmoteSchema>;

/**
 * One beat in a fine-grained puppetry timeline (Illusion City / Xak III style).
 * Positions interpolate smoothly between consecutive keyframes; stationary holds
 * play expressive poses (idle breathing, bow/nod, shock hop, raise, happy) and emotes.
 */
export const ActorKeyframeSchema = z.object({
  atMs: z.number().min(0),
  x: z.number(),
  y: z.number(),
  z: z.number().min(0).optional(),
  facing: IsoFacingSchema.optional(),
  pose: ActorPoseSchema.optional(),
  hopPx: z.number().min(0).max(8).optional(),
  emote: StageEmoteKindSchema.optional(),
  carrying: ActorCarrySchema.optional(),
  orbit: z
    .object({
      centerX: z.number(),
      centerY: z.number(),
      radius: z.number().positive(),
      clockwise: z.boolean(),
      /** Start angle index in diamond corners (0=Front, 1=Side, 2=Back, 3=Other side) */
      startCorner: z.number().min(0).max(4).default(0),
      /** Fraction of a full revolution to travel during this segment (e.g. 0.5 or 1.0) */
      turns: z.number().positive().default(1),
    })
    .optional(),
});
export type ActorKeyframe = z.infer<typeof ActorKeyframeSchema>;

export const StageActorSchema = z.object({
  sprite: z.string().min(1),
  /** Optional explicit entity ID (e.g. "person:dmitri"); inferred from spriteRegistry when omitted. */
  entityId: z.string().min(1).optional(),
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
  /** Optional multi-beat puppetry timeline (overrides simple orbit/static pose when present). */
  timeline: z.array(ActorKeyframeSchema).min(2).optional(),
});
export type StageActor = z.infer<typeof StageActorSchema>;

export const WaterReflectionPresetSchema = z.enum([
  "auto",
  "day",
  "dusk",
  "dawn",
  "moon",
]);
export type WaterReflectionPreset = z.infer<typeof WaterReflectionPresetSchema>;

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
    /** Time (loopMs) when Hiruko is placed inside the waiting reed boat. */
    boardAtMs: z.number().min(0).optional(),
    launchAtMs: z.number().min(0).optional(),
    arriveAtMs: z.number().min(0).optional(),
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
  z.object({
    type: z.literal("water_reflection"),
    /** Optional on/off toggle so presets can be disabled without removing coordinates. Defaults to true. */
    enabled: z.boolean().optional(),
    /** Horizontal position of the sun/moon light source on the horizon (0..224 px). Defaults to 112. */
    sourceX: z.number().min(0).max(224).optional(),
    /** Color grading preset ("auto" derives day/dusk/dawn/moon from stage.backdrop). Defaults to "auto". */
    preset: WaterReflectionPresetSchema.optional(),
    /** Horizon waterline Y coordinate where the shimmer path begins. Auto-inferred from backdrop if omitted. */
    horizonY: z.number().min(0).max(120).optional(),
    /** Lower Y bound where the shimmer path fades out. Defaults to stage bottom (128). */
    endY: z.number().min(8).max(128).optional(),
    /** Width and sparkle intensity scale (0.4..1.6). Defaults to 1. */
    intensity: z.number().min(0.4).max(1.6).optional(),
    /** Render a subtle horizon sun/moon glow above the waterline. Defaults to true. */
    horizonGlow: z.boolean().optional(),
  }),
]);
export type StageEffect = z.infer<typeof StageEffectSchema>;

/** Time-coded dramatic stage cues synchronized with actor timelines. */
export const StageCueSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("screen_shake"),
    startMs: z.number().min(0),
    endMs: z.number().min(0),
    amplitude: z.number().min(1).max(3).default(1),
  }),
  z.object({
    type: z.literal("splash"),
    startMs: z.number().min(0),
    endMs: z.number().min(0),
    x: z.number(),
    y: z.number(),
    z: z.number().default(0),
  }),
  z.object({
    type: z.literal("dust"),
    startMs: z.number().min(0),
    endMs: z.number().min(0),
    x: z.number(),
    y: z.number(),
    z: z.number().default(1),
  }),
  z.object({
    type: z.literal("sparkle_burst"),
    startMs: z.number().min(0),
    endMs: z.number().min(0),
    x: z.number(),
    y: z.number(),
    z: z.number().default(1),
  }),
  z.object({
    type: z.literal("primordial_drift"),
    centerX: z.number(),
    centerY: z.number(),
    z: z.number().default(0),
    coagulateStartMs: z.number().min(0),
    coagulateEndMs: z.number().min(0),
  }),
  z.object({
    type: z.literal("spear_drama"),
    fromX: z.number(),
    fromY: z.number(),
    fromZ: z.number(),
    targetX: z.number(),
    targetY: z.number(),
    targetZ: z.number().default(0),
    aimStartMs: z.number().min(0),
    stirStartMs: z.number().min(0),
    liftStartMs: z.number().min(0),
    endMs: z.number().min(0),
  }),
  z.object({
    type: z.literal("birds"),
    count: z.number().int().min(1).max(5).default(2),
    yBand: z.number().min(6).max(48).default(18),
  }),
]);
export type StageCue = z.infer<typeof StageCueSchema>;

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
  /** Duration of one full post-buildup dramatic puppetry sequence loop in ms. Defaults to 9600ms. */
  durationMs: z.number().int().min(2000).max(30000).optional(),
  /** Optional vertical drop shadow offset (px) for floating structures with no z=0 piers. */
  floatingShadowOffsetY: z.number().int().min(0).max(40).optional(),
  blocks: z.array(BlockPlacementSchema).min(1),
  actors: z.array(StageActorSchema).default([]),
  effects: z.array(StageEffectSchema).default([]),
  cues: z.array(StageCueSchema).default([]),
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
