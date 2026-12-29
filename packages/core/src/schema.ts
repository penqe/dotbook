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
  stage: BlockStageSchema.optional(),
});
export type SceneArt = z.infer<typeof SceneArtSchema>;

export const SceneSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(1),
  art: SceneArtSchema,
  modern: z.string().min(1),
  original: z.string().min(1),
  original_reading: z.string().optional(),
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
  modern_name: z.string().optional(),
  unlock_at: z.string().min(1),
  shape: z.enum(["island", "star", "shrine", "pillar"]).default("island"),
});
export type MapPin = z.infer<typeof MapPinSchema>;

export const MapCoordsSchema = z.object({
  map_id: z.string().min(1),
  title: z.string().min(1),
  width: z.number().positive(),
  height: z.number().positive(),
  realms: z.array(MapRealmSchema).min(1),
  pins: z.array(MapPinSchema),
});
export type MapCoords = z.infer<typeof MapCoordsSchema>;

export const BookMetaSchema = z.object({
  book_id: z.string().min(1),
  series: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  tagline: z.string().min(1),
  chapters: z.array(z.string().min(1)).min(1),
});
export type BookMeta = z.infer<typeof BookMetaSchema>;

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
  originalTokens: InlineToken[];
  readingTokens?: InlineToken[];
  entityIds: string[];
}

export interface CompiledChapter extends Omit<Chapter, "scenes"> {
  scenes: CompiledScene[];
  collectibleEntityIds: string[];
}

export interface CompiledBook {
  meta: BookMeta;
  chapters: CompiledChapter[];
  entities: Record<string, Entity>;
  entityOrder: string[];
  relations: Relation[];
  map: MapCoords;
}
