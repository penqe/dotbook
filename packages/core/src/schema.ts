import { z } from "zod";
import { BlockStageSchema } from "./stage-schema.js";

/**
 * Series-agnostic entity roles.
 * An entity in Kojiki can be both a place and a deity (e.g. islands born as gods),
 * so `roles` is a non-empty array rather than a single enum.
 */
export const EntityRoleSchema = z.enum([
  "deity",
  "person",
  "place",
  "item",
  "concept",
  "creature",
]);
export type EntityRole = z.infer<typeof EntityRoleSchema>;

/**
 * Progressive disclosure stage for an entity.
 * Allows an entity's title, quip, and description to evolve across scenes/chapters
 * without breaking single-chapter slices.
 */
export const EntityStageSchema = z.object({
  unlock_at: z.string().min(1),
  title: z.string().min(1),
  quip: z.string().min(1),
  description: z.string().min(1),
});
export type EntityStage = z.infer<typeof EntityStageSchema>;

/**
 * Sub-aspects or multi-faced manifestations (e.g. Iyo-no-futana's four faces,
 * or synchronous alternative identities).
 */
export const EntityAspectSchema = z.object({
  name: z.string().min(1),
  reading: z.string().optional(),
  note: z.string().min(1),
});
export type EntityAspect = z.infer<typeof EntityAspectSchema>;

export const EntitySchema = z.object({
  id: z.string().regex(/^[a-z]+:[a-z0-9-]+$/, "Entity ID must follow '<prefix>:<slug>'"),
  name: z.string().min(1),
  reading: z.string().optional(),
  roles: z.array(EntityRoleSchema).min(1),
  aliases: z.array(z.string()).default([]),
  aspects: z.array(EntityAspectSchema).default([]),
  icon: z.string().min(1),
  color: z.string().min(1),
  stages: z.array(EntityStageSchema).min(1),
});
export type Entity = z.infer<typeof EntitySchema>;

export const EntitiesFileSchema = z.object({
  entities: z.array(EntitySchema).min(1),
});

export const RelationKindSchema = z.enum([
  "spouse_of",
  "parent_of",
  "created",
  "born_from",
  "wields",
  "located_at",
  "aspect_of",
  "rivals",
]);
export type RelationKind = z.infer<typeof RelationKindSchema>;

export const RelationSchema = z.object({
  id: z.string().min(1),
  from: z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]),
  to: z.string().min(1),
  kind: RelationKindSchema,
  label: z.string().min(1),
  unlock_at: z.string().min(1),
});
export type Relation = z.infer<typeof RelationSchema>;

export const RelationsFileSchema = z.object({
  relations: z.array(RelationSchema),
});

export const RubyNoteSchema = z.object({
  term: z.string().min(1),
  reading: z.string().optional(),
  note: z.string().min(1),
});
export type RubyNote = z.infer<typeof RubyNoteSchema>;

export const SceneArtSchema = z.object({
  src: z.string().min(1),
  alt: z.string().min(1),
  caption: z.string().min(1),
  palette: z.string().optional(),
  choreography: z.string().optional(),
  /** Explicit entity IDs that should appear as actors on this scene's BitmapView stage. */
  cast: z.array(z.string().min(1)).optional(),
  /** Optional setting entity ID (place:...) grounding the stage backdrop/location. */
  setting: z.string().min(1).optional(),
  stage: BlockStageSchema.optional(),
});
export type SceneArt = z.infer<typeof SceneArtSchema>;

export const LowerTierKindSchema = z.enum([
  "parallel",
  "commentary",
  "off",
]);
export type LowerTierKind = z.infer<typeof LowerTierKindSchema>;

export const LowerTierSourceSchema = z.enum([
  "original_reading",
  "original",
  "commentary",
  "none",
]);
export type LowerTierSource = z.infer<typeof LowerTierSourceSchema>;

export const LowerTierStyleSchema = z.enum(["classic", "note", "modern"]);
export type LowerTierStyle = z.infer<typeof LowerTierStyleSchema>;

export const LowerTierModeOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().optional(),
  kind: LowerTierKindSchema,
  /** Scene field to render; inferred from kind/id when omitted. */
  source: LowerTierSourceSchema.optional(),
  /** Optional custom key inside scene.lower_texts. */
  track_key: z.string().optional(),
  /** Typography preset for the lower tier. */
  style: LowerTierStyleSchema.optional(),
});
export type LowerTierModeOption = z.infer<typeof LowerTierModeOptionSchema>;

