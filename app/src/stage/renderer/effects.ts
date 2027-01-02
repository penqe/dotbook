import type { StageCue, StageEffect } from "@dotbook/core";
import { PAL512 } from "../blockCatalog";
import { fillIsoDiamond, px } from "../isoPrimitives";
import {
  drawIsoRipple,
  drawPixelLine,
  LAYER_Z_PX,
  projectIso,
  SPEAR_FIXED_LEN,
  STAGE_H,
  STAGE_W,
} from "./metrics";

/**
 * Draws a fixed-length jeweled spear (天沼矛) with strictly uniform 2px shaft width
 * at every rotation angle (orthogonal 1px normal offset), sacred jewels (瓊),
 * traveling gold shimmer, and twinkling pixel star glints.
 */
export function drawJeweledSpear(
  ctx: CanvasRenderingContext2D,
  buttX: number,
  buttY: number,
  tipX: number,
  tipY: number,
  tick = 0,
) {
  const dx = tipX - buttX;
  const dy = tipY - buttY;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;

  // Strictly orthogonal 1px lit-side offset so width stays constant at every angle
  const ox = Math.abs(dx) >= Math.abs(dy) ? 0 : -1;
  const oy = Math.abs(dx) >= Math.abs(dy) ? -1 : 0;

  drawPixelLine(ctx, buttX, buttY, tipX, tipY, PAL512.goldDark, 1);
  drawPixelLine(ctx, buttX + ox, buttY + oy, tipX + ox, tipY + oy, PAL512.gold, 1);

  // Traveling specular shimmer along the lit edge of the golden shaft
  const shimmerPhase = (tick % 6) / 6;
  for (let i = 0; i < 2; i++) {
    const f = ((shimmerPhase + i * 0.48) % 0.84) + 0.08;
    const sx = Math.round(buttX + dx * f + ox);
    const sy = Math.round(buttY + dy * f + oy);
    px(ctx, sx, sy, 1, 1, PAL512.goldLight);
    if ((tick + i) % 2 === 0) {
      px(ctx, Math.round(buttX + dx * Math.min(0.95, f + 0.04) + ox), Math.round(buttY + dy * Math.min(0.95, f + 0.04) + oy), 1, 1, PAL512.white);
    }
  }

  // Sacred jewels (瓊 = 玉) mounted along the spear: vermilion collar gem & jade/aqua gem
  const gem1X = Math.round(buttX + dx * 0.82);
  const gem1Y = Math.round(buttY + dy * 0.82);
  px(ctx, gem1X, gem1Y, 2, 2, PAL512.vermilion);
  px(ctx, gem1X, gem1Y, 1, 1, tick % 2 === 0 ? PAL512.white : PAL512.goldLight);

  const gem2X = Math.round(buttX + dx * 0.68);
  const gem2Y = Math.round(buttY + dy * 0.68);
  px(ctx, gem2X, gem2Y, 2, 2, PAL512.seaFoam);
  px(ctx, gem2X, gem2Y, 1, 1, PAL512.white);

  // Pointed gleaming spearhead aligned cleanly along shaft vector
  const headX = Math.round(tipX - ux * 2);
  const headY = Math.round(tipY - uy * 2);
  px(ctx, headX + ox, headY + oy, 1, 1, PAL512.goldLight);
  px(ctx, Math.round(tipX), Math.round(tipY), 1, 1, PAL512.white);
  px(ctx, Math.round(tipX + ox), Math.round(tipY + oy), 1, 1, PAL512.goldLight);

  // Twinkling 3x3 cross-star sparkles around spearhead and mid-shaft
  const sparkA = tick % 4;
  if (sparkA === 0 || sparkA === 1) {
    const sx = Math.round(tipX + ox * 2 - ux * 3);
    const sy = Math.round(tipY + oy * 2 - uy * 3);
    const col = sparkA === 0 ? PAL512.white : PAL512.goldLight;
    px(ctx, sx, sy - 1, 1, 3, col);
    px(ctx, sx - 1, sy, 3, 1, col);
  }
  if (sparkA === 2 || sparkA === 3) {
    const sx = Math.round(buttX + dx * 0.45 + ox * 2);
    const sy = Math.round(buttY + dy * 0.45 + oy * 2);
    const col = sparkA === 2 ? PAL512.white : PAL512.goldLight;
    px(ctx, sx, sy - 1, 1, 3, col);
    px(ctx, sx - 1, sy, 3, 1, col);
  }
}

