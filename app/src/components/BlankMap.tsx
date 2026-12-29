import { useEffect, useMemo, useRef } from "react";
import type {
  CompiledBook,
  CompiledChapter,
  MapFogStyle,
  MapPin,
  MapTheme,
  MapTileKind,
  ReadingProgress,
} from "@dotbook/core";
import { getMapPinStates } from "@dotbook/core";
import { c512 } from "../stage/stageEngine";

interface BlankMapProps {
  book: CompiledBook;
  chapter: CompiledChapter;
  progress: ReadingProgress;
  onInspectEntity: (entityId: string) => void;
}

const DEFAULT_COLS = 30;
const DEFAULT_ROWS = 22;
const DEFAULT_TILE = 8;

// Strict 512-color (RGB 8-step) RPG overworld & town map palette
const M = {
  ink: c512(1, 1, 1),
  white: c512(7, 7, 7),
  // Archipelago (sea / sky / islands)
  sky: c512(4, 6, 7),
  skyLight: c512(6, 7, 7),
  sea: c512(1, 3, 5),
  seaWave: c512(2, 4, 6),
  fog: c512(6, 6, 6),
  fogLight: c512(7, 7, 7),
  fogShade: c512(5, 5, 6),
  sand: c512(7, 6, 4),
  grass: c512(3, 5, 2),
  grassLight: c512(4, 6, 3),
  forest: c512(2, 4, 2),
  gold: c512(7, 6, 2),
  goldDark: c512(5, 4, 1),
  vermilion: c512(6, 2, 2),
  // Snow & cobblestone town (e.g. Russian literature / winter streets)
  snow: c512(6, 7, 7),
  snowShade: c512(5, 6, 7),
  snowMistDark: c512(4, 5, 6),
  snowMistMid: c512(5, 6, 7),
  cobble: c512(4, 4, 5),
  cobbleLight: c512(5, 5, 6),
  cobbleDark: c512(3, 3, 4),
  ice: c512(3, 5, 7),
  iceLight: c512(5, 7, 7),
  roofRed: c512(5, 2, 2),
  roofSlate: c512(2, 3, 4),
  wallCream: c512(7, 6, 5),
  wood: c512(4, 2, 1),
  woodLight: c512(5, 3, 2),
  pineDark: c512(1, 3, 2),
  pineMid: c512(2, 4, 3),
  // Parchment / road / mountain
  parchment: c512(7, 6, 5),
  parchShade: c512(6, 5, 4),
  road: c512(5, 4, 3),
  roadLight: c512(6, 5, 4),
  stone: c512(4, 4, 4),
  stoneLight: c512(6, 6, 6),
  inkFogDark: c512(4, 4, 3),
  inkFogMid: c512(5, 5, 4),
  inkFogLight: c512(6, 6, 5),
};

function defaultBaseTile(theme: MapTheme): MapTileKind {
  switch (theme) {
    case "snow_town":
      return "snow_ground";
    case "parchment":
      return "parchment";
    case "forest_realm":
      return "meadow";
    case "archipelago":
    default:
      return "sea";
  }
}

function defaultFogStyle(theme: MapTheme): MapFogStyle {
  switch (theme) {
    case "snow_town":
      return "snow_mist";
    case "parchment":
      return "ink_fog";
    default:
      return "cloud";
  }
}

