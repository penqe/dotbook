// Facade re-exporting strict 16x24px isometric SD sprite types, 512-color palette,
// and all book-registered sprites from the central book plugin registry.

export {
  ISO_SPRITE_PALETTE,
  type IsoFacing,
  type SpriteKey,
  type SpriteSet,
} from "./spriteTypes";
export { ISO_SPRITES } from "./books/registry";