/** Draws swaddled baby Hiruko at SD proportion (4x4 head + 6x4 white swaddle with vermilion sash). */
export function drawHirukoBaby(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
) {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  // White swaddling cloth body (lower-right along SE)
  px(ctx, ix - 2, iy - 1, 8, 5, PAL512.ink);
  px(ctx, ix - 1, iy, 6, 3, PAL512.white);
  px(ctx, ix, iy + 2, 5, 1, PAL512.creamShade);
  // Tiny vermilion swaddle tie ribbon
  px(ctx, ix + 1, iy, 1, 3, PAL512.vermilion);
  // Baby head (4x4 skin + hair tuft + eye + rosy cheek)
  px(ctx, ix - 5, iy - 4, 6, 6, PAL512.ink);
  px(ctx, ix - 4, iy - 3, 4, 4, PAL512.sandTop);
  px(ctx, ix - 4, iy - 3, 3, 1, PAL512.woodLeft); // soft hair tuft
  px(ctx, ix - 2, iy - 1, 1, 1, PAL512.ink); // tiny eye
  px(ctx, ix - 3, iy, 1, 1, PAL512.pink); // rosy cheek
}

/**
 * Draws a clearly recognizable 2:1 isometric woven-reed boat (葦船) oriented along SE,
 * with upturned prow & stern, dark hollow interior, and SD-proportioned baby Hiruko inside.
 */
export function drawReedBoat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  hasBaby: boolean,
  moving: boolean,
  tick: number,
) {
  const ix = Math.round(cx);
  const iy = Math.round(cy);

  // Water ripple & trailing wake when drifting SE
  drawIsoRipple(ctx, ix, iy + 4, 15, 7, PAL512.duskWave);
  if (moving) {
    const wakeOff = (tick % 3) * 2;
    px(ctx, ix - 15 - wakeOff, iy - 5, 5, 1, PAL512.seaFoam);
    px(ctx, ix - 18 - wakeOff, iy - 2, 4, 1, PAL512.duskWave);
  }

  fillIsoDiamond(ctx, ix, iy + 4, 13, 6, PAL512.duskShadow);

  // Pointed 2:1 SE-aligned boat hull (generous size to seat SD Hiruko cleanly)
  const hullRows: Array<[number, number, number, number]> = [
    [-11, -6, 4, 2], // Upturned NW stern tip
    [-9, -4, 14, 3], // Rear hull
    [-6, -2, 17, 3], // Mid hull
    [-2, 1, 16, 3], // Fore hull
    [5, 4, 8, 2], // Tapered SE prow
    [10, 2, 4, 2], // Upturned SE prow tip
  ];

  for (const [dx, dy, w, h] of hullRows) {
    px(ctx, ix + dx - 1, iy + dy - 1, w + 2, h + 2, PAL512.ink);
  }
  for (const [dx, dy, w, h] of hullRows) {
    px(ctx, ix + dx, iy + dy, w, h, PAL512.gold);
  }
  // Woven reed hull shading
  px(ctx, ix - 8, iy - 2, 13, 2, PAL512.goldDark);
  px(ctx, ix - 4, iy + 1, 14, 2, PAL512.goldDark);
  px(ctx, ix + 4, iy + 4, 8, 1, PAL512.woodRight);
  // Top gunwale highlight
  px(ctx, ix - 10, iy - 6, 3, 1, PAL512.goldLight);
  px(ctx, ix - 6, iy - 4, 12, 1, PAL512.goldLight);
  px(ctx, ix + 10, iy + 2, 4, 1, PAL512.goldLight);

  // Hollow interior recess
  px(ctx, ix - 5, iy - 2, 12, 3, PAL512.woodRight);
  px(ctx, ix - 3, iy - 1, 10, 2, PAL512.woodDarkRight);

  if (hasBaby) {
    drawHirukoBaby(ctx, ix + 1, iy - 2);
  }
}

