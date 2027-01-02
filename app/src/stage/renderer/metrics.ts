import { px } from "../isoPrimitives";

export const STAGE_W = 224;
export const STAGE_H = 128;
export const TILE_SIZE = 8;
export const COLS = STAGE_W / TILE_SIZE; // 28
export const ROWS = STAGE_H / TILE_SIZE; // 16

/** Unified 2:1 isometric voxel unit metrics (strictly integer pixels). */
export const ISO_RX = 8;
export const ISO_RY = 4;
export const LAYER_Z_PX = 6;
export const DEFAULT_BUILDUP_MS = 960;
export const DEFAULT_DURATION_MS = 10400;

export const DROP_DURATION_MS = 140;
export const DROP_HEIGHT_PX = 18;
export const APPEAR_DURATION_MS = 220;
export const SPEAR_FIXED_LEN = 46;

export function projectIso(
  gx: number,
  gy: number,
  gz: number,
  originX: number,
  originY: number,
): { sx: number; sy: number } {
  return {
    sx: originX + (gx - gy) * ISO_RX,
    sy: originY + (gx + gy) * ISO_RY - gz * LAYER_Z_PX,
  };
}

export function drawIsoRipple(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
) {
  const steps = Math.max(16, Math.round(rx * 4));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * rx);
    const y = Math.round(cy + Math.sin(a) * ry);
    px(ctx, x, y, 1, 1, color);
  }
}

export function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1,
) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  for (let guard = 0; guard < 256; guard++) {
    px(ctx, ix0, iy0, thickness, thickness, color);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}
