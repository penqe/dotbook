import { PAL512 } from "./blockCatalog";
import { px } from "./isoPrimitives";
import { ISO_SPRITE_PALETTE, type SpriteKey } from "./spriteTypes";
import { ENTITY_SPECIMENS, ISO_SPRITES } from "./books/registry";
import {
  drawBackdrop,
  drawPedestal,
  SPECIMEN_H,
  SPECIMEN_W,
  type BackdropKind,
  type PedestalKind,
  type SpecimenSpec,
} from "./specimens/primitives";
import { PIXEL_ICON_PALETTE, resolvePixelIconRows } from "../components/PixelIcon";

export {
  ENTITY_SPECIMENS,
  SPECIMEN_H,
  SPECIMEN_W,
  type BackdropKind,
  type PedestalKind,
  type SpecimenSpec,
};

export interface SpecimenRenderOptions {
  entityId: string;
  roles?: readonly string[];
  locked?: boolean;
  elapsedMs?: number;
  celebrate?: boolean;
}

/** Registers additional entity specimens at runtime. */
export function registerSpecimens(specimens: Record<string, SpecimenSpec>) {
  Object.assign(ENTITY_SPECIMENS, specimens);
}

function drawIsoCharacter(
  ctx: CanvasRenderingContext2D,
  spriteId: string,
  cx: number,
  footY: number,
  elapsedMs: number,
  celebrate: boolean,
) {
  const spriteSet = ISO_SPRITES[spriteId];
  if (!spriteSet) return;

  const frameIndex = Math.floor(elapsedMs / 520) % 2;
  let key: SpriteKey = frameIndex === 0 ? "se_0" : "se_1";
  let bobY = 0;

  if (celebrate) {
    key = frameIndex === 0 ? "se_happy" : "se_0";
    bobY = frameIndex === 0 ? -1 : 0;
  }

  const rows = spriteSet[key] ?? spriteSet.se_0;

  // Ground contact shadow on pedestal
  px(ctx, cx - 4, footY - 1, 8, 2, "rgba(0,0,0,0.28)");

  const ox = Math.round(cx - 8);
  const oy = Math.round(footY - 21 + bobY);

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === ".") continue;
      const col = ISO_SPRITE_PALETTE[ch];
      if (!col) continue;
      px(ctx, ox + x, oy + y, 1, 1, col);
    }
  }
}

function drawElevatedPixelIcon(
  ctx: CanvasRenderingContext2D,
  entityId: string,
  roles: readonly string[] | undefined,
  elapsedMs: number,
) {
  const isDeity = roles?.includes("deity") || entityId.startsWith("deity:");
  const isPlace = roles?.includes("place") || entityId.startsWith("place:");
  const isItem = roles?.includes("item") || entityId.startsWith("item:");

  const backdrop: BackdropKind = isDeity
    ? "myth_heaven"
    : isPlace
      ? "myth_sea"
      : "relic_dark";
  const pedestal: PedestalKind = isDeity
    ? "cloud"
    : isPlace
      ? "island_water"
      : isItem
        ? "wood_floor"
        : "velvet_plinth";

  drawBackdrop(ctx, backdrop, elapsedMs);
  drawPedestal(ctx, pedestal, 18, 24);

  const bob = Math.floor(elapsedMs / 560) % 2;
  // Floating shadow on pedestal
  px(ctx, 14, 22, 8, 2, "rgba(0,0,0,0.28)");

  const rows = resolvePixelIconRows(entityId);
  const ox = 12; // centered 12px inside 36px
  const oy = 7 - bob;

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const col = PIXEL_ICON_PALETTE[ch];
      if (!col) continue;
      px(ctx, ox + x, oy + y, 1, 1, col);
    }
  }
}

function drawLockedSpecimen(ctx: CanvasRenderingContext2D) {
  drawBackdrop(ctx, "relic_dark", 0);
  drawPedestal(ctx, "velvet_plinth", 18, 24);
  px(ctx, 14, 22, 8, 2, "rgba(0,0,0,0.32)");
  // Crisp pixelated "?" silhouette floating over the empty pedestal
  const qRows = [
    "..cccc..",
    ".c....c.",
    "......c.",
    ".....c..",
    "....c...",
    "....c...",
    "........",
    "....c...",
  ];
  const ox = 14;
  const oy = 9;
  for (let y = 0; y < qRows.length; y++) {
    for (let x = 0; x < qRows[y].length; x++) {
      if (qRows[y][x] === "c") {
        px(ctx, ox + x, oy + y, 1, 1, PAL512.moonHalo);
      }
    }
  }
}

/**
 * Renders a unified 36x32 miniature 2:1 isometric diorama specimen matching
 * BitmapView's exact 512-color palette, isometric blocks, and 16x24 sprites.
 */
export function renderSpecimenFrame(
  ctx: CanvasRenderingContext2D,
  options: SpecimenRenderOptions,
) {
  const {
    entityId,
    roles,
    locked = false,
    elapsedMs = 0,
    celebrate = false,
  } = options;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SPECIMEN_W, SPECIMEN_H);

  if (locked) {
    drawLockedSpecimen(ctx);
    return;
  }

  const spec = ENTITY_SPECIMENS[entityId];
  if (!spec) {
    drawElevatedPixelIcon(ctx, entityId, roles, elapsedMs);
    return;
  }

  drawBackdrop(ctx, spec.backdrop, elapsedMs);

  if (spec.kind === "character") {
    drawPedestal(ctx, spec.pedestal, 18, 24);
    drawIsoCharacter(ctx, spec.spriteId, 18, 24, elapsedMs, celebrate);
    return;
  }

  spec.draw(ctx, elapsedMs);
}
