/**
 * dotbook 8-bit 2:1 Isometric Diorama Block Stage Engine
 * - Logical resolution: 224x128 px
 * - Strict 512-color palette (RGB 8 discrete levels 0..7)
 * - Unified 3D voxel grid (x, y, z) with back-to-front diorama buildup wipe
 */

import type { BlockStage } from "@dotbook/core";
import { c512 } from "./blockCatalog";
import {
  COLS,
  DEFAULT_BUILDUP_MS,
  renderBlockStageFrame,
  ROWS,
  STAGE_H,
  STAGE_W,
  TILE_SIZE,
} from "./blockRenderer";
import {
  getDefaultFallbackStage,
  registerBookStagePlugin,
  STAGE_REGISTRY,
} from "./books/registry";
import type { BookStagePlugin } from "./books/types";

export {
  c512,
  COLS,
  DEFAULT_BUILDUP_MS,
  registerBookStagePlugin,
  renderBlockStageFrame,
  ROWS,
  STAGE_H,
  STAGE_W,
  TILE_SIZE,
  type BookStagePlugin,
};

/** Registers additional series stages at runtime or during bundle init. */
export function registerStages(stages: Record<string, BlockStage>) {
  Object.assign(STAGE_REGISTRY, stages);
}

/** Checks whether a choreography ID is registered (without falling back). */
export function hasRegisteredStage(choreography: string): boolean {
  return Object.prototype.hasOwnProperty.call(STAGE_REGISTRY, choreography);
}

/** Resolves a declarative BlockStage either from inline scene data or the registry. */
export function resolveBlockStage(
  choreography: string,
  inlineStage?: BlockStage,
): BlockStage {
  if (inlineStage) return inlineStage;
  return STAGE_REGISTRY[choreography] ?? getDefaultFallbackStage();
}

/**
 * Renders one animation frame of a scene stage at `elapsedMs`.
 * Preserves backwards compatibility with choreography string IDs while supporting
 * declarative `BlockStage` objects directly from content YAML/JSON.
 */
export function renderPuppetryFrame(
  ctx: CanvasRenderingContext2D,
  choreography: string,
  elapsedMs: number,
  inlineStage?: BlockStage,
) {
  const stage = resolveBlockStage(choreography, inlineStage);
  renderBlockStageFrame(ctx, stage, elapsedMs);
}
