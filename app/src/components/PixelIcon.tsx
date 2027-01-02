import { c512 } from "../stage/stageEngine";
import { ENTITY_ICON_SPRITES } from "./icons/entityIcons";
import { UI_ICON_SPRITES } from "./icons/uiIcons";

/**
 * 12x12 pixel art icons using the strict 512-color (RGB 8-level) palette.
 * Rendered as crisp integer-grid SVGs (no anti-aliasing, no OS emojis).
 */
const PALETTE: Record<string, string> = {
  k: c512(1, 1, 1), // ink
  w: c512(7, 7, 7), // white
  c: c512(7, 7, 6), // cream
  s: c512(7, 6, 5), // skin
  h: c512(2, 1, 1), // hair
  g: c512(7, 6, 2), // gold
  d: c512(5, 4, 1), // dark gold
  r: c512(6, 2, 2), // vermilion
  p: c512(7, 4, 5), // pink
  b: c512(2, 4, 6), // blue
  l: c512(4, 6, 7), // light blue
  e: c512(3, 5, 2), // emerald/grass
  f: c512(2, 4, 2), // forest dark
  n: c512(5, 3, 2), // brown/wood
  a: c512(7, 6, 4), // sand
  v: c512(5, 3, 6), // violet
  o: c512(7, 4, 1), // orange
  m: c512(4, 4, 4), // gray
};

const SPRITES: Record<string, readonly string[]> = {
  ...UI_ICON_SPRITES,
  ...ENTITY_ICON_SPRITES,
};

export const PIXEL_ICON_PALETTE = PALETTE;

export function resolvePixelIconRows(name: string): readonly string[] {
  return (
    SPRITES[name] ??
    (name.startsWith("place:")
      ? SPRITES["place:onogoro"]
      : name.startsWith("deity:")
        ? SPRITES["deity:izanagi"]
        : name.startsWith("person:")
          ? SPRITES.person_default
          : name.startsWith("item:")
            ? SPRITES.item_default
            : name.startsWith("concept:")
              ? SPRITES["concept:matanona"]
              : SPRITES.locked)
  );
}

interface PixelIconProps {
  name: string;
  size?: number;
  className?: string;
}

export function PixelIcon({ name, size = 18, className }: PixelIconProps) {
  const rows = resolvePixelIconRows(name);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className ? `pixel-icon ${className}` : "pixel-icon"}
    >
      {rows.map((row, y) =>
        Array.from(row).map((ch, x) => {
          const fill = PALETTE[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
        }),
      )}
    </svg>
  );
}