function defaultPinTileKind(pin: MapPin, theme: MapTheme): MapTileKind {
  if (pin.tile_kind) return pin.tile_kind;
  switch (pin.shape) {
    case "star":
      return "celestial";
    case "monastery":
      return "monastery";
    case "tavern":
      return "tavern";
    case "building":
      return "mansion";
    case "square":
      return "square";
    case "bridge":
      return "bridge";
    case "shrine":
      return theme === "archipelago" ? "island" : "shrine";
    default:
      return theme === "snow_town" ? "building" : "island";
  }
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  kind: MapTileKind,
  gx: number,
  gy: number,
  tile: number,
) {
  const x = gx * tile;
  const y = gy * tile;

  switch (kind) {
    case "sky":
      ctx.fillStyle = M.sky;
      ctx.fillRect(x, y, 8, 8);
      if ((gx + gy) % 5 === 0) {
        ctx.fillStyle = M.skyLight;
        ctx.fillRect(x + 2, y + 3, 4, 2);
      }
      break;

    case "sea":
      ctx.fillStyle = M.sea;
      ctx.fillRect(x, y, 8, 8);
      if ((gx + gy * 2) % 4 === 0) {
        ctx.fillStyle = M.seaWave;
        ctx.fillRect(x + 1, y + 3, 3, 1);
        ctx.fillRect(x + 4, y + 6, 3, 1);
      }
      break;

    case "snow_ground":
      ctx.fillStyle = M.snow;
      ctx.fillRect(x, y, 8, 8);
      if ((gx * 3 + gy) % 5 === 0) {
        ctx.fillStyle = M.snowShade;
        ctx.fillRect(x + 1, y + 5, 4, 1);
      }
      if ((gx + gy * 2) % 7 === 0) {
        ctx.fillStyle = M.white;
        ctx.fillRect(x + 5, y + 2, 2, 1);
      }
      break;

    case "cobble":
      ctx.fillStyle = M.cobbleDark;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.cobble;
      ctx.fillRect(x, y, 3, 3);
      ctx.fillRect(x + 4, y, 3, 3);
      ctx.fillRect(x + 2, y + 4, 3, 3);
      ctx.fillRect(x + 6, y + 4, 2, 3);
      ctx.fillRect(x, y + 4, 1, 3);
      if ((gx + gy) % 3 === 0) {
        ctx.fillStyle = M.cobbleLight;
        ctx.fillRect(x + 1, y + 1, 1, 1);
      }
      break;

    case "road":
      ctx.fillStyle = M.road;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.roadLight;
      ctx.fillRect(x + 1, y + 1, 6, 6);
      if ((gx + gy) % 2 === 0) {
        ctx.fillStyle = M.road;
        ctx.fillRect(x + 3, y + 4, 2, 1);
      }
      break;

    case "river":
      ctx.fillStyle = M.sea;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.seaWave;
      ctx.fillRect(x + 1, y + 2, 5, 1);
      ctx.fillRect(x + 2, y + 5, 4, 1);
      break;

    case "river_frozen":
      ctx.fillStyle = M.ice;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.iceLight;
      ctx.fillRect(x + 1, y + 2, 3, 1);
      ctx.fillRect(x + 3, y + 3, 2, 1);
      if ((gx + gy) % 3 === 0) {
        ctx.fillStyle = M.white;
        ctx.fillRect(x + 5, y + 5, 2, 1);
      }
      break;

    case "meadow":
      ctx.fillStyle = M.grass;
      ctx.fillRect(x, y, 8, 8);
      if ((gx + gy * 2) % 3 === 0) {
        ctx.fillStyle = M.grassLight;
        ctx.fillRect(x + 2, y + 2, 2, 1);
        ctx.fillRect(x + 5, y + 5, 1, 2);
      }
      break;

    case "forest_bg":
      ctx.fillStyle = M.pineDark;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.pineMid;
      ctx.fillRect(x + 2, y + 1, 4, 3);
      ctx.fillRect(x + 1, y + 4, 6, 2);
      if ((gx + gy) % 2 === 0) {
        ctx.fillStyle = M.snow;
        ctx.fillRect(x + 3, y + 1, 2, 1);
      }
      break;

    case "parchment":
      ctx.fillStyle = M.parchment;
      ctx.fillRect(x, y, 8, 8);
      if ((gx * 2 + gy) % 6 === 0) {
        ctx.fillStyle = M.parchShade;
        ctx.fillRect(x + 2, y + 3, 3, 1);
      }
      break;

    case "celestial":
      ctx.fillStyle = M.gold;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.white;
      ctx.fillRect(x + 1, y + 1, 6, 5);
      if ((gx + gy) % 2 === 0) {
        ctx.fillStyle = M.gold;
        ctx.fillRect(x + 3, y + 3, 2, 2);
      }
      break;

    case "island":
      ctx.fillStyle = M.sand;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.grass;
      ctx.fillRect(x + 1, y + 1, 6, 6);
      ctx.fillStyle = (gx + gy) % 3 === 0 ? M.forest : M.grassLight;
      ctx.fillRect(x + 2, y + 2, 2, 2);
      ctx.fillRect(x + 5, y + 4, 1, 2);
      break;

    case "mansion":
      ctx.fillStyle = M.roofSlate;
      ctx.fillRect(x, y, 8, 4);
      ctx.fillStyle = M.snow;
      ctx.fillRect(x + 1, y, 6, 1);
      ctx.fillStyle = M.wallCream;
      ctx.fillRect(x + 1, y + 4, 6, 4);
      ctx.fillStyle = M.gold;
      ctx.fillRect(x + 2, y + 5, 1, 2);
      ctx.fillRect(x + 5, y + 5, 1, 2);
      break;

    case "monastery":
      ctx.fillStyle = M.snowShade;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.gold;
      ctx.fillRect(x + 3, y, 2, 2);
      ctx.fillRect(x + 2, y + 2, 4, 2);
      ctx.fillStyle = M.white;
      ctx.fillRect(x + 1, y + 4, 6, 4);
      ctx.fillStyle = M.ink;
      ctx.fillRect(x + 3, y + 5, 2, 3);
      break;

    case "tavern":
      ctx.fillStyle = M.roofRed;
      ctx.fillRect(x, y, 8, 3);
      ctx.fillStyle = M.snow;
      ctx.fillRect(x + 1, y, 5, 1);
      ctx.fillStyle = M.wood;
      ctx.fillRect(x + 1, y + 3, 6, 5);
      ctx.fillStyle = M.gold;
      ctx.fillRect(x + 2, y + 4, 2, 2);
      ctx.fillStyle = M.woodLight;
      ctx.fillRect(x + 5, y + 5, 1, 3);
      break;

    case "building":
      ctx.fillStyle = M.roofSlate;
      ctx.fillRect(x + 1, y, 6, 3);
      ctx.fillStyle = M.wallCream;
      ctx.fillRect(x + 1, y + 3, 6, 4);
      ctx.fillStyle = M.gold;
      ctx.fillRect(x + 3, y + 4, 2, 2);
      ctx.fillStyle = M.cobbleDark;
      ctx.fillRect(x, y + 7, 8, 1);
      break;

    case "square":
      ctx.fillStyle = M.cobbleLight;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.cobbleDark;
      ctx.fillRect(x, y, 8, 1);
      ctx.fillRect(x, y + 7, 8, 1);
      ctx.fillStyle = M.gold;
      ctx.fillRect(x + 3, y + 3, 2, 2);
      break;

    case "bridge":
      ctx.fillStyle = M.wood;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.woodLight;
      ctx.fillRect(x + 1, y + 1, 6, 2);
      ctx.fillRect(x + 1, y + 5, 6, 2);
      ctx.fillStyle = M.ink;
      ctx.fillRect(x, y, 1, 8);
      ctx.fillRect(x + 7, y, 1, 8);
      break;

    case "shrine":
      ctx.fillStyle = M.grass;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.vermilion;
      ctx.fillRect(x + 1, y + 1, 6, 1);
      ctx.fillRect(x + 2, y + 2, 1, 5);
      ctx.fillRect(x + 5, y + 2, 1, 5);
      ctx.fillRect(x + 2, y + 3, 4, 1);
      break;

    case "mountain":
      ctx.fillStyle = M.stone;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.stoneLight;
      ctx.fillRect(x + 3, y + 1, 2, 2);
      ctx.fillRect(x + 2, y + 3, 4, 3);
      ctx.fillStyle = M.white;
      ctx.fillRect(x + 3, y + 1, 2, 1);
      break;

    case "forest":
      ctx.fillStyle = M.grass;
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = M.forest;
      ctx.fillRect(x + 2, y + 1, 4, 4);
      ctx.fillRect(x + 1, y + 3, 6, 3);
      ctx.fillStyle = M.wood;
      ctx.fillRect(x + 3, y + 6, 2, 2);
      break;
  }
}