/** Draws jellyfish-like primordial oil/earth clumps drifting on the sea and coagulating when stirred. */
export function drawPrimordialDrift(
  ctx: CanvasRenderingContext2D,
  cue: Extract<StageCue, { type: "primordial_drift" }>,
  originX: number,
  originY: number,
  loopMs: number,
  tick: number,
) {
  const center = projectIso(cue.centerX, cue.centerY, cue.z, originX, originY);
  const coag =
    loopMs < cue.coagulateStartMs
      ? 0
      : Math.min(
          1,
          (loopMs - cue.coagulateStartMs) /
            Math.max(1, cue.coagulateEndMs - cue.coagulateStartMs),
        );

  const clumps: Array<[number, number, number]> = [
    [-18, -7, 0],
    [16, -6, 1],
    [-14, 6, 2],
    [15, 7, 3],
    [-4, -10, 4],
    [6, 9, 5],
    [0, 0, 6],
  ];

  // Swirl & pull clumps inward toward center as coagulation progresses
  const swirlAngle = coag * Math.PI * 2.5;
  for (const [ox, oy, seed] of clumps) {
    const spread = 1 - coag * 0.78;
    const wobbleX = Math.round(Math.sin(tick * 0.7 + seed * 1.4) * (2.5 * (1 - coag * 0.7)));
    const wobbleY = Math.round(Math.cos(tick * 0.6 + seed * 1.1) * (1.5 * (1 - coag * 0.7)));
    const rx = (ox * Math.cos(swirlAngle) - oy * Math.sin(swirlAngle)) * spread;
    const ry = (ox * Math.sin(swirlAngle) * 0.5 + oy * Math.cos(swirlAngle)) * spread;
    const x = center.sx + Math.round(rx) + wobbleX;
    const y = center.sy + Math.round(ry) + wobbleY;

    const fill =
      coag > 0.68
        ? PAL512.sandTop
        : coag > 0.35
          ? PAL512.cream
          : seed % 2 === 0
            ? PAL512.seaFoam
            : PAL512.cloudLeft;
    const rim = coag > 0.55 ? PAL512.sandLeft : PAL512.seaLight;
    fillIsoDiamond(ctx, x, y, coag > 0.6 ? 4 : 3, 2, fill, rim);
  }

  // Once strongly coagulated, show a glowing solidifying core at the vortex center
  if (coag > 0.55) {
    const coreRx = Math.round(4 + (coag - 0.55) * 14);
    const coreRy = Math.max(2, Math.round(coreRx / 2));
    fillIsoDiamond(
      ctx,
      center.sx,
      center.sy,
      coreRx,
      coreRy,
      PAL512.sandTop,
      PAL512.sandLeft,
    );
    fillIsoDiamond(
      ctx,
      center.sx,
      center.sy - 1,
      Math.max(2, coreRx - 3),
      Math.max(1, coreRy - 1),
      PAL512.cream,
    );
  }
}

