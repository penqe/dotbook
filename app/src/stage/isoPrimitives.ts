/**
 * Shared integer-pixel 2:1 isometric drawing primitives (zero anti-aliasing).
 * Reused by both BitmapView (`blockRenderer.ts`) and LORE miniature diorama
 * specimens (`specimenRenderer.ts`) so every voxel shares identical pixel geometry.
 */

export interface NeighborFlags {
  ne: boolean;
  nw: boolean;
  se: boolean;
  sw: boolean;
  above: boolean;
}

export function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Crisp integer-scanline 2:1 isometric diamond fill (zero anti-aliasing). */
export function fillIsoDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  outline?: string,
) {
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  for (let dy = -iry; dy <= iry; dy++) {
    const span = Math.round(irx * (1 - Math.abs(dy) / iry));
    px(ctx, icx - span, icy + dy, span * 2 + 1, 1, fill);
    if (outline) {
      px(ctx, icx - span, icy + dy, 1, 1, outline);
      px(ctx, icx + span, icy + dy, 1, 1, outline);
      if (Math.abs(dy) === iry) {
        px(ctx, icx - span, icy + dy, span * 2 + 1, 1, outline);
      }
    }
  }
}

export function drawIsoPrism(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topCy: number,
  rx: number,
  ry: number,
  h: number,
  topCol: string,
  leftCol: string,
  rightCol: string,
  lineCol: string,
  neighbors?: NeighborFlags,
  seamCol?: string,
) {
  const icx = Math.round(cx);
  const icy = Math.round(topCy);
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  const ih = Math.max(1, Math.round(h));

  for (let dx = -irx; dx <= irx; dx++) {
    const bottomEdgeY = Math.round(iry * (1 - Math.abs(dx) / irx));
    const isLeft = dx < 0;
    const col = isLeft ? leftCol : rightCol;
    px(ctx, icx + dx, icy + bottomEdgeY, 1, ih, col);

    const mergedFront = isLeft ? Boolean(neighbors?.sw) : Boolean(neighbors?.se);
    if (!mergedFront) {
      px(ctx, icx + dx, icy + bottomEdgeY + ih, 1, 1, lineCol);
    }
  }

  if (!neighbors?.sw) {
    px(ctx, icx - irx, icy, 1, ih + 1, lineCol);
  }
  if (!neighbors?.sw && !neighbors?.se) {
    px(ctx, icx, icy + iry, 1, ih + 1, seamCol ?? lineCol);
  }
  if (!neighbors?.se) {
    px(ctx, icx + irx, icy, 1, ih + 1, lineCol);
  }

  fillIsoDiamond(ctx, icx, icy, irx, iry, topCol);

  const soft = seamCol ?? topCol;
  for (let dy = -iry; dy <= iry; dy++) {
    const span = Math.round(irx * (1 - Math.abs(dy) / iry));
    const isTopHalf = dy < 0;
    const isBottomHalf = dy > 0;

    if (dy === -iry) {
      const col = neighbors?.nw && neighbors?.ne ? soft : lineCol;
      px(ctx, icx, icy + dy, 1, 1, col);
      continue;
    }
    if (dy === iry) {
      const col = neighbors?.sw && neighbors?.se ? soft : lineCol;
      px(ctx, icx, icy + dy, 1, 1, col);
      continue;
    }

    const leftEdgeCol = isTopHalf
      ? neighbors?.nw
        ? soft
        : lineCol
      : isBottomHalf
        ? neighbors?.sw
          ? soft
          : lineCol
        : neighbors?.nw && neighbors?.sw
          ? soft
          : lineCol;

    const rightEdgeCol = isTopHalf
      ? neighbors?.ne
        ? soft
        : lineCol
      : isBottomHalf
        ? neighbors?.se
          ? soft
          : lineCol
        : neighbors?.ne && neighbors?.se
          ? soft
          : lineCol;

    px(ctx, icx - span, icy + dy, 1, 1, leftEdgeCol);
    px(ctx, icx + span, icy + dy, 1, 1, rightEdgeCol);
  }
}