function drawFogTile(
  ctx: CanvasRenderingContext2D,
  fogStyle: MapFogStyle,
  gx: number,
  gy: number,
  tile: number,
) {
  const x = gx * tile;
  const y = gy * tile;

  if (fogStyle === "snow_mist") {
    ctx.fillStyle = M.snowMistDark;
    ctx.fillRect(x, y, 8, 8);
    ctx.fillStyle = M.snowMistMid;
    ctx.fillRect(x + 1, y + 1, 6, 6);
    ctx.fillStyle = M.white;
    ctx.fillRect(x + 1, y + 1, 4, 2);
    if ((gx + gy) % 2 === 0) {
      ctx.fillRect(x + 5, y + 5, 1, 1);
    }
    return;
  }

  if (fogStyle === "ink_fog") {
    ctx.fillStyle = M.inkFogDark;
    ctx.fillRect(x, y, 8, 8);
    ctx.fillStyle = M.inkFogMid;
    ctx.fillRect(x + 1, y + 1, 6, 6);
    ctx.fillStyle = M.inkFogLight;
    ctx.fillRect(x + 1, y + 1, 5, 3);
    return;
  }

  // Default: 8-bit white/gray cloud tiles
  ctx.fillStyle = M.fogShade;
  ctx.fillRect(x, y, 8, 8);
  ctx.fillStyle = M.fog;
  ctx.fillRect(x + 1, y + 1, 6, 6);
  ctx.fillStyle = M.fogLight;
  ctx.fillRect(x + 1, y + 1, 5, 3);
  ctx.fillRect(x + 2, y + 4, 3, 1);
}

