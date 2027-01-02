import type { BlockId, BlockPlacement } from "@dotbook/core";
import { PAL512, type BlockSpec } from "../blockCatalog";
import { drawIsoPrism, fillIsoDiamond, px, type NeighborFlags } from "../isoPrimitives";
import { drawPixelLine, ISO_RX, ISO_RY } from "./metrics";

/** Groups blocks that merge seamlessly on shared top edges (Illusion City / Xak III map feel). */
export function getSeamlessGroup(block: BlockId): string | null {
  switch (block) {
    case "sand":
      return "sand";
    case "grass":
    case "grass_flower":
      return "grass";
    case "wood_plank":
      return "wood_plank";
    case "wood_wall":
      return "wood_wall";
    case "cobble":
      return "cobble";
    case "snow":
      return "snow";
    case "carpet_red":
      return "carpet_red";
    case "plaster_wall":
    case "window_lit":
      return "plaster";
    case "roof_vermilion":
      return "roof_vermilion";
    case "roof_thatch":
      return "roof_thatch";
    default:
      return null;
  }
}

/** Determines whether a block belongs to Phase 1 (ground) or Phase 2 (structures/trees). */
export function resolveWipePhase(b: BlockPlacement, spec: BlockSpec): "ground" | "structure" {
  if (b.phase) return b.phase;
  if (spec.category === "nature" && b.z <= 1) return "ground";
  if (
    b.z <= 1 &&
    (b.block === "wood_plank" || b.block === "cobble" || b.block === "carpet_red")
  ) {
    return "ground";
  }
  return "structure";
}