export function drawDramaticCue(
  ctx: CanvasRenderingContext2D,
  cue: StageCue,
  originX: number,
  originY: number,
  loopMs: number,
  tick: number,
) {
  if (cue.type === "spear_drama") {
    if (loopMs < cue.aimStartMs || loopMs > cue.endMs) return;
    const from = projectIso(cue.fromX, cue.fromY, cue.fromZ, originX, originY);
    const to = projectIso(cue.targetX, cue.targetY, cue.targetZ, originX, originY);
    const handX = from.sx + 2;
    const handY = from.sy - 12;

    // Direction & angle from hand to sea target (rigid fixed-length spear!)
    const dxToSea = to.sx - handX;
    const dyToSea = to.sy - handY;
    const targetAngle = Math.atan2(dyToSea, dxToSea);
    const carryAngle = -1.05; // Matches shoulder-carried angle seamlessly!

    if (loopMs < cue.stirStartMs) {
      // Phase 1: Rotate rigid spear from shoulder carry down to target angle (NO stretching!)
      const p =
        (loopMs - cue.aimStartMs) /
        Math.max(1, cue.stirStartMs - cue.aimStartMs);
      const ease = 1 - (1 - p) * (1 - p);
      const angle = carryAngle + (targetAngle - carryAngle) * ease;
      // Slide grip slightly along shaft as tip dips into sea
      const backLen = 10 * (1 - ease * 0.4);
      const fwdLen = SPEAR_FIXED_LEN - backLen;
      const buttX = handX - Math.cos(angle) * backLen;
      const buttY = handY - Math.sin(angle) * backLen;
      const tipX = handX + Math.cos(angle) * fwdLen;
      const tipY = handY + Math.sin(angle) * fwdLen;
      drawJeweledSpear(ctx, buttX, buttY, tipX, tipY, tick);
      return;
    }

    if (loopMs < cue.liftStartMs) {
      // Phase 2: Stir "koworo-koworo" with rigid fixed-length spear dipping into the swirling sea
      const stirMs = loopMs - cue.stirStartMs;
      const stirSpan = Math.max(1, cue.liftStartMs - cue.stirStartMs);
      const growth = Math.min(1, stirMs / stirSpan);
      const orbitAngle = (stirMs / 480) * Math.PI * 2;
      const vx = to.sx + Math.round(Math.cos(orbitAngle) * 5);
      const vy = to.sy + Math.round(Math.sin(orbitAngle) * 2.5);
      const rOuter = Math.round(11 + growth * 11 + (tick % 3) * 2);
      const rInner = Math.round(5 + growth * 5 + (tick % 2));

      drawIsoRipple(ctx, vx, vy, rOuter, Math.round(rOuter / 2), PAL512.seaLight);
      drawIsoRipple(ctx, vx, vy, rInner, Math.round(rInner / 2), PAL512.seaFoam);

      // Anchor tip at (vx, vy) and project rigid SPEAR_FIXED_LEN back through Izanagi's hand
      const a = Math.atan2(vy - handY, vx - handX);
      const buttX = vx - Math.cos(a) * SPEAR_FIXED_LEN;
      const buttY = vy - Math.sin(a) * SPEAR_FIXED_LEN;
      drawJeweledSpear(ctx, buttX, buttY, vx, vy, tick);
      return;
    }

    // Phase 3: Lift rigid spear back up to shoulder angle while glowing salt droplets drip from tip
    const p =
      (loopMs - cue.liftStartMs) / Math.max(1, cue.endMs - cue.liftStartMs);
    const liftEase = Math.min(1, p * 1.6);
    const liftAngle = targetAngle + (-0.35 - targetAngle) * liftEase;
    const backLen = 8;
    const fwdLen = SPEAR_FIXED_LEN - backLen;
    const buttX = handX - Math.cos(liftAngle) * backLen;
    const buttY = handY - Math.sin(liftAngle) * backLen;
    const tipX = handX + Math.cos(liftAngle) * fwdLen;
    const tipY = handY + Math.sin(liftAngle) * fwdLen;

    drawIsoRipple(ctx, to.sx, to.sy, 16, 8, PAL512.seaLight);
    drawJeweledSpear(ctx, buttX, buttY, tipX, tipY, tick);

    if (p > 0.2) {
      const dp = ((p - 0.2) / 0.8) % 0.45;
      const dropY = tipY + 2 + Math.round((dp / 0.45) * Math.max(12, to.sy - tipY));
      px(ctx, tipX, dropY, 2, 3, PAL512.white);
      px(ctx, tipX, dropY + 1, 2, 1, PAL512.goldLight);
    }
    return;
  }

  if (cue.type === "splash") {
    if (loopMs < cue.startMs || loopMs > cue.endMs) return;
    const p = (loopMs - cue.startMs) / Math.max(1, cue.endMs - cue.startMs);
    const pos = projectIso(cue.x, cue.y, cue.z, originX, originY);
    drawIsoRipple(
      ctx,
      pos.sx,
      pos.sy,
      Math.round(5 + p * 14),
      Math.round(2 + p * 7),
      PAL512.seaFoam,
    );
    const arcs = [
      [-10, -10],
      [-5, -13],
      [4, -14],
      [10, -9],
      [0, -12],
    ];
    for (const [dx, peakY] of arcs) {
      const pxX = pos.sx + Math.round(dx * p);
      const pxY = pos.sy + Math.round(peakY * Math.sin(p * Math.PI));
      px(ctx, pxX, pxY, 2, 2, p < 0.5 ? PAL512.white : PAL512.seaFoam);
    }
    return;
  }

  if (cue.type === "dust") {
    if (loopMs < cue.startMs || loopMs > cue.endMs) return;
    const p = (loopMs - cue.startMs) / Math.max(1, cue.endMs - cue.startMs);
    const pos = projectIso(cue.x, cue.y, cue.z, originX, originY);
    const puffs = [
      [-10, 0],
      [-6, -4],
      [6, -4],
      [10, 0],
    ];
    for (const [dx, dy] of puffs) {
      const x = pos.sx + Math.round(dx * p);
      const y = pos.sy - LAYER_Z_PX + Math.round(dy * p);
      const sz = p < 0.6 ? 2 : 1;
      px(ctx, x, y, sz, sz, p < 0.5 ? PAL512.cream : PAL512.cloudLeft);
    }
    return;
  }

  if (cue.type === "sparkle_burst") {
    if (loopMs < cue.startMs || loopMs > cue.endMs) return;
    const p = (loopMs - cue.startMs) / Math.max(1, cue.endMs - cue.startMs);
    const pos = projectIso(cue.x, cue.y, cue.z, originX, originY);
    const sparks = [
      [-14, -16],
      [-7, -26],
      [0, -30],
      [8, -24],
      [14, -15],
    ];
    for (let i = 0; i < sparks.length; i++) {
      const [dx, dy] = sparks[i];
      const x = pos.sx + Math.round(dx * (0.4 + 0.6 * p));
      const y = pos.sy - LAYER_Z_PX + Math.round(dy * p);
      const col = (tick + i) % 2 === 0 ? PAL512.goldLight : PAL512.white;
      px(ctx, x, y - 1, 1, 3, col);
      px(ctx, x - 1, y, 3, 1, col);
    }
  }
}

