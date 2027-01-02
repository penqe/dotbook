import type { BlockPlacement } from "@dotbook/core";

/** Pure helper to generate rectangular prisms of blocks for concise diorama authoring. */
export function fillBlockBox(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  z: number,
  block: BlockPlacement["block"],
  variantFn?: (x: number, y: number) => number,
  extra?: Partial<Pick<BlockPlacement, "phase" | "appearAtMs" | "appearMotion">>,
): BlockPlacement[] {
  const out: BlockPlacement[] = [];
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      out.push({
        x,
        y,
        z,
        block,
        variant: variantFn ? variantFn(x, y) : undefined,
        ...extra,
      });
    }
  }
  return out;
}

/** Pure helper to stack a vertical pillar of blocks from z0..z1. */
export function stackBlocks(
  x: number,
  y: number,
  z0: number,
  z1: number,
  block: BlockPlacement["block"],
  extra?: Partial<Pick<BlockPlacement, "phase" | "appearAtMs" | "appearMotion">>,
): BlockPlacement[] {
  const out: BlockPlacement[] = [];
  for (let z = z0; z <= z1; z++) {
    out.push({ x, y, z, block, ...extra });
  }
  return out;
}