function resolvePinGridPos(
  pin: MapPin,
  mapWidth: number,
  mapHeight: number,
  cols: number,
  rows: number,
): { gx: number; gy: number } {
  if (pin.grid_pos) {
    return { gx: pin.grid_pos[0], gy: pin.grid_pos[1] };
  }
  const gx = Math.max(
    0.5,
    Math.min(cols - 1.5, (pin.x / Math.max(1, mapWidth)) * (cols - 1)),
  );
  const gy = Math.max(
    0.5,
    Math.min(rows - 1.5, (pin.y / Math.max(1, mapHeight)) * (rows - 1)),
  );
  return { gx, gy };
}

function resolvePinTiles(
  pin: MapPin,
  gx: number,
  gy: number,
  cols: number,
  rows: number,
): Array<[number, number]> {
  if (pin.tiles && pin.tiles.length > 0) {
    return pin.tiles;
  }
  // Automatic compact 2x2 footprint fallback around grid_pos when tiles aren't authored
  const cx = Math.max(0, Math.min(cols - 1, Math.round(gx)));
  const cy = Math.max(0, Math.min(rows - 1, Math.round(gy)));
  const tiles: Array<[number, number]> = [[cx, cy]];
  if (cx + 1 < cols) tiles.push([cx + 1, cy]);
  if (cy + 1 < rows) tiles.push([cx, cy + 1]);
  return tiles;
}

/**
 * Data-driven 8x8px tile 512-color RPG BlankMap:
 * Renders any book's world/town map solely from `book.map` (`map-coords.json`),
 * shrouding uncollected spots in theme-appropriate fog tiles and clearing them
 * as LORE is collected.
 */