export function drawForegroundEffect(
  ctx: CanvasRenderingContext2D,
  eff: StageEffect,
  originX: number,
  originY: number,
  safeMs: number,
  t: number,
  tick: number,
) {
  if (eff.type === "vortex_spear") {
    const stirX = Math.round(Math.cos(t * Math.PI * 4) * 5);
    const stirY = Math.round(Math.sin(t * Math.PI * 4) * 2.5);
    const from = projectIso(eff.fromX, eff.fromY, eff.fromZ, originX, originY);
    const to = projectIso(eff.targetX, eff.targetY, eff.targetZ, originX, originY);
    const vx = to.sx + stirX;
    const vy = to.sy + stirY;
    const pulse = tick % 3;

    drawIsoRipple(ctx, vx, vy, 18 + pulse * 2, 9 + pulse, PAL512.seaLight);
    drawIsoRipple(
      ctx,
      vx,
      vy,
      10 + pulse,
      5 + Math.floor(pulse / 2),
      PAL512.seaFoam,
    );
    fillIsoDiamond(ctx, vx, vy, 4, 2, PAL512.white);
    drawJeweledSpear(ctx, from.sx + 2, from.sy - 13, vx, vy, tick);
    return;
  }

  if (eff.type === "snowfall") {
    for (let i = 0; i < eff.density; i++) {
      const x = (i * 37 + Math.floor(safeMs / 120) * ((i % 2) + 1)) % STAGE_W;
      const y = (i * 23 + Math.floor(safeMs / 80) * ((i % 3) + 1)) % (STAGE_H - 14);
      px(ctx, x, y, 1, 1, i % 3 === 0 ? PAL512.white : PAL512.snowLeft);
    }
  }
}
