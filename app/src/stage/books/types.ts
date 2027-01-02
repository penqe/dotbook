import type { BlockStage } from "@dotbook/core";
import type { SpriteSet } from "../spriteTypes";
import type { SpecimenSpec } from "../specimens/primitives";

/**
 * Self-contained visual/stage registration unit for a single dotbook title.
 * Adding a new book only requires defining its BookStagePlugin and registering
 * it once in `books/registry.ts` (zero edits to core renderers or registries).
 */
export interface BookStagePlugin {
  bookId: string;
  stages: Record<string, BlockStage>;
  sprites?: Record<string, SpriteSet>;
  entityToSprite?: Record<string, string>;
  specimens?: Record<string, SpecimenSpec>;
}
