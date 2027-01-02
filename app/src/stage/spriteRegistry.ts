/**
 * Single Source of Truth mapping content entity IDs (`entities.yaml`) to
 * 16x24 isometric stage sprites (`ISO_SPRITES`).
 *
 * Shared by:
 * - BitmapView stage actors & consistency verification
 * - LORE EntityDex & AcquireModal miniature diorama specimens
 */
export const ENTITY_TO_SPRITE: Readonly<Record<string, string>> = {
  // Kojiki
  "deity:izanagi": "izanagi",
  "deity:izanami": "izanami",

  // The Brothers Karamazov
  "person:fyodor": "fyodor",
  "person:dmitri": "dmitri",
  "person:ivan": "ivan",
  "person:alexey": "alyosha",
  "person:zosima": "zosima",
  "person:grushenka": "grushenka",
  "person:katerina": "katerina",
  "person:smerdyakov": "smerdyakov",
};

/** Reverse lookup from stage sprite ID to content entity ID. */
export const SPRITE_TO_ENTITY: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(ENTITY_TO_SPRITE).map(([entityId, spriteId]) => [
    spriteId,
    entityId,
  ]),
);

export function resolveSpriteForEntity(entityId: string): string | undefined {
  return ENTITY_TO_SPRITE[entityId];
}

export function resolveEntityForSprite(spriteId: string): string | undefined {
  return SPRITE_TO_ENTITY[spriteId];
}
