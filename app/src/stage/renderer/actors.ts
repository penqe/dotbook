import type {
  ActorCarry,
  ActorKeyframe,
  ActorPose,
  StageActor,
  StageEmoteKind,
} from "@dotbook/core";
import { PAL512 } from "../blockCatalog";
import { fillIsoDiamond, px } from "../isoPrimitives";
import {
  ISO_SPRITE_PALETTE,
  ISO_SPRITES,
  type IsoFacing,
  type SpriteKey,
} from "../isoSprites";
import { drawHirukoBaby, drawJeweledSpear } from "./effects";
import { SPEAR_FIXED_LEN } from "./metrics";

/** Draws an expressive 16x24 Pattern D isometric SD sprite with acting poses & held props. */
export function drawIsoCharacter(
  ctx: CanvasRenderingContext2D,
  spriteName: string,
  footX: number,
  footY: number,
  facing: IsoFacing,
  pose: ActorPose,
  stepFrame: number,
  hopPx: number,
  breathTick: number,
  shadowCol: string = PAL512.woodLeft,
  carrying?: ActorCarry,
) {
  const shadowRx = hopPx > 1 ? 4 : 5;
  fillIsoDiamond(ctx, footX, footY, shadowRx, 2, shadowCol);

  const spriteSet =
    ISO_SPRITES[spriteName as keyof typeof ISO_SPRITES] ?? ISO_SPRITES.izanagi;

  let key: SpriteKey;
  if (pose === "happy" || pose === "raise") {
    key = facing === "sw" || facing === "nw" ? "sw_happy" : "se_happy";
  } else if (pose === "walk") {
    const walkIdx = Math.abs(Math.floor(stepFrame)) % 2;
    key = `${facing}_${walkIdx}` as SpriteKey;
  } else {
    key = `${facing}_0` as SpriteKey;
  }

  const rows = spriteSet[key] ?? spriteSet.se_0;
  const ox = Math.round(footX - 8);
  const idleBob = pose === "idle" && breathTick % 4 === 0 ? 1 : 0;
  const happyBob = pose === "happy" && breathTick % 2 === 0 ? -1 : 0;
  const griefSob = pose === "grief" && breathTick % 2 === 0 ? 1 : 0;
  const oy = Math.round(footY - 21 - hopPx + happyBob);

  // If carrying the fixed-length jeweled spear across the shoulder, draw rear shaft first
  if (carrying === "spear") {
    const dirX = facing === "sw" || facing === "nw" ? -1 : 1;
    const handX = footX + dirX * 3;
    const handY = footY - 9 - hopPx;
    const angle = dirX > 0 ? -1.05 : -2.09; // ~60 deg angled up over shoulder
    const buttX = handX - Math.cos(angle) * 10;
    const buttY = handY - Math.sin(angle) * 10;
    const tipX = handX + Math.cos(angle) * (SPEAR_FIXED_LEN - 10);
    const tipY = handY + Math.sin(angle) * (SPEAR_FIXED_LEN - 10);
    drawJeweledSpear(ctx, buttX, buttY, tipX, tipY, breathTick);
  }

  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    const rowDy =
      pose === "grief" && y < 14
        ? 2 + griefSob
        : pose === "bow" && y < 14
          ? 1
          : pose === "idle" && y < 13
            ? idleBob
            : 0;
    const rowDx =
      pose === "grief" && y < 12 && breathTick % 4 === 1 ? 1 : 0;
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === ".") continue;
      const col = ISO_SPRITE_PALETTE[ch];
      if (col) px(ctx, ox + x + rowDx, oy + y + rowDy, 1, 1, col);
    }
  }

  // Animated falling pixel teardrops during deep grief
  if (pose === "grief") {
    const tearPhase = breathTick % 3;
    const faceSide = facing === "sw" || facing === "nw" ? -2 : 2;
    const tx = Math.round(footX + faceSide);
    const ty = Math.round(oy + 11 + griefSob + tearPhase * 2);
    px(ctx, tx, ty, 1, 2, PAL512.seaLight);
    px(ctx, tx, ty, 1, 1, PAL512.white);
    if (tearPhase >= 1) {
      px(ctx, tx - faceSide, ty - 2, 1, 2, PAL512.seaLight);
    }
  }

  // If cradling swaddled baby Hiruko in arms, draw at proper SD proportion in front of torso
  if (carrying === "baby") {
    const dirX = facing === "sw" || facing === "nw" ? -4 : 4;
    const bx = Math.round(footX + dirX);
    const by = Math.round(footY - 9 - hopPx + (pose === "bow" ? 2 : 0));
    drawHirukoBaby(ctx, bx, by);
  }
}

