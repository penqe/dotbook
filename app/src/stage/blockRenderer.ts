import type { BlockPlacement, BlockStage, StageEmoteKind } from "@dotbook/core";
import { BLOCK_CATALOG, PAL512, type BlockSpec } from "./blockCatalog";
import { fillIsoDiamond, px, type NeighborFlags } from "./isoPrimitives";
import { fillBlockBox, stackBlocks } from "./blockBuilders";
import {
  drawEmote,
  drawIsoCharacter,
  resolveLegacyActorPose,
  resolveTimelineActor,
} from "./renderer/actors";
import { drawBackdrop, drawFloatingCloud, drawSkyBirds } from "./renderer/backdrop";
import {
  drawVoxelBlock,
  getSeamlessGroup,
  resolveWipePhase,
} from "./renderer/blocks";
import {
  drawDramaticCue,
  drawForegroundEffect,
  drawJeweledSpear,
  drawPrimordialDrift,
  drawReedBoat,
} from "./renderer/effects";
import {
  APPEAR_DURATION_MS,
  COLS,
  DEFAULT_BUILDUP_MS,
  DEFAULT_DURATION_MS,
  drawIsoRipple,
  DROP_DURATION_MS,
  DROP_HEIGHT_PX,
  ISO_RX,
  ISO_RY,
  LAYER_Z_PX,
  projectIso,
  ROWS,
  STAGE_H,
  STAGE_W,
  TILE_SIZE,
} from "./renderer/metrics";
import { drawWaterReflection } from "./renderer/waterReflection";

export {
  COLS,
  DEFAULT_BUILDUP_MS,
  DEFAULT_DURATION_MS,
  fillBlockBox,
  ISO_RX,
  ISO_RY,
  LAYER_Z_PX,
  ROWS,
  stackBlocks,
  STAGE_H,
  STAGE_W,
  TILE_SIZE,
};

interface DrawableItem {
  depth: number;
  layer: number;
  tieX: number;
  draw: () => void;
}

/**
 * Renders one frame of a declarative `BlockStage`:
 * - Standard 3-phase buildup wipe: Phase 1 (ground) -> Phase 2 (structures/trees) -> Phase 3 (actors)
 * - Story-synchronized dynamic blocks (`appearAtMs`) for pillars, shrines, and newly born islands
 * - Seamless 512-color terrain blending, fixed-length rigid spear, primordial drift, and woven reed boat
 */