export function BlankMap({
  book,
  chapter,
  progress,
  onInspectEntity,
}: BlankMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mapConfig = book.map;
  const cols = mapConfig.grid?.cols ?? DEFAULT_COLS;
  const rows = mapConfig.grid?.rows ?? DEFAULT_ROWS;
  const tile = mapConfig.grid?.tile_size ?? DEFAULT_TILE;
  const mapW = cols * tile;
  const mapH = rows * tile;
  const theme = mapConfig.theme ?? "archipelago";
  const fogStyle = mapConfig.fog_style ?? defaultFogStyle(theme);
  const baseTile = mapConfig.grid?.base_tile ?? defaultBaseTile(theme);

  const pinStates = useMemo(
    () => getMapPinStates(book, chapter, progress),
    [book, chapter, progress],
  );
  const collectedSet = useMemo(
    () => new Set(progress.collectedIds),
    [progress.collectedIds],
  );

  const resolvedPins = useMemo(
    () =>
      pinStates.map((state) => {
        const { gx, gy } = resolvePinGridPos(
          state.pin,
          mapConfig.width,
          mapConfig.height,
          cols,
          rows,
        );
        const tiles = resolvePinTiles(state.pin, gx, gy, cols, rows);
        const label =
          state.pin.label ?? state.pin.modern_name ?? state.entity.name;
        const tileKind = defaultPinTileKind(state.pin, theme);
        return {
          ...state,
          gx,
          gy,
          tiles,
          label,
          tileKind,
        };
      }),
    [pinStates, mapConfig.width, mapConfig.height, cols, rows, theme],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. Base backdrop tiles across the full grid
    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        drawTile(ctx, baseTile, gx, gy, tile);
      }
    }

    // 2. Terrain zones (e.g. celestial sky band, northern woods, town district)
    const zones = mapConfig.grid?.zones ?? [];
    for (const zone of zones) {
      const [x1, y1, x2, y2] = zone.rect;
      const minX = Math.max(0, x1);
      const maxX = Math.min(cols - 1, x2);
      const minY = Math.max(0, y1);
      const maxY = Math.min(rows - 1, y2);
      for (let gy = minY; gy <= maxY; gy++) {
        for (let gx = minX; gx <= maxX; gx++) {
          drawTile(ctx, zone.tile, gx, gy, tile);
        }
      }
      if (zone.divider_bottom && maxY + 1 < rows) {
        ctx.fillStyle = M.ink;
        const lineY = (maxY + 1) * tile - 1;
        for (let px = minX * tile; px < (maxX + 1) * tile; px += 6) {
          ctx.fillRect(px, lineY, 4, 2);
        }
      }
    }

    // 3. Explicit backdrop tile layers (rivers, cobblestone avenues, bridges)
    const layers = mapConfig.grid?.layers ?? [];
    for (const layer of layers) {
      for (const [gx, gy] of layer.tiles) {
        if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue;
        drawTile(ctx, layer.tile, gx, gy, tile);
      }
    }

    // 4. Discoverable spot footprints: cleared terrain/building tiles or shrouded fog
    for (const item of resolvedPins) {
      const unlocked = collectedSet.has(item.pin.entity_id);
      for (const [gx, gy] of item.tiles) {
        if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue;
        if (!unlocked) {
          drawFogTile(ctx, fogStyle, gx, gy, tile);
        } else {
          drawTile(ctx, item.tileKind, gx, gy, tile);
        }
      }
    }

    // 5. 8-bit pins for each spot
    for (const item of resolvedPins) {
      const cx = Math.round(item.gx * tile + tile / 2);
      const cy = Math.round(item.gy * tile + tile / 2);

      if (item.collected) {
        ctx.fillStyle = M.ink;
        ctx.fillRect(cx - 4, cy - 4, 8, 8);
        ctx.fillStyle =
          item.pin.shape === "monastery" || item.pin.shape === "star"
            ? M.gold
            : M.vermilion;
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
        ctx.fillStyle =
          item.pin.shape === "monastery" || item.pin.shape === "star"
            ? M.white
            : M.gold;
        ctx.fillRect(cx - 1, cy - 1, 2, 2);
      } else {
        ctx.fillStyle = M.ink;
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
        ctx.fillStyle = M.white;
        ctx.fillRect(cx - 2, cy - 2, 4, 4);
        ctx.fillStyle = M.ink;
        ctx.fillRect(cx - 1, cy - 1, 2, 2);
      }
    }
  }, [
    resolvedPins,
    collectedSet,
    cols,
    rows,
    tile,
    baseTile,
    fogStyle,
    mapConfig.grid,
  ]);

  const collectedCount = resolvedPins.filter((p) => p.collected).length;
  const captionLead =
    mapConfig.caption ??
    (fogStyle === "snow_mist"
      ? `${mapConfig.title}：霧が晴れた場所`
      : `8×8タイル白地図（${mapConfig.title}）：霧が晴れた場所`);

  return (
    <div>
      <div
        className="rpg-map-wrap"
        style={{ aspectRatio: `${mapW} / ${mapH}` }}
      >
        <canvas
          ref={canvasRef}
          className="rpg-map-canvas"
          width={mapW}
          height={mapH}
          role="img"
          aria-label={`8×8タイル 512色 ${mapConfig.title}`}
        />
        {/* Interactive hotspot buttons aligned to the tile grid */}
        <div className="rpg-map-overlay">
          {resolvedPins.map(({ pin, entity, collected, gx, gy, label }) => {
            const leftPct = ((gx + 0.5) / cols) * 100;
            const topPct = ((gy + 0.5) / rows) * 100;
            return (
              <button
                key={pin.entity_id}
                type="button"
                className={`map-hotspot${collected ? " unlocked" : ""}`}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                disabled={!collected}
                title={
                  collected
                    ? `${entity.name}（タップでLOREを見る）`
                    : "未解放（霧におおわれている）"
                }
                onClick={() => onInspectEntity(pin.entity_id)}
              >
                {collected ? label : "?"}
              </button>
            );
          })}
        </div>
      </div>
      <p className="viz-caption">
        {captionLead} {collectedCount} / {resolvedPins.length}（ラベルをタップで詳細）
      </p>
    </div>
  );
}
