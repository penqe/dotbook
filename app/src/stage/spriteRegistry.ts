/**
 * Single Source of Truth mapping content entity IDs (`entities.yaml`) to
 * 16x24 isometric stage sprites (`ISO_SPRITES`), aggregated from registered
 * per-book stage plugins (`books/registry.ts`).
 */

import { ENTITY_TO_SPRITE, SPRITE_TO_ENTITY } from "./books/registry";

export { ENTITY_TO_SPRITE, SPRITE_TO_ENTITY };

export function resolveSpriteForEntity(entityId: string): string | undefined {
  return ENTITY_TO_SPRITE[entityId];
}

export function resolveEntityForSprite(spriteId: string): string | undefined {
  return SPRITE_TO_ENTITY[spriteId];
}
