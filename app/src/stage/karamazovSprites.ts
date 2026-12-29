import type { SpriteKey } from "./isoSprites";

type SpriteSet = Record<SpriteKey, readonly string[]>;

function remapSpriteSet(
  base: SpriteSet,
  colorMap: Record<string, string>,
  sculpt?: (key: SpriteKey, grid: string[][]) => void,
): SpriteSet {
  const result = {} as Record<SpriteKey, string[]>;
  for (const key of Object.keys(base) as SpriteKey[]) {
    const grid = base[key].map((row) =>
      Array.from(row).map((ch) => colorMap[ch] ?? ch),
    );
    if (sculpt) {
      sculpt(key, grid);
    }
    result[key] = grid.map((r) => r.join(""));
  }
  return result;
}

function setPx(grid: string[][], x: number, y: number, ch: string) {
  if (y >= 0 && y < grid.length && x >= 0 && x < grid[y].length) {
    grid[y][x] = ch;
  }
}

/**
 * Generates strict 16x24 Pattern D (Pitch 24deg, 512-color) isometric SD sprites
 * for The Brothers Karamazov cast by palette-remapping and sculpting hair, beards,
 * robes, coats, and silhouettes from the verified 3D-projected base templates.
 */
export function buildKaramazovSprites(
  maleBase: SpriteSet,
  femaleBase: SpriteSet,
): Record<string, SpriteSet> {
  // 1. Fyodor Karamazov: balding silver-gray crown, burgundy velvet coat, flashy gold waistcoat
  const fyodor = remapSpriteSet(
    maleBase,
    {
      H: "z", // silver-gray hair tufts
      h: "Z", // darker gray hair shade
      c: "V", // burgundy velvet coat
      C: "v", // burgundy shade
      b: "g", // flashy gold vest trim
      B: "G",
      N: "y",
      w: "c",
    },
    (key, g) => {
      // Balding crown gleam on top of head (rows 2..4)
      for (const y of [2, 3]) {
        for (let x = 6; x <= 9; x++) {
          if (g[y][x] === "z" || g[y][x] === "Z") g[y][x] = "s";
        }
      }
      // Subtle graying goatee on front-facing frames
      if (key.startsWith("se")) {
        setPx(g, 9, 12, "z");
        setPx(g, 10, 12, "Z");
      } else if (key.startsWith("sw")) {
        setPx(g, 5, 12, "Z");
        setPx(g, 6, 12, "z");
      }
    },
  );

  // 2. Dmitri (Mitya): chestnut hair, officer dark-green coat, crimson sash, gold epaulets
  const dmitri = remapSpriteSet(
    maleBase,
    {
      H: "a", // warm chestnut hair
      h: "A", // deep chestnut shade
      c: "E", // military olive-green coat
      C: "e", // dark green shade
      b: "R", // officer crimson belt/trim
      B: "r",
      N: "D",
      g: "g", // gold epaulets & buttons
      G: "G",
      u: "k", // tall officer boots
      U: "k",
    },
    (key, g) => {
      // Officer mustache accent on front-facing frames
      if (key.startsWith("se")) {
        setPx(g, 9, 11, "A");
        setPx(g, 10, 11, "a");
      } else if (key.startsWith("sw")) {
        setPx(g, 5, 11, "a");
        setPx(g, 6, 11, "A");
      }
    },
  );

  // 3. Ivan (Vanya): dark intellectual hair, charcoal overcoat, crisp white cravat
  const ivan = remapSpriteSet(
    maleBase,
    {
      H: "h", // dark neat hair
      h: "d",
      c: "M", // charcoal-slate tailored overcoat
      C: "m", // deep charcoal shade
      b: "B", // muted navy waistcoat band
      B: "N",
      N: "m",
      g: "w", // crisp white collar/cravat
      G: "C",
      w: "w",
      u: "m",
      U: "k",
    },
  );

  // 4. Alyosha (Alexey): warm brown hair, dark novice cassock, bright gold cross/cord
  const alyosha = remapSpriteSet(
    maleBase,
    {
      H: "H", // warm light brown hair
      h: "h",
      c: "m", // dark monastic novice cassock
      C: "d", // deep cassock shade
      b: "m",
      B: "d",
      N: "k",
      g: "g", // bright gold pectoral cross
      G: "G",
      w: "g",
    },
    (key, g) => {
      // Clean small golden cross glint on chest for front poses
      if (key.startsWith("se")) {
        setPx(g, 8, 14, "g");
        setPx(g, 8, 15, "g");
        setPx(g, 7, 14, "G");
        setPx(g, 9, 14, "G");
      } else if (key.startsWith("sw")) {
        setPx(g, 7, 14, "g");
        setPx(g, 7, 15, "g");
        setPx(g, 6, 14, "G");
        setPx(g, 8, 14, "G");
      }
    },
  );

  // 5. Elder Zosima: luminous silver-white hair & long flowing white beard, dark robe + gold stole
  const zosima = remapSpriteSet(
    maleBase,
    {
      H: "w", // silver-white hair
      h: "z", // soft silver shade
      d: "Z",
      c: "m", // dark elder monastic robe
      C: "k",
      b: "g", // gold-embroidered stole (epitrachelion)
      B: "G",
      N: "y",
      g: "g",
      G: "G",
    },
    (key, g) => {
      // Sculpt a dignified long white beard cascading down the front chest
      if (key.startsWith("se")) {
        for (const [x, y, ch] of [
          [7, 11, "w"],
          [8, 11, "w"],
          [9, 11, "w"],
          [10, 11, "z"],
          [7, 12, "w"],
          [8, 12, "w"],
          [9, 12, "z"],
          [10, 12, "z"],
          [7, 13, "w"],
          [8, 13, "w"],
          [9, 13, "z"],
          [8, 14, "w"],
          [9, 14, "z"],
          [8, 15, "z"],
        ] as const) {
          setPx(g, x, y, ch);
        }
      } else if (key.startsWith("sw")) {
        for (const [x, y, ch] of [
          [5, 11, "z"],
          [6, 11, "w"],
          [7, 11, "w"],
          [8, 11, "w"],
          [5, 12, "z"],
          [6, 12, "z"],
          [7, 12, "w"],
          [8, 12, "w"],
          [6, 13, "z"],
          [7, 13, "w"],
          [8, 13, "w"],
          [6, 14, "z"],
          [7, 14, "w"],
          [7, 15, "z"],
        ] as const) {
          setPx(g, x, y, ch);
        }
      }
    },
  );

  // 6. Grushenka: golden-honey hair, vibrant crimson Russian shawl/dress
  const grushenka = remapSpriteSet(femaleBase, {
    H: "f", // warm golden-honey hair
    h: "G",
    d: "y",
    c: "R", // warm crimson shawl & bodice
    C: "r",
    r: "r",
    R: "V",
    D: "D",
    g: "g",
    G: "w",
  });

  // 7. Katerina: stately dark hair, royal blue aristocratic gown with ivory collar
  const katerina = remapSpriteSet(femaleBase, {
    H: "h",
    h: "d",
    c: "w", // ivory blouse/collar
    C: "C",
    R: "b", // royal blue gown
    r: "B",
    D: "N",
    g: "g",
    G: "w",
  });

  return {
    fyodor,
    dmitri,
    ivan,
    alyosha,
    zosima,
    grushenka,
    katerina,
  };
}