export function renderBlockStageFrame(
  ctx: CanvasRenderingContext2D,
  stage: BlockStage,
  elapsedMs: number,
) {
  const safeMs = Math.max(0, elapsedMs);
  const buildupMs = stage.buildupMs ?? DEFAULT_BUILDUP_MS;
  const durationMs = stage.durationMs ?? DEFAULT_DURATION_MS;
  const playMs = Math.max(0, safeMs - buildupMs);
  const loopMs = playMs % durationMs;
  const tick = Math.floor(safeMs / 300);
  const t = loopMs / durationMs;

  const originX = stage.originX ?? 112;
  const originY = stage.originY ?? 26;

  ctx.imageSmoothingEnabled = false;

  // Optional screen shake cue
  let shakeX = 0;
  let shakeY = 0;
  if (safeMs >= buildupMs) {
    for (const cue of stage.cues) {
      if (
        cue.type === "screen_shake" &&
        loopMs >= cue.startMs &&
        loopMs <= cue.endMs
      ) {
        const amp = cue.amplitude ?? 1;
        const phase = Math.floor(loopMs / 55) % 4;
        shakeX = phase === 0 ? amp : phase === 2 ? -amp : 0;
        shakeY = phase === 1 ? amp : 0;
      }
    }
  }

  ctx.save();
  if (shakeX !== 0 || shakeY !== 0) {
    ctx.translate(shakeX, shakeY);
  }

  // 1. Backdrop mood & horizon-anchored water reflections
  drawBackdrop(ctx, stage.backdrop, tick);
  for (const eff of stage.effects) {
    if (eff.type === "water_reflection") {
      drawWaterReflection(ctx, eff, stage.backdrop, tick);
    }
  }

  // 2. Background floating clouds, distant birds, and primordial drifting jelly-like land
  for (const eff of stage.effects) {
    if (eff.type === "floating_cloud") {
      const drift =
        eff.drift > 0 ? Math.round(Math.sin(t * Math.PI * 2) * eff.drift) : 0;
      drawFloatingCloud(ctx, eff.x + drift, eff.y, eff.scale, stage.backdrop);
    }
  }
  for (const cue of stage.cues) {
    if (cue.type === "birds") {
      drawSkyBirds(ctx, cue.count, cue.yBand, safeMs);
    } else if (cue.type === "primordial_drift") {
      drawPrimordialDrift(ctx, cue, originX, originY, safeMs >= buildupMs ? loopMs : 0, tick);
    }
  }

  // 3. Measure initial wipe blocks (exclude story-delayed `appearAtMs` blocks) for clean 3-phase timing
  let minDepthG = Infinity;
  let maxDepthG = -Infinity;
  let minDepthS = Infinity;
  let maxDepthS = -Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let hasStructuresInWipe = false;

  for (const b of stage.blocks) {
    if (b.appearAtMs !== undefined) continue;
    const spec = BLOCK_CATALOG[b.block];
    if (!spec) continue;
    const d = b.x + b.y;
    const phase = resolveWipePhase(b, spec);
    if (phase === "ground") {
      if (d < minDepthG) minDepthG = d;
      if (d > maxDepthG) maxDepthG = d;
    } else {
      hasStructuresInWipe = true;
      if (d < minDepthS) minDepthS = d;
      if (d > maxDepthS) maxDepthS = d;
    }
    if (b.x < minX) minX = b.x;
    if (b.x > maxX) maxX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.y > maxY) maxY = b.y;
    if (b.z < minZ) minZ = b.z;
  }

  const depthSpanG = Math.max(1, maxDepthG - minDepthG);
  const depthSpanS = Math.max(1, maxDepthS - minDepthS);
  const centerX = isFinite(minX) ? (minX + maxX) / 2 : 5;
  const centerY = isFinite(minY) ? (minY + maxY) / 2 : 5;
  const maxDist = Math.max(
    1,
    ...stage.blocks
      .filter((b) => b.appearAtMs === undefined)
      .map((b) => Math.hypot(b.x - centerX, b.y - centerY)),
  );
  const buildupStyle = stage.buildupStyle ?? "back_to_front";
  const hasSaltDrop = stage.effects.some((e) => e.type === "salt_drop");

  // 3-phase wipe windows: (Optional salt-drop lead-in + beat) -> Ground -> Structures -> Actors
  const groundStartMs =
    hasSaltDrop && buildupMs > 0 ? Math.round(buildupMs * 0.44) : 0;
  const groundEndMs = hasStructuresInWipe
    ? hasSaltDrop
      ? buildupMs * 0.86
      : buildupMs * 0.54
    : hasSaltDrop
      ? buildupMs * 0.9
      : buildupMs * 0.82;
  const structStartMs = hasSaltDrop ? buildupMs * 0.78 : buildupMs * 0.52;
  const structEndMs = buildupMs * 0.9;
  const actorStartMs = Math.max(0, buildupMs - 160);

  const shadowColor =
    stage.backdrop === "ocean_dusk"
      ? PAL512.duskShadow
      : stage.backdrop === "ocean_dawn"
        ? PAL512.dawnShadow
        : stage.backdrop === "snow_night"
          ? PAL512.nightSky
          : PAL512.seaShadow;
  const floatingShadowOffset = stage.floatingShadowOffsetY ?? 0;

  // First pass: determine which blocks are visible and landed right now so seamless neighbors stay accurate
  interface ActiveBlock {
    b: BlockPlacement;
    spec: BlockSpec;
    sx: number;
    sy: number;
    offsetY: number;
    landingFlash: boolean;
    risingRipple: boolean;
  }

  const activeBlocks: ActiveBlock[] = [];
  const landedMap = new Map<string, BlockPlacement>();

  for (const b of stage.blocks) {
    const spec = BLOCK_CATALOG[b.block];
    if (!spec) continue;

    const { sx, sy } = projectIso(b.x, b.y, b.z, originX, originY);
    if (sx < -28 || sx > STAGE_W + 28 || sy < -28 || sy > STAGE_H + 36) {
      continue;
    }

    let offsetY = 0;
    let landingFlash = false;
    let risingRipple = false;

    if (b.appearAtMs !== undefined) {
      // Story-synchronized dynamic block (appears during timeline!)
      if (safeMs < buildupMs || loopMs < b.appearAtMs) {
        continue;
      }
      const age = loopMs - b.appearAtMs;
      if (age < APPEAR_DURATION_MS) {
        const p = age / APPEAR_DURATION_MS;
        const ease = 1 - (1 - p) * (1 - p);
        if (b.appearMotion === "rise") {
          // Rise up smoothly from beneath the waves!
          offsetY = Math.round((1 - ease) * 10);
          risingRipple = true;
        } else {
          // Drop crisp from above (pillar / shrine construction)
          offsetY = -Math.round((1 - ease) * 15);
          landingFlash = p >= 0.8 && p < 0.99;
        }
      }
    } else if (buildupMs > 0) {
      // Standard 3-phase wipe (Phase 1: ground -> Phase 2: structure)
      const phase = resolveWipePhase(b, spec);
      let startMs: number;
      if (phase === "ground") {
        const wave =
          buildupStyle === "center_out"
            ? (Math.hypot(b.x - centerX, b.y - centerY) / maxDist) * 0.7 +
              (b.z > 0 ? 0.3 : 0)
            : (b.x + b.y - minDepthG) / depthSpanG;
        startMs =
          groundStartMs +
          wave * Math.max(0, groundEndMs - groundStartMs - DROP_DURATION_MS);
      } else {
        const wave =
          (b.x + b.y - minDepthS) / depthSpanS * 0.65 +
          Math.min(1, Math.max(0, b.z - 2) / 3) * 0.35;
        startMs =
          structStartMs +
          wave * Math.max(0, structEndMs - structStartMs - DROP_DURATION_MS);
      }

      if (safeMs < startMs) continue;
      if (safeMs < startMs + DROP_DURATION_MS) {
        const p = Math.min(1, (safeMs - startMs) / DROP_DURATION_MS);
        const ease = 1 - (1 - p) * (1 - p);
        if (hasSaltDrop && phase === "ground") {
          // Salt island coagulates and rises smoothly from the ocean surface
          offsetY = Math.round((1 - ease) * 9);
          risingRipple = b.z === 0;
        } else {
          offsetY = -Math.round((1 - ease) * DROP_HEIGHT_PX);
          landingFlash = p >= 0.82 && p < 0.99;
        }
      }
    }

    activeBlocks.push({ b, spec, sx, sy, offsetY, landingFlash, risingRipple });
    if (offsetY === 0) {
      landedMap.set(`${b.x},${b.y},${b.z}`, b);
    }
  }

  const isLandedSameGroup = (
    nx: number,
    ny: number,
    nz: number,
    group: string | null,
  ): boolean => {
    if (!group) return false;
    const nb = landedMap.get(`${nx},${ny},${nz}`);
    return Boolean(nb && getSeamlessGroup(nb.block) === group);
  };

  const drawables: DrawableItem[] = [];

  for (const ab of activeBlocks) {
    const { b, spec, sx, sy, offsetY, landingFlash, risingRipple } = ab;

    if (floatingShadowOffset > 0 && b.z === minZ && spec.footprint === "full") {
      fillIsoDiamond(
        ctx,
        sx,
        sy + floatingShadowOffset,
        ISO_RX + 2,
        ISO_RY + 1,
        shadowColor,
      );
    } else if (b.z === 0 && spec.footprint !== "rail") {
      fillIsoDiamond(ctx, sx, sy + 2, ISO_RX + 1, ISO_RY, shadowColor);
      if (risingRipple) {
        drawIsoRipple(ctx, sx, sy + 2, ISO_RX + 3, ISO_RY + 1, PAL512.seaFoam);
      }
    }

    const group = getSeamlessGroup(b.block);
    const neighbors: NeighborFlags | undefined =
      offsetY === 0 && group
        ? {
            ne: isLandedSameGroup(b.x, b.y - 1, b.z, group),
            nw: isLandedSameGroup(b.x - 1, b.y, b.z, group),
            se: isLandedSameGroup(b.x + 1, b.y, b.z, group),
            sw: isLandedSameGroup(b.x, b.y + 1, b.z, group),
            above: landedMap.has(`${b.x},${b.y},${b.z + 1}`),
          }
        : undefined;

    drawables.push({
      depth: b.x + b.y + b.z,
      layer: b.z,
      tieX: b.x,
      draw: () =>
        drawVoxelBlock(
          ctx,
          spec,
          b.x,
          b.y,
          b.z,
          sx,
          sy + offsetY,
          b.variant ?? (Math.abs(b.x * 3 + b.y) % 2),
          tick,
          landingFlash,
          neighbors,
        ),
    });
  }

  // 4. Phase 3: Actors enter the unified 3D painter's sort queue
  const actorReady = buildupMs === 0 || safeMs >= actorStartMs;
  const actorDropY =
    buildupMs > 0 && safeMs < buildupMs
      ? Math.round(
          (1 - Math.min(1, Math.max(0, (safeMs - actorStartMs) / 160))) * 14,
        )
      : 0;

  const emotesToDraw: Array<{ x: number; y: number; kind: StageEmoteKind }> = [];
  const stepFrame = Math.floor(playMs / 220);

  // Check if a spear_drama cue is actively controlling the spear right now
  const activeSpearCue =
    safeMs >= buildupMs
      ? stage.cues.find(
          (c) =>
            c.type === "spear_drama" &&
            loopMs >= c.aimStartMs &&
            loopMs <= c.endMs,
        )
      : undefined;

  if (actorReady) {
    for (const actor of stage.actors) {
      const state = actor.timeline
        ? resolveTimelineActor(actor, actor.timeline, loopMs)
        : resolveLegacyActorPose(actor, t, tick);

      const { sx, sy } = projectIso(state.gx, state.gy, state.gz, originX, originY);
      const footY = sy - LAYER_Z_PX - actorDropY;

      // Suppress shoulder-carried spear while spear_drama cue is actively animating that same spear
      const carrying =
        state.carrying === "spear" && activeSpearCue ? undefined : state.carrying;

      drawables.push({
        depth: state.gx + state.gy + (state.gz + 1) + 0.2,
        layer: state.gz + 1,
        tieX: state.gx,
        draw: () =>
          drawIsoCharacter(
            ctx,
            actor.sprite,
            sx,
            footY,
            state.facing,
            state.pose,
            stepFrame,
            state.hopPx,
            tick,
            stage.backdrop === "ocean_day" ? PAL512.woodLeft : PAL512.grassLeft,
            carrying,
          ),
      });

      if (state.emote && safeMs >= buildupMs) {
        emotesToDraw.push({
          x: sx - 5,
          y: footY - 31 - state.hopPx,
          kind: state.emote,
        });
      }
    }
  }

  // 5. Depth-sorted dynamic props (woven reed boat, salt drops)
  for (const eff of stage.effects) {
    if (eff.type === "drift_boat" && safeMs >= buildupMs * 0.6) {
      const boardMs = eff.boardAtMs ?? 0;
      const launchMs = eff.launchAtMs ?? 0;
      const arriveMs = eff.arriveAtMs ?? durationMs;
      const effLoopMs = safeMs >= buildupMs ? loopMs : 0;
      const progress =
        effLoopMs <= launchMs
          ? 0
          : Math.min(1, (effLoopMs - launchMs) / Math.max(1, arriveMs - launchMs));
      const bx = eff.startX + (eff.endX - eff.startX) * progress;
      const by = eff.startY + (eff.endY - eff.startY) * progress;
      const { sx, sy } = projectIso(bx, by, eff.z, originX, originY);
      const bob = tick % 2;
      const hasBaby = effLoopMs >= boardMs;
      const moving = effLoopMs > launchMs && progress < 1;

      drawables.push({
        depth: bx + by + eff.z + 0.2,
        layer: eff.z,
        tieX: bx,
        draw: () => drawReedBoat(ctx, sx, sy + bob, hasBaby, moving, tick),
      });
    } else if (
      eff.type === "salt_drop" &&
      (buildupMs === 0 || safeMs < groundStartMs + 340)
    ) {
      const to = projectIso(eff.targetX, eff.targetY, eff.targetZ, originX, originY);
      const dropPhaseEnd = buildupMs > 0 ? Math.max(480, Math.round(groundStartMs * 0.7)) : 720;
      const spearLiftP =
        buildupMs > 0 && safeMs > dropPhaseEnd
          ? Math.min(1, (safeMs - dropPhaseEnd) / Math.max(1, groundStartMs + 340 - dropPhaseEnd))
          : 0;
      const spearLiftY = Math.round(spearLiftP * 24);
      const inDropPhase = buildupMs === 0 || safeMs <= dropPhaseEnd;
      const dropCycleMs = Math.max(240, Math.round(dropPhaseEnd / 2));
      const dropProgress = (safeMs % dropCycleMs) / dropCycleMs;
      const dropY = 16 + Math.round(dropProgress * Math.max(14, to.sy - 20));
      const beatP =
        buildupMs > 0 && safeMs > dropPhaseEnd
          ? Math.min(1, (safeMs - dropPhaseEnd) / Math.max(1, groundStartMs - dropPhaseEnd))
          : 0;

      drawables.push({
        depth: eff.targetX + eff.targetY + eff.targetZ + 0.05,
        layer: eff.targetZ + 1,
        tieX: eff.targetX,
        draw: () => {
          if (spearLiftP < 1) {
            drawJeweledSpear(
              ctx,
              to.sx - 30,
              -4 - spearLiftY,
              to.sx - 2,
              16 - spearLiftY,
              tick,
            );
          }
          if (inDropPhase) {
            px(ctx, to.sx, dropY, 2, 3, PAL512.white);
            px(ctx, to.sx, dropY + 1, 2, 1, PAL512.goldLight);
            if (dropProgress > 0.72) {
              const rp = (dropProgress - 0.72) / 0.28;
              drawIsoRipple(
                ctx,
                to.sx,
                to.sy - 1,
                Math.round(5 + rp * 8),
                Math.round(2 + rp * 4),
                PAL512.seaFoam,
              );
            }
          } else if (safeMs <= groundStartMs + 140) {
            // Anticipatory beat: salt ripples shimmer & coagulate into a glowing core before the island rises
            const rx = Math.round(7 + beatP * 11);
            const ry = Math.max(3, Math.round(rx / 2));
            drawIsoRipple(ctx, to.sx, to.sy - 1, rx, ry, PAL512.seaLight);
            drawIsoRipple(
              ctx,
              to.sx,
              to.sy - 1,
              Math.max(4, rx - 4),
              Math.max(2, ry - 2),
              PAL512.seaFoam,
            );
            fillIsoDiamond(
              ctx,
              to.sx,
              to.sy - 1,
              Math.round(3 + beatP * 5),
              Math.max(2, Math.round(2 + beatP * 2)),
              beatP > 0.5 ? PAL512.sandTop : PAL512.cream,
              PAL512.white,
            );
          }
        },
      });
    }
  }

  // Strictly back-to-front, bottom-to-top painter's sort
  drawables.sort(
    (a, b) => a.depth - b.depth || a.layer - b.layer || a.tieX - b.tieX,
  );
  for (const item of drawables) {
    item.draw();
  }

  // 6. Legacy foreground effects
  if (safeMs >= buildupMs * 0.75) {
    for (const eff of stage.effects) {
      drawForegroundEffect(ctx, eff, originX, originY, safeMs, t, tick);
    }
  }

  // 7. Time-coded dramatic cues (fixed-length spear_drama, splash, dust, sparkle_burst)
  if (safeMs >= buildupMs) {
    for (const cue of stage.cues) {
      drawDramaticCue(ctx, cue, originX, originY, loopMs, tick);
    }
  }

  // 8. Emote bubbles always sit cleanly above characters
  for (const em of emotesToDraw) {
    drawEmote(ctx, em.x, em.y, em.kind, tick);
  }

  ctx.restore();
}
