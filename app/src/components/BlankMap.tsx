import { useEffect, useMemo, useRef } from "react";
import type {
  CompiledBook,
  CompiledChapter,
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

const MAP_COLS = 30;
const MAP_ROWS = 22;
const TILE = 8;
const MAP_W = MAP_COLS * TILE; // 240
const MAP_H = MAP_ROWS * TILE; // 176

// 512-color RPG overworld map palette
const M = {
  ink: c512(1, 1, 1),
  sky: c512(4, 6, 7),
  skyLight: c512(6, 7, 7),
  sea: c512(1, 3, 5),
  seaWave: c512(2, 4, 6),
  seaFoam: c512(5, 7, 7),
  fog: c512(6, 6, 6),
  fogLight: c512(7, 7, 7),
  fogShade: c512(5, 5, 6),
  sand: c512(7, 6, 4),
  grass: c512(3, 5, 2),
  grassLight: c512(4, 6, 3),
  forest: c512(2, 4, 2),
  gold: c512(7, 6, 2),
  vermilion: c512(6, 2, 2),
  white: c512(7, 7, 7),
};

// 8x8 tile footprints for each discoverable island/spot on the 30x22 world grid
const ISLAND_TILES: Record<string, Array<[number, number]>> = {
  "place:takamagahara": [
    [13, 1], [14, 1], [15, 1], [16, 1],
    [12, 2], [13, 2], [14, 2], [15, 2], [16, 2], [17, 2],
  ],
  "place:tsushima": [[5, 12], [6, 12]],
  "place:iki": [[6, 14], [7, 14]],
  "place:tsukushi": [
    [7, 15], [8, 15], [9, 15],
    [6, 16], [7, 16], [8, 16], [9, 16],
    [7, 17], [8, 17], [9, 17],
    [7, 18], [8, 18],
  ],
  "place:oki": [[12, 10], [13, 10]],
  "place:iyo-no-futana": [
    [12, 15], [13, 15], [14, 15],
    [11, 16], [12, 16], [13, 16], [14, 16],
    [12, 17], [13, 17],
  ],
  "place:awaji": [[15, 14], [15, 15]],
  "place:onogoro": [[15, 16], [16, 16]],
  "place:awashima": [[17, 15]],
  "place:sado": [[19, 8], [20, 8], [19, 9]],
  "place:oyamato": [
    [22, 6], [23, 6], [22, 7], [23, 7],
    [21, 8], [22, 8], [23, 8],
    [21, 9], [22, 9],
    [20, 10], [21, 10], [22, 10],
    [18, 11], [19, 11], [20, 11], [21, 11],
    [15, 12], [16, 12], [17, 12], [18, 12], [19, 12], [20, 12],
    [11, 13], [12, 13], [13, 13], [14, 13], [15, 13], [16, 13], [17, 13], [18, 13],
    [10, 14], [11, 14], [12, 14], [13, 14],
  ],
  "place:kibi-no-kojima": [[14, 14]],
  "place:azukijima": [[16, 14]],
  "place:ooshima": [[10, 15]],
  "place:himejima": [[10, 16]],
  "place:chika": [[4, 16], [5, 16]],
  "place:futago": [[4, 18]],
};

// Pin center in tile coordinates for click hit-testing & marker display
const PIN_TILES: Record<string, { gx: number; gy: number; label: string }> = {
  "place:takamagahara": { gx: 14.5, gy: 1.5, label: "高天原" },
  "place:tsushima": { gx: 5.5, gy: 12, label: "対馬" },
  "place:iki": { gx: 6.5, gy: 14, label: "壱岐" },
  "place:tsukushi": { gx: 8, gy: 16.5, label: "九州" },
  "place:oki": { gx: 12.5, gy: 10, label: "隠岐" },
  "place:iyo-no-futana": { gx: 11.8, gy: 16, label: "四国" },
  "place:awaji": { gx: 15, gy: 14, label: "淡路" },
  "place:onogoro": { gx: 16.5, gy: 17.6, label: "オノゴロ" },
  "place:awashima": { gx: 18.2, gy: 15.2, label: "淡島" },
  "place:sado": { gx: 19.5, gy: 8.5, label: "佐渡" },
  "place:oyamato": { gx: 18, gy: 12.5, label: "本州" },
  "place:kibi-no-kojima": { gx: 14, gy: 14, label: "吉備児島" },
  "place:azukijima": { gx: 16.2, gy: 14, label: "小豆島" },
  "place:ooshima": { gx: 10.2, gy: 15, label: "大島" },
  "place:himejima": { gx: 10, gy: 16.5, label: "女島" },
  "place:chika": { gx: 4.5, gy: 16, label: "知訶島" },
  "place:futago": { gx: 4, gy: 18, label: "両児島" },
};

function draw8(
  gx: number,
  gy: number,
  fn: (x: number, y: number) => void,
) {
  fn(gx * TILE, gy * TILE);
}

/**
 * 8x8px tile 512-color RPG overworld BlankMap:
 * Uncollected islands are shrouded in 8-bit cloud/fog tiles;
 * collecting LORE clears the clouds to reveal emerald island tiles and pins.
 */
export function BlankMap({
  book,
  chapter,
  progress,
  onInspectEntity,
}: BlankMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pinStates = useMemo(
    () => getMapPinStates(book, chapter, progress),
    [book, chapter, progress],
  );
  const collectedSet = useMemo(
    () => new Set(progress.collectedIds),
    [progress.collectedIds],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. Base 8x8 tiles: Takamagahara sky (rows 0..3) & Ashihara sea (rows 4..21)
    for (let gy = 0; gy < MAP_ROWS; gy++) {
      for (let gx = 0; gx < MAP_COLS; gx++) {
        draw8(gx, gy, (x, y) => {
          if (gy < 4) {
            ctx.fillStyle = M.sky;
            ctx.fillRect(x, y, 8, 8);
            if ((gx + gy) % 5 === 0) {
              ctx.fillStyle = M.skyLight;
              ctx.fillRect(x + 2, y + 3, 4, 2);
            }
          } else {
            ctx.fillStyle = M.sea;
            ctx.fillRect(x, y, 8, 8);
            if ((gx + gy * 2) % 4 === 0) {
              ctx.fillStyle = M.seaWave;
              ctx.fillRect(x + 1, y + 3, 3, 1);
              ctx.fillRect(x + 4, y + 6, 3, 1);
            }
          }
        });
      }
    }

    // Divider line between Takamagahara & Ashihara
    ctx.fillStyle = M.ink;
    for (let x = 0; x < MAP_W; x += 6) {
      ctx.fillRect(x, 4 * TILE - 1, 4, 2);
    }

    // 2. Render each island footprint as either cleared emerald tiles or shrouded 8-bit fog tiles
    for (const [entityId, tiles] of Object.entries(ISLAND_TILES)) {
      const unlocked = collectedSet.has(entityId);
      const isSky = entityId === "place:takamagahara";

      for (const [gx, gy] of tiles) {
        draw8(gx, gy, (x, y) => {
          if (!unlocked) {
            // Shrouded in 8-bit white/gray cloud tiles
            ctx.fillStyle = M.fogShade;
            ctx.fillRect(x, y, 8, 8);
            ctx.fillStyle = M.fog;
            ctx.fillRect(x + 1, y + 1, 6, 6);
            ctx.fillStyle = M.fogLight;
            ctx.fillRect(x + 1, y + 1, 5, 3);
            ctx.fillRect(x + 2, y + 4, 3, 1);
          } else if (isSky) {
            // Golden celestial cloud terrace
            ctx.fillStyle = M.gold;
            ctx.fillRect(x, y, 8, 8);
            ctx.fillStyle = M.white;
            ctx.fillRect(x + 1, y + 1, 6, 5);
            if ((gx + gy) % 2 === 0) {
              ctx.fillStyle = M.gold;
              ctx.fillRect(x + 3, y + 3, 2, 2);
            }
          } else {
            // Cleared emerald island tile with retro sand/forest pixel detail
            ctx.fillStyle = M.sand;
            ctx.fillRect(x, y, 8, 8);
            ctx.fillStyle = M.grass;
            ctx.fillRect(x + 1, y + 1, 6, 6);
            ctx.fillStyle = (gx + gy) % 3 === 0 ? M.forest : M.grassLight;
            ctx.fillRect(x + 2, y + 2, 2, 2);
            ctx.fillRect(x + 5, y + 4, 1, 2);
          }
        });
      }
    }

    // 3. Draw 8-bit pins for each spot
    for (const { pin, collected } of pinStates) {
      const pt = PIN_TILES[pin.entity_id];
      if (!pt) continue;
      const cx = Math.round(pt.gx * TILE + 4);
      const cy = Math.round(pt.gy * TILE + 4);

      if (collected) {
        ctx.fillStyle = M.ink;
        ctx.fillRect(cx - 4, cy - 4, 8, 8);
        ctx.fillStyle = M.vermilion;
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
        ctx.fillStyle = M.gold;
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
  }, [pinStates, collectedSet]);

  const collectedCount = pinStates.filter((p) => p.collected).length;

  return (
    <div>
      <div className="rpg-map-wrap">
        <canvas
          ref={canvasRef}
          className="rpg-map-canvas"
          width={MAP_W}
          height={MAP_H}
          role="img"
          aria-label="8x8タイル 512色 大八島ワールドマップ"
        />
        {/* Interactive hotspot buttons aligned to the 30x22 tile grid */}
        <div className="rpg-map-overlay">
          {pinStates.map(({ pin, entity, collected }) => {
            const pt = PIN_TILES[pin.entity_id];
            if (!pt) return null;
            const leftPct = ((pt.gx + 0.5) / MAP_COLS) * 100;
            const topPct = ((pt.gy + 0.5) / MAP_ROWS) * 100;
            return (
              <button
                key={pin.entity_id}
                type="button"
                className={`map-hotspot${collected ? " unlocked" : ""}`}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                disabled={!collected}
                title={collected ? `${entity.name}（タップでLOREを見る）` : "未解放（雲におおわれている）"}
                onClick={() => onInspectEntity(pin.entity_id)}
              >
                {collected ? pt.label : "?"}
              </button>
            );
          })}
        </div>
      </div>
      <p className="viz-caption">
        8×8タイル白地図：雲が晴れた場所 {collectedCount} / {pinStates.length}（ラベルをタップで詳細）
      </p>
    </div>
  );
}