export const LowerTierConfigSchema = z.object({
  /** Heading shown in reader/menu settings, e.g. "古事記（下段）の表示" or "下段テキスト表示". */
  label: z.string().min(1),
  /** Default mode ID (must match one of modes[].id). */
  default_mode: z.string().min(1),
  /** Modes available for this book. */
  modes: z.array(LowerTierModeOptionSchema).min(1),
});
export type LowerTierConfig = z.infer<typeof LowerTierConfigSchema>;

export const SceneSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(1),
  art: SceneArtSchema,
  modern: z.string().min(1),
  original: z.string().optional(),
  original_reading: z.string().optional(),
  commentary: z.string().optional(),
  lower_texts: z.record(z.string(), z.string()).optional(),
  ruby_notes: z.array(RubyNoteSchema).default([]),
});
export type Scene = z.infer<typeof SceneSchema>;

export const ChapterSchema = z.object({
  chapter_id: z.string().min(1),
  number: z.number().int().positive(),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  estimated_minutes: z.number().int().positive(),
  scenes: z.array(SceneSchema).min(1),
});
export type Chapter = z.infer<typeof ChapterSchema>;

export const MapThemeSchema = z.enum([
  "archipelago",
  "snow_town",
  "parchment",
  "forest_realm",
]);
export type MapTheme = z.infer<typeof MapThemeSchema>;

export const MapFogStyleSchema = z.enum(["cloud", "snow_mist", "ink_fog"]);
export type MapFogStyle = z.infer<typeof MapFogStyleSchema>;

export const MapTileKindSchema = z.enum([
  // Base / backdrop tiles
  "sky",
  "sea",
  "snow_ground",
  "cobble",
  "road",
  "river",
  "river_frozen",
  "meadow",
  "forest_bg",
  "parchment",
  // Discoverable / landmark footprint tiles
  "island",
  "celestial",
  "building",
  "mansion",
  "monastery",
  "tavern",
  "square",
  "bridge",
  "shrine",
  "mountain",
  "forest",
]);
export type MapTileKind = z.infer<typeof MapTileKindSchema>;

export const MapTerrainZoneSchema = z.object({
  tile: MapTileKindSchema,
  /** Inclusive tile bounds [x1, y1, x2, y2]. */
  rect: z.tuple([
    z.number().int().min(0),
    z.number().int().min(0),
    z.number().int().min(0),
    z.number().int().min(0),
  ]),
  /** Draw an 8-bit dashed divider along the bottom edge of this zone. */
  divider_bottom: z.boolean().optional(),
});
export type MapTerrainZone = z.infer<typeof MapTerrainZoneSchema>;

export const MapBackdropLayerSchema = z.object({
  tile: MapTileKindSchema,
  tiles: z.array(z.tuple([z.number().int().min(0), z.number().int().min(0)])),
});
export type MapBackdropLayer = z.infer<typeof MapBackdropLayerSchema>;

export const MapGridConfigSchema = z.object({
  cols: z.number().int().positive().default(30),
  rows: z.number().int().positive().default(22),
  tile_size: z.number().int().positive().default(8),
  base_tile: MapTileKindSchema.optional(),
  zones: z.array(MapTerrainZoneSchema).default([]),
  layers: z.array(MapBackdropLayerSchema).default([]),
});
export type MapGridConfig = z.infer<typeof MapGridConfigSchema>;

export const MapRealmSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  y_band: z.tuple([z.number(), z.number()]),
});
export type MapRealm = z.infer<typeof MapRealmSchema>;

export const MapPinSchema = z.object({
  entity_id: z.string().min(1),
  realm: z.string().min(1),
  x: z.number().min(0).max(1000),
  y: z.number().min(0).max(1000),
  /** Optional explicit tile-grid center [gx, gy]. Auto-derived from x/y if omitted. */
  grid_pos: z.tuple([z.number().min(0), z.number().min(0)]).optional(),
  /** Short label shown on unlocked map hotspots (falls back to modern_name or entity.name). */
  label: z.string().min(1).optional(),
  modern_name: z.string().optional(),
  unlock_at: z.string().min(1),
  shape: z
    .enum([
      "island",
      "star",
      "shrine",
      "pillar",
      "building",
      "monastery",
      "tavern",
      "square",
      "bridge",
    ])
    .default("island"),
  /** 8x8 tile footprints revealed when this entity is collected. */
  tiles: z
    .array(z.tuple([z.number().int().min(0), z.number().int().min(0)]))
    .optional(),
  /** Tile brush used to draw revealed footprint tiles. */
  tile_kind: MapTileKindSchema.optional(),
});
export type MapPin = z.infer<typeof MapPinSchema>;

