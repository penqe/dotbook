import type { BlockStage } from "@dotbook/core";
import type { SpriteSet } from "../spriteTypes";
import type { SpecimenSpec } from "../specimens/primitives";
import { karamazovPlugin } from "./karamazov";
import { kojikiPlugin } from "./kojiki";
import type { BookStagePlugin } from "./types";

/**
 * Central book stage plugin registry.
 * Adding a 3rd+ title only requires registering its BookStagePlugin here.
 */
export const BOOK_STAGE_PLUGINS: BookStagePlugin[] = [];

export const STAGE_REGISTRY: Record<string, BlockStage> = {};
export const ISO_SPRITES: Record<string, SpriteSet> = {};
export const ENTITY_TO_SPRITE: Record<string, string> = {};
export const SPRITE_TO_ENTITY: Record<string, string> = {};
export const ENTITY_SPECIMENS: Record<string, SpecimenSpec> = {};

export function registerBookStagePlugin(plugin: BookStagePlugin) {
  BOOK_STAGE_PLUGINS.push(plugin);
  Object.assign(STAGE_REGISTRY, plugin.stages);
  if (plugin.sprites) {
    Object.assign(ISO_SPRITES, plugin.sprites);
  }
  if (plugin.entityToSprite) {
    Object.assign(ENTITY_TO_SPRITE, plugin.entityToSprite);
    for (const [entityId, spriteId] of Object.entries(plugin.entityToSprite)) {
      SPRITE_TO_ENTITY[spriteId] = entityId;
    }
  }
  if (plugin.specimens) {
    Object.assign(ENTITY_SPECIMENS, plugin.specimens);
  }
}

// Built-in titles
registerBookStagePlugin(kojikiPlugin);
registerBookStagePlugin(karamazovPlugin);

export function getDefaultFallbackStage(): BlockStage {
  return (
    STAGE_REGISTRY["kuniumi-01"] ??
    Object.values(STAGE_REGISTRY)[0]
  );
}