export function drawEmote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: StageEmoteKind,
  tick: number,
) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const w = type === "..." ? 13 : 10;

  px(ctx, ix, iy, w, 9, PAL512.white);
  px(ctx, ix, iy, w, 1, PAL512.ink);
  px(ctx, ix, iy + 8, w, 1, PAL512.ink);
  px(ctx, ix, iy, 1, 9, PAL512.ink);
  px(ctx, ix + w - 1, iy, 1, 9, PAL512.ink);
  px(ctx, ix + Math.floor(w / 2) - 1, iy + 9, 2, 2, PAL512.white);
  px(ctx, ix + Math.floor(w / 2) - 1, iy + 11, 2, 1, PAL512.ink);

  if (type === "!") {
    px(ctx, ix + 4, iy + 2, 2, 3, PAL512.vermilion);
    px(ctx, ix + 4, iy + 6, 2, 1, PAL512.vermilion);
  } else if (type === "?") {
    px(ctx, ix + 3, iy + 2, 4, 1, PAL512.blueCloth);
    px(ctx, ix + 6, iy + 3, 1, 1, PAL512.blueCloth);
    px(ctx, ix + 4, iy + 4, 2, 1, PAL512.blueCloth);
    px(ctx, ix + 4, iy + 6, 2, 1, PAL512.blueCloth);
  } else if (type === "heart") {
    px(ctx, ix + 2, iy + 2, 2, 2, PAL512.vermilion);
    px(ctx, ix + 6, iy + 2, 2, 2, PAL512.vermilion);
    px(ctx, ix + 2, iy + 3, 6, 2, PAL512.vermilion);
    px(ctx, ix + 3, iy + 5, 4, 1, PAL512.vermilion);
    px(ctx, ix + 4, iy + 6, 2, 1, PAL512.vermilion);
  } else if (type === "...") {
    const lit = (tick % 3) + 1;
    for (let d = 0; d < lit; d++) {
      px(ctx, ix + 2 + d * 3, iy + 4, 2, 2, PAL512.ink);
    }
  } else if (type === "sweat") {
    const dy = tick % 2;
    px(ctx, ix + 4, iy + 2 + dy, 2, 1, PAL512.seaLight);
    px(ctx, ix + 3, iy + 3 + dy, 4, 2, PAL512.seaLight);
    px(ctx, ix + 4, iy + 3 + dy, 1, 1, PAL512.white);
    px(ctx, ix + 4, iy + 5 + dy, 2, 1, PAL512.blueCloth);
  } else if (type === "tear") {
    // Twin falling glistening teardrops for deep grief
    const dy1 = tick % 2;
    const dy2 = (tick + 1) % 2;
    px(ctx, ix + 2, iy + 2 + dy1, 2, 3, PAL512.seaLight);
    px(ctx, ix + 2, iy + 2 + dy1, 1, 1, PAL512.white);
    px(ctx, ix + 2, iy + 4 + dy1, 2, 1, PAL512.blueCloth);
    px(ctx, ix + 6, iy + 2 + dy2, 2, 3, PAL512.seaLight);
    px(ctx, ix + 6, iy + 2 + dy2, 1, 1, PAL512.white);
    px(ctx, ix + 6, iy + 4 + dy2, 2, 1, PAL512.blueCloth);
  } else {
    px(ctx, ix + 4, iy + 2, 2, 5, PAL512.gold);
    px(ctx, ix + 2, iy + 4, 6, 1, PAL512.gold);
  }
}

export function facingFromGridDelta(dx: number, dy: number, fallback: IsoFacing): IsoFacing {
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return fallback;
  const sdx = dx - dy;
  const sdy = dx + dy;
  return sdx >= 0 ? (sdy >= 0 ? "se" : "ne") : sdy >= 0 ? "sw" : "nw";
}

export function sampleDiamondOrbit(
  centerX: number,
  centerY: number,
  radius: number,
  clockwise: boolean,
  phase: number,
): { gx: number; gy: number; facing: IsoFacing } {
  const verts = clockwise
    ? [
        { x: centerX + radius, y: centerY + radius },
        { x: centerX - radius, y: centerY + radius },
        { x: centerX - radius, y: centerY - radius },
        { x: centerX + radius, y: centerY - radius },
      ]
    : [
        { x: centerX + radius, y: centerY + radius },
        { x: centerX + radius, y: centerY - radius },
        { x: centerX - radius, y: centerY - radius },
        { x: centerX - radius, y: centerY + radius },
      ];
  const wrapped = ((phase % 1) + 1) % 1;
  const seg = Math.floor(wrapped * 4);
  const u = wrapped * 4 - seg;
  const a = verts[seg % 4];
  const b = verts[(seg + 1) % 4];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    gx: a.x + dx * u,
    gy: a.y + dy * u,
    facing: facingFromGridDelta(dx, dy, "se"),
  };
}