export const MapCoordsSchema = z.object({
  map_id: z.string().min(1),
  title: z.string().min(1),
  theme: MapThemeSchema.default("archipelago"),
  fog_style: MapFogStyleSchema.optional(),
  caption: z.string().optional(),
  width: z.number().positive(),
  height: z.number().positive(),
  grid: MapGridConfigSchema.optional(),
  realms: z.array(MapRealmSchema).min(1),
  pins: z.array(MapPinSchema),
});
export type MapCoords = z.infer<typeof MapCoordsSchema>;

export const GraphNodePositionSchema = z.object({
  x: z.number(),
  y: z.number(),
});
export type GraphNodePosition = z.infer<typeof GraphNodePositionSchema>;

export const GraphBandSchema = z.object({
  x: z.number().default(12),
  y: z.number(),
  width: z.number().positive().default(496),
  height: z.number().positive(),
  fill: z.string().min(1),
  label: z.string().min(1),
  label_color: z.string().min(1),
  label_x: z.number().optional(),
  label_y: z.number().optional(),
});
export type GraphBand = z.infer<typeof GraphBandSchema>;

export const GraphLayoutSchema = z.object({
  width: z.number().positive().default(520),
  height: z.number().positive(),
  bands: z.array(GraphBandSchema).default([]),
  nodes: z.record(z.string().min(1), GraphNodePositionSchema),
});
export type GraphLayout = z.infer<typeof GraphLayoutSchema>;

export const BookMetaSchema = z.object({
  book_id: z.string().min(1),
  series: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  tagline: z.string().min(1),
  author: z.string().optional(),
  era: z.string().optional(),
  accent_color: z.string().optional(),
  order: z.number().int().optional(),
  lower_tier: LowerTierConfigSchema.optional(),
  chapters: z.array(z.string().min(1)).min(1),
});
export type BookMeta = z.infer<typeof BookMetaSchema>;

export interface CompiledBookMeta extends Omit<BookMeta, "lower_tier"> {
  lower_tier: LowerTierConfig;
}

export interface TextToken {
  type: "text";
  value: string;
}

export interface KentenToken {
  type: "kenten";
  surface: string;
  entityId: string;
}

export type InlineToken = TextToken | KentenToken;

export interface CompiledScene extends Scene {
  modernTokens: InlineToken[];
  originalTokens?: InlineToken[];
  readingTokens?: InlineToken[];
  commentaryTokens?: InlineToken[];
  lowerTextTokens?: Record<string, InlineToken[]>;
  entityIds: string[];
}

export interface CompiledChapter extends Omit<Chapter, "scenes"> {
  scenes: CompiledScene[];
  collectibleEntityIds: string[];
}

export interface CompiledBook {
  meta: CompiledBookMeta;
  chapters: CompiledChapter[];
  entities: Record<string, Entity>;
  entityOrder: string[];
  relations: Relation[];
  graphLayout?: GraphLayout;
  map: MapCoords;
  collectibleEntityIds: string[];
  knownSurfaces: Record<string, string[]>;
}

export interface BookManifestChapter {
  chapter_id: string;
  number: number;
  title: string;
  subtitle: string;
  estimated_minutes: number;
  sceneCount: number;
  collectibleCount: number;
}

export interface BookManifestEntry {
  book_id: string;
  series: string;
  title: string;
  subtitle: string;
  tagline: string;
  author?: string;
  era?: string;
  accent_color?: string;
  order?: number;
  lower_tier: LowerTierConfig;
  mapTheme: MapTheme;
  mapTitle: string;
  chapterCount: number;
  totalScenes: number;
  totalCollectibles: number;
  chapters: BookManifestChapter[];
  dataFile: string;
}

export interface BookManifest {
  generatedAt: string;
  books: BookManifestEntry[];
}