/** Draws one standardized isometric block with 512-color dither & environmental detail. */
export function drawVoxelBlock(
  ctx: CanvasRenderingContext2D,
  spec: BlockSpec,
  bx: number,
  by: number,
  bz: number,
  sx: number,
  baseY: number,
  variant: number,
  tick: number,
  landingFlash: boolean,
  neighbors?: NeighborFlags,
) {
  let rx = ISO_RX;
  let ry = ISO_RY;
  if (spec.footprint === "post") {
    rx = 5;
    ry = 3;
  } else if (spec.footprint === "rail") {
    rx = 3;
    ry = 2;
  } else if (spec.footprint === "spire") {
    rx = 6;
    ry = 3;
  }

  const h = spec.heightPx;
  const topCy = baseY - h;
  const useAlt = spec.topAlt && variant % 2 === 1;
  const topCol = landingFlash ? PAL512.cream : useAlt ? spec.topAlt! : spec.top;
  const seamCol =
    spec.id === "wood_plank"
      ? PAL512.woodLeft
      : spec.id === "wood_wall"
        ? PAL512.woodTop
        : spec.id === "grass" || spec.id === "grass_flower"
          ? PAL512.grassLeft
          : spec.id === "sand"
            ? PAL512.sandLeft
            : spec.id === "roof_vermilion"
              ? PAL512.vermilionDark
              : spec.id === "roof_thatch"
                ? PAL512.woodLeft
                : spec.left;

  // Gently lapping shore foam along exposed z=0 sand coastline edges
  if (spec.id === "sand" && bz === 0 && neighbors && (!neighbors.sw || !neighbors.se)) {
    const foamReach = (tick + bx + by) % 3 === 0 ? 2 : 1;
    const foamCol = (tick + bx) % 2 === 0 ? PAL512.seaFoam : PAL512.white;
    if (!neighbors.sw) {
      drawPixelLine(
        ctx,
        sx - rx - 1,
        baseY + foamReach,
        sx - 1,
        baseY + ry + foamReach,
        foamCol,
        1,
      );
    }
    if (!neighbors.se) {
      drawPixelLine(
        ctx,
        sx + 1,
        baseY + ry + foamReach,
        sx + rx + 1,
        baseY + foamReach,
        foamCol,
        1,
      );
    }
  }

  drawIsoPrism(
    ctx,
    sx,
    topCy,
    rx,
    ry,
    h,
    topCol,
    spec.left,
    spec.right,
    spec.line,
    neighbors,
    seamCol,
  );

  const ix = Math.round(sx);
  const iy = Math.round(topCy);

  if (spec.id === "grass" && !neighbors?.above) {
    const sway = (tick + bx + by) % 4 === 0 ? 1 : 0;
    px(ctx, ix - 3 + sway, iy, 1, 1, PAL512.grassLight);
    px(ctx, ix + 2, iy - 1, 1, 1, PAL512.grassLeft);
    if ((bx + by) % 3 === 0) {
      px(ctx, ix + sway, iy - 1, 1, 2, PAL512.grassLight);
    }
  } else if (spec.id === "sand" && !neighbors?.above) {
    px(ctx, ix - 2, iy, 1, 1, PAL512.sandLeft);
    px(ctx, ix + 2, iy + 1, 1, 1, PAL512.cream);
  } else if (spec.id === "pillar_sacred" && bz >= 3) {
    px(ctx, ix - 4, iy + 3, 9, 1, PAL512.goldLight);
    const sway = tick % 2;
    px(ctx, ix - 2 + sway, iy + 4, 1, 2, PAL512.white);
    px(ctx, ix + 2 - sway, iy + 4, 1, 2, PAL512.white);
  } else if (spec.id === "plaster_wall") {
    px(ctx, ix - 4, iy + 2, 1, 4, PAL512.woodLeft);
    px(ctx, ix + 3, iy + 2, 1, 4, PAL512.woodRight);
    const sway = tick % 2;
    px(ctx, ix - 2 + sway, iy + 3, 1, 2, PAL512.white);
  } else if (spec.id === "roof_vermilion") {
    px(ctx, ix - 3, iy, 2, 1, PAL512.goldLight);
    px(ctx, ix + 1, iy + 1, 2, 1, PAL512.vermilionDark);
  }

  switch (spec.detail) {
    case "timber_wall":
      // Ancient Yayoi/Kofun plain-wood raised pillars & horizontal plank siding
      px(ctx, ix - 6, iy + 2, 2, 5, PAL512.woodLeft);
      px(ctx, ix + 4, iy + 2, 2, 5, PAL512.woodRight);
      px(ctx, ix - 3, iy + 4, 3, 1, PAL512.woodLeft);
      if (variant === 1) {
        // Dark wooden doorway opening on front-left facade
        px(ctx, ix - 4, iy + 3, 3, 4, PAL512.woodDarkRight);
      }
      break;
    case "thatch_ridge":
      // Thatched gable roof texture + iconic crossed Chigi (千木) & Katsuogi (鰹木) ridge logs!
      px(ctx, ix - 4, iy, 3, 1, PAL512.woodLeft);
      px(ctx, ix + 1, iy + 1, 3, 1, PAL512.woodRight);
      // Raised central thatched ridge beam
      px(ctx, ix - 4, iy - 2, 8, 2, PAL512.woodTop);
      px(ctx, ix - 3, iy - 2, 6, 1, PAL512.sandTop);
      // Katsuogi (horizontal ridge billets)
      px(ctx, ix - 1, iy - 3, 2, 1, PAL512.goldLight);
      // Crossed Chigi (forked gable rafters) on end roof blocks (variant 1)
      if (variant === 1) {
        drawPixelLine(ctx, ix - 4, iy - 1, ix - 1, iy - 5, PAL512.sandTop, 1);
        drawPixelLine(ctx, ix + 4, iy - 1, ix + 1, iy - 5, PAL512.woodPost, 1);
        px(ctx, ix - 1, iy - 6, 1, 1, PAL512.cream);
        px(ctx, ix + 1, iy - 6, 1, 1, PAL512.cream);
      }
      break;
    case "flowers": {
      const sway = (tick + bx) % 2;
      px(
        ctx,
        ix - 2 + sway,
        iy - 1,
        2,
        1,
        variant % 2 === 0 ? PAL512.pink : PAL512.goldLight,
      );
      px(ctx, ix + 2, iy, 1, 1, PAL512.white);
      px(ctx, ix - 1, iy + 1, 1, 1, PAL512.grassLeft);
      break;
    }
    case "wood_grain":
      px(ctx, ix - 3, iy, 3, 1, PAL512.woodLeft);
      px(ctx, ix + 1, iy + 1, 2, 1, PAL512.woodLeft);
      if ((bx + by) % 2 === 0) {
        px(ctx, ix - 1, iy - 1, 1, 1, PAL512.woodPost);
      }
      break;
    case "cobble_seams":
      px(ctx, ix - 2, iy, 2, 1, PAL512.cobbleRight);
      px(ctx, ix + 1, iy - 1, 2, 1, PAL512.white);
      break;
    case "water_ripple":
      if ((tick + variant) % 2 === 0) {
        px(ctx, ix - 2, iy, 3, 1, PAL512.seaFoam);
      }
      break;
    case "window_pane":
      px(ctx, ix - 5, iy + 3, 3, 3, PAL512.windowGlow);
      px(ctx, ix - 4, iy + 3, 1, 3, PAL512.woodDarkLeft);
      break;
    case "books":
      px(ctx, ix - 5, iy + 3, 1, 3, PAL512.vermilion);
      px(ctx, ix - 4, iy + 3, 1, 3, PAL512.gold);
      px(ctx, ix - 3, iy + 3, 1, 3, PAL512.blueCloth);
      px(ctx, ix - 2, iy + 3, 1, 3, PAL512.grassLight);
      break;
    case "flame": {
      const flick = tick % 2 === 0 ? PAL512.lavaBright : PAL512.lava;
      px(ctx, ix - 1, iy - 2, 3, 2, flick);
      px(ctx, ix, iy - 3 - (tick % 2), 1, 1, PAL512.white);
      break;
    }
    case "candle_flame": {
      const flick = tick % 2 === 0 ? PAL512.goldLight : PAL512.lavaBright;
      px(ctx, ix, iy - 2, 1, 2, flick);
      break;
    }
    case "snow_cap":
      if (variant >= 1) {
        fillIsoDiamond(ctx, ix, iy - 1, 4, 2, PAL512.snowTop);
      }
      break;
    case "onion_dome":
      drawIsoPrism(
        ctx,
        ix,
        iy - 4,
        4,
        2,
        3,
        PAL512.goldLight,
        PAL512.gold,
        PAL512.goldDark,
        PAL512.ink,
      );
      px(ctx, ix, iy - 8, 1, 4, PAL512.goldLight);
      px(ctx, ix - 1, iy - 7, 3, 1, PAL512.goldLight);
      break;
    case "icon_gold":
      px(ctx, ix - 2, iy + 2, 2, 3, PAL512.goldLight);
      px(ctx, ix - 1, iy + 3, 1, 1, PAL512.vermilion);
      break;
    default:
      break;
  }
}
