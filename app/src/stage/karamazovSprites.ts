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
 * for The Brothers Karamazov cast, shared 1-to-1 across BitmapView and LORE
 * miniature diorama specimens via `spriteRegistry.ts`:
 *  - fyodor:     bald shiny crown + white side tufts + white goatee + crimson velvet coat + gold vest
 *  - dmitri:     green peaked military cap w/ gold badge + chestnut mustache + bright emerald uniform + gold epaulets + crimson sash
 *  - ivan:       sleek black hair + gleaming cyan-white spectacles + bright silver-gray overcoat + white cravat + blue waistcoat
 *  - alyosha:    warm golden-amber hair + jet-black novice cassock + bright gold pectoral cross
 *  - zosima:     pure white hair + long cascading white beard + dark monastic robe + gold/white stole
 *  - grushenka:  golden braided hair + vivid crimson Russian shawl & dress
 *  - katerina:   stately dark hair w/ ivory ribbon + royal blue aristocratic gown
 *  - smerdyakov: slicked dark hair + slate coat + crisp white cook's apron
 */
export function buildKaramazovSprites(
  maleBase: SpriteSet,
  femaleBase: SpriteSet,
): Record<string, SpriteSet> {
  // 1. Fyodor Karamazov: bald dome, white side hair & goatee, crimson velvet coat, flashy gold waistcoat
  const fyodor = remapSpriteSet(
    maleBase,
    {
      H: "w", // white side hair tufts
      h: "z",
      d: "Z",
      c: "V", // vibrant burgundy-crimson velvet coat
      C: "v",
      b: "g", // flashy gold waistcoat
      B: "G",
      N: "y",
      w: "g",
    },
    (key, g) => {
      // Wide shiny bald crown (rows 2..5) leaving bushy white tufts only on the sides
      for (const y of [2, 3, 4]) {
        for (let x = 5; x <= 10; x++) {
          if (g[y][x] === "w" || g[y][x] === "z") g[y][x] = "s";
        }
      }
      setPx(g, 7, 3, "c"); // tiny forehead gleam
      // White goatee + flashy gold chest button on front poses
      if (key.startsWith("se")) {
        setPx(g, 8, 12, "w");
        setPx(g, 9, 12, "w");
        setPx(g, 10, 12, "z");
        setPx(g, 8, 13, "w");
        setPx(g, 8, 15, "g");
        setPx(g, 8, 16, "g");
      } else if (key.startsWith("sw")) {
        setPx(g, 5, 12, "z");
        setPx(g, 6, 12, "w");
        setPx(g, 7, 12, "w");
        setPx(g, 7, 13, "w");
        setPx(g, 7, 15, "g");
        setPx(g, 7, 16, "g");
      }
    },
  );

  // 2. Dmitri (Mitya): peaked military cap, chestnut hair & mustache, emerald-green uniform, gold epaulets, crimson sash
  const dmitri = remapSpriteSet(
    maleBase,
    {
      H: "a", // warm chestnut hair below cap
      h: "A",
      d: "k",
      c: "E", // bright emerald-olive officer coat
      C: "e",
      b: "r", // bold crimson officer belt/sash
      B: "r",
      N: "D",
      g: "g", // gleaming gold epaulets & buttons
      G: "g",
      w: "r", // crimson collar
      u: "k", // black military boots
      U: "k",
    },
    (key, g) => {
      // Sculpt a crisp peaked military officer cap (rows 1..5) with gold cockade & black visor
      for (let x = 5; x <= 10; x++) {
        setPx(g, x, 1, "k");
        setPx(g, x, 2, "E");
        setPx(g, x, 3, "E");
        setPx(g, x, 4, "e");
      }
      setPx(g, 4, 2, "k");
      setPx(g, 11, 2, "k");
      setPx(g, 4, 3, "e");
      setPx(g, 11, 3, "e");
      // Red cap band & gold emblem
      for (let x = 4; x <= 11; x++) setPx(g, x, 5, "r");
      if (key.startsWith("se")) {
        setPx(g, 8, 3, "g");
        setPx(g, 9, 3, "g");
        // Black cap visor jutting forward-right
        for (let x = 7; x <= 12; x++) setPx(g, x, 6, "k");
        // Bold chestnut mustache
        setPx(g, 8, 11, "A");
        setPx(g, 9, 11, "a");
        setPx(g, 10, 11, "A");
        // Bright gold epaulets on shoulders
        setPx(g, 4, 13, "g");
        setPx(g, 5, 13, "g");
        setPx(g, 10, 13, "g");
        setPx(g, 11, 13, "g");
      } else if (key.startsWith("sw")) {
        setPx(g, 6, 3, "g");
        setPx(g, 7, 3, "g");
        // Black cap visor jutting forward-left
        for (let x = 3; x <= 8; x++) setPx(g, x, 6, "k");
        // Bold chestnut mustache
        setPx(g, 5, 11, "A");
        setPx(g, 6, 11, "a");
        setPx(g, 7, 11, "A");
        // Bright gold epaulets on shoulders
        setPx(g, 4, 13, "g");
        setPx(g, 5, 13, "g");
        setPx(g, 10, 13, "g");
        setPx(g, 11, 13, "g");
      } else {
        // Back view: cap band + epaulets
        setPx(g, 4, 13, "g");
        setPx(g, 5, 13, "g");
        setPx(g, 10, 13, "g");
        setPx(g, 11, 13, "g");
      }
    },
  );

  // 3. Ivan (Vanya): sleek black hair, bright round spectacles, silver-gray overcoat, white cravat, royal blue waistcoat
  const ivan = remapSpriteSet(
    maleBase,
    {
      H: "h", // sleek jet-black intellectual hair
      h: "d",
      d: "k",
      c: "z", // bright silver-light-gray tailored coat (stands out crisply!)
      C: "C",
      b: "b", // royal blue waistcoat band
      B: "B",
      N: "N",
      g: "w", // crisp white shirt & cravat
      G: "w",
      w: "w",
      u: "k",
      U: "k",
    },
    (key, g) => {
      // Gleaming intellectual spectacles across the eyes + crisp white scarf/cravat
      if (key.startsWith("se")) {
        setPx(g, 7, 9, "k");
        setPx(g, 8, 9, "l");
        setPx(g, 9, 9, "k");
        setPx(g, 10, 9, "l");
        setPx(g, 11, 9, "k");
        setPx(g, 8, 10, "w");
        setPx(g, 10, 10, "w");
        // Crisp white cravat down center chest
        setPx(g, 8, 13, "w");
        setPx(g, 8, 14, "w");
        setPx(g, 8, 15, "w");
      } else if (key.startsWith("sw")) {
        setPx(g, 4, 9, "k");
        setPx(g, 5, 9, "l");
        setPx(g, 6, 9, "k");
        setPx(g, 7, 9, "l");
        setPx(g, 8, 9, "k");
        setPx(g, 5, 10, "w");
        setPx(g, 7, 10, "w");
        // Crisp white cravat down center chest
        setPx(g, 7, 13, "w");
        setPx(g, 7, 14, "w");
        setPx(g, 7, 15, "w");
      }
    },
  );

  // 4. Alyosha (Alexey): warm golden-amber hair, jet-black novice cassock, bright gold cross
  const alyosha = remapSpriteSet(
    maleBase,
    {
      H: "f", // bright golden-amber soft hair (immediately distinct from Dmitri & Ivan!)
      h: "G",
      d: "y",
      c: "m", // jet-black novice cassock
      C: "k",
      b: "m",
      B: "k",
      N: "k",
      g: "g", // bright gold pectoral cross & cord
      G: "g",
      w: "g",
      u: "k",
      U: "k",
    },
    (key, g) => {
      // Prominent gleaming golden cross on the dark cassock chest
      if (key.startsWith("se")) {
        setPx(g, 8, 13, "g");
        setPx(g, 8, 14, "g");
        setPx(g, 8, 15, "g");
        setPx(g, 8, 16, "g");
        setPx(g, 7, 14, "g");
        setPx(g, 9, 14, "g");
      } else if (key.startsWith("sw")) {
        setPx(g, 7, 13, "g");
        setPx(g, 7, 14, "g");
        setPx(g, 7, 15, "g");
        setPx(g, 7, 16, "g");
        setPx(g, 6, 14, "g");
        setPx(g, 8, 14, "g");
      }
    },
  );

  // 5. Elder Zosima: luminous pure-white hair & long flowing white beard, dark robe + bright gold & white stole
  const zosima = remapSpriteSet(
    maleBase,
    {
      H: "w", // pure white hair
      h: "z",
      d: "Z",
      c: "m", // dark monastic robe
      C: "k",
      b: "g", // ornate gold stole
      B: "g",
      N: "G",
      g: "g",
      G: "w",
      u: "k",
      U: "k",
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
          [9, 12, "w"],
          [10, 12, "z"],
          [7, 13, "w"],
          [8, 13, "w"],
          [9, 13, "z"],
          [8, 14, "w"],
          [9, 14, "z"],
          [8, 15, "w"],
          [8, 16, "z"],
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
          [6, 12, "w"],
          [7, 12, "w"],
          [8, 12, "w"],
          [6, 13, "z"],
          [7, 13, "w"],
          [8, 13, "w"],
          [6, 14, "z"],
          [7, 14, "w"],
          [7, 15, "w"],
          [7, 16, "z"],
        ] as const) {
          setPx(g, x, y, ch);
        }
      }
    },
  );

  // 6. Grushenka: golden-honey braided hair, vibrant crimson Russian shawl & dress
  const grushenka = remapSpriteSet(femaleBase, {
    H: "f",
    h: "G",
    d: "y",
    c: "r",
    C: "v",
    r: "r",
    R: "V",
    D: "D",
    g: "w",
    G: "g",
  });

  // 7. Katerina: stately dark hair w/ white hair ribbon, royal blue aristocratic gown
  const katerina = remapSpriteSet(femaleBase, {
    H: "h",
    h: "d",
    d: "k",
    c: "w",
    C: "z",
    R: "b",
    r: "B",
    D: "N",
    g: "w",
    G: "w",
  });

  // 8. Smerdyakov: slicked dark hair, pale complexion, crisp dark waistcoat & white cook's apron
  const smerdyakov = remapSpriteSet(
    maleBase,
    {
      H: "h",
      h: "d",
      d: "k",
      s: "c", // slightly paler complexion
      S: "s",
      c: "M", // slate-charcoal servant coat
      C: "m",
      b: "w", // crisp white cook's apron
      B: "z",
      N: "Z",
      g: "w", // white collar
      G: "z",
      w: "w",
      u: "k",
      U: "k",
    },
    (key, g) => {
      // Crisp white cook apron center strip on front poses
      if (key.startsWith("se")) {
        for (const y of [14, 15, 16, 17, 18]) {
          setPx(g, 7, y, "w");
          setPx(g, 8, y, "w");
          setPx(g, 9, y, "z");
        }
      } else if (key.startsWith("sw")) {
        for (const y of [14, 15, 16, 17, 18]) {
          setPx(g, 6, y, "z");
          setPx(g, 7, y, "w");
          setPx(g, 8, y, "w");
        }
      }
    },
  );

  return {
    fyodor,
    dmitri,
    ivan,
    alyosha,
    zosima,
    grushenka,
    katerina,
    smerdyakov,
  };
}
