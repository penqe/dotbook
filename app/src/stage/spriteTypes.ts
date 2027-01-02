// Strict 16x24px isometric SD sprite types & 512-color (RGB 8-step) palette.

export type IsoFacing = "se" | "sw" | "ne" | "nw";
export type SpriteKey = `${IsoFacing}_0` | `${IsoFacing}_1` | "se_happy" | "sw_happy";
export type SpriteSet = Record<SpriteKey, readonly string[]>;

const RGB8 = [0, 36, 73, 109, 146, 182, 219, 255] as const;
const q = (r: number, g: number, b: number) => `rgb(${RGB8[r]},${RGB8[g]},${RGB8[b]})`;

export const ISO_SPRITE_PALETTE: Record<string, string> = {
  k: q(1, 1, 1),
  H: q(4, 3, 2),
  h: q(2, 1, 1),
  d: q(1, 1, 1),
  s: q(7, 6, 5),
  S: q(6, 5, 4),
  p: q(7, 4, 4),
  w: q(7, 7, 7),
  c: q(7, 7, 6),
  C: q(5, 5, 5),
  b: q(3, 5, 7),
  B: q(2, 4, 6),
  N: q(1, 2, 4),
  R: q(7, 4, 3),
  r: q(6, 2, 2),
  D: q(4, 1, 1),
  g: q(7, 7, 3),
  G: q(7, 6, 2),
  y: q(5, 4, 1),
  u: q(4, 3, 2),
  U: q(2, 1, 0),
  // Additional 512-color costume & hair tokens (Karamazov & future series)
  m: q(1, 1, 2), // jet-black monastic cassock / dark shade
  M: q(3, 3, 4), // slate shadow
  e: q(1, 4, 2), // military emerald green shade
  E: q(2, 5, 2), // bright military olive-emerald uniform
  v: q(5, 1, 2), // deep crimson-burgundy velvet
  V: q(6, 2, 3), // vibrant burgundy velvet
  z: q(6, 6, 6), // bright silver-gray coat / white-gray beard
  Z: q(4, 4, 5), // silver shade
  a: q(5, 2, 1), // rich chestnut hair
  A: q(3, 1, 1), // deep chestnut shade
  f: q(7, 5, 2), // bright golden-amber hair (Alyosha / Grushenka)
  l: q(5, 7, 7), // bright cyan-white spectacles lens (Ivan)
};