export interface ResolvedActorState {
  gx: number;
  gy: number;
  gz: number;
  facing: IsoFacing;
  pose: ActorPose;
  hopPx: number;
  emote?: StageEmoteKind;
  carrying?: ActorCarry;
}

export function resolveTimelineActor(
  actor: StageActor,
  timeline: ActorKeyframe[],
  loopMs: number,
): ResolvedActorState {
  let idx = 0;
  for (let i = 0; i < timeline.length - 1; i++) {
    if (loopMs >= timeline[i].atMs) {
      idx = i;
    } else {
      break;
    }
  }

  const k0 = timeline[idx];
  const k1 = timeline[Math.min(idx + 1, timeline.length - 1)];
  const span = Math.max(1, k1.atMs - k0.atMs);
  const u =
    idx === timeline.length - 1
      ? 0
      : Math.max(0, Math.min(1, (loopMs - k0.atMs) / span));

  const z0 = k0.z ?? actor.z;
  const z1 = k1.z ?? z0;
  const gz = z0 + (z1 - z0) * u;

  if (k0.orbit && idx < timeline.length - 1) {
    const startPhase = (k0.orbit.startCorner ?? 0) / 4;
    const phase = startPhase + u * (k0.orbit.turns ?? 1);
    const orb = sampleDiamondOrbit(
      k0.orbit.centerX,
      k0.orbit.centerY,
      k0.orbit.radius,
      k0.orbit.clockwise,
      phase,
    );
    return {
      gx: orb.gx,
      gy: orb.gy,
      gz,
      facing: orb.facing,
      pose: "walk",
      hopPx: 0,
      emote: k0.emote,
      carrying: k0.carrying,
    };
  }

  const dx = k1.x - k0.x;
  const dy = k1.y - k0.y;
  const moving = idx < timeline.length - 1 && Math.hypot(dx, dy) > 0.05;

  const gx = k0.x + dx * u;
  const gy = k0.y + dy * u;
  const facing =
    moving && !k0.facing
      ? facingFromGridDelta(dx, dy, actor.facing)
      : (k0.facing ?? actor.facing);
  const pose: ActorPose = k0.pose ?? (moving ? "walk" : "idle");

  const hopMax = k0.hopPx ?? (pose === "shock" ? 3 : 0);
  const hopPx =
    hopMax > 0 ? Math.round(Math.sin(Math.min(1, u * 2.2) * Math.PI) * hopMax) : 0;

  return {
    gx,
    gy,
    gz,
    facing,
    pose,
    hopPx: Math.max(0, hopPx),
    emote: k0.emote,
    carrying: k0.carrying,
  };
}

export function resolveLegacyActorPose(
  actor: StageActor,
  t: number,
  tick: number,
): ResolvedActorState {
  let gx = actor.x;
  let gy = actor.y;
  let facing: IsoFacing = actor.facing;
  let pose: ActorPose = actor.happy ? "happy" : "idle";

  if (actor.orbit) {
    const {
      centerX,
      centerY,
      radius,
      clockwise,
      meetRatio,
      meetX,
      meetY,
      meetFacing,
    } = actor.orbit;

    if (t > meetRatio) {
      gx = meetX;
      gy = meetY;
      facing = meetFacing;
      pose = "happy";
    } else {
      const orb = sampleDiamondOrbit(
        centerX,
        centerY,
        radius,
        clockwise,
        t / meetRatio,
      );
      gx = orb.gx;
      gy = orb.gy;
      facing = orb.facing;
      pose = "walk";
    }
  }

  if (actor.turnFacingAfterRatio && t > actor.turnFacingAfterRatio.ratio) {
    facing = actor.turnFacingAfterRatio.facing;
  }
  if (actor.happyAfterRatio !== undefined && t > actor.happyAfterRatio) {
    pose = "happy";
  }

  let emote: StageEmoteKind | undefined;
  if (actor.emote) {
    const after = actor.emote.afterRatio ?? 0;
    const until = actor.emote.untilRatio ?? 1.01;
    if (t >= after && t <= until) {
      emote =
        actor.emote.alternateWith && tick % 2 === 1
          ? actor.emote.alternateWith
          : actor.emote.kind;
    }
  }

  return { gx, gy, gz: actor.z, facing, pose, hopPx: 0, emote };
}
