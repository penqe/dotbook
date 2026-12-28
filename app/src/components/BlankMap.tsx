import type {
  CompiledBook,
  CompiledChapter,
  ReadingProgress,
} from "@dotbook/core";
import { getMapPinStates } from "@dotbook/core";

interface BlankMapProps {
  book: CompiledBook;
  chapter: CompiledChapter;
  progress: ReadingProgress;
  onInspectEntity: (entityId: string) => void;
}

export function BlankMap({
  book,
  chapter,
  progress,
  onInspectEntity,
}: BlankMapProps) {
  const pinStates = getMapPinStates(book, chapter, progress);
  const collectedCount = pinStates.filter((p) => p.collected).length;

  return (
    <div>
      <div className="viz-frame">
        <svg
          className="viz-svg"
          viewBox={`0 0 ${book.map.width} ${book.map.height}`}
          role="img"
          aria-label="大八島の漸進的白地図"
        >
          {/* Realm 1: Takamagahara (Sky Band) */}
          <rect x="0" y="0" width="1000" height="175" fill="#e4eff7" />
          <line
            x1="0"
            y1="175"
            x2="1000"
            y2="175"
            stroke="#23211e"
            strokeWidth="3"
            strokeDasharray="10 6"
          />
          {/* Retro pixel clouds */}
          <rect x="90" y="52" width="110" height="28" rx="14" fill="#fffdf7" opacity="0.85" />
          <rect x="760" y="64" width="130" height="30" rx="15" fill="#fffdf7" opacity="0.85" />
          <text
            x="28"
            y="38"
            fontSize="22"
            fill="#2c6e91"
            fontFamily="var(--font-pixel)"
          >
            ☁ 高天原（天上の世界）
          </text>

          {/* Realm 2: Ashihara no Nakatsukuni (Ocean + Blank Archipelago Silhouette) */}
          <rect x="0" y="175" width="1000" height="585" fill="#d9eaf0" />
          <text
            x="28"
            y="214"
            fontSize="22"
            fill="#2c6e91"
            fontFamily="var(--font-pixel)"
          >
            🌊 葦原中国（大八島・白地図）
          </text>

          {/* Stylized 8-bit blank map coastline silhouettes (light up when collected) */}
          {/* Honshu */}
          <path
            d="M365,495 L445,468 L525,478 L610,432 L685,375 L738,275 L792,265 L775,375 L728,468 L628,505 L535,512 L435,518 L368,524 Z"
            fill={
              pinStates.find((p) => p.pin.entity_id === "place:oyamato")
                ?.collected
                ? "#7dc286"
                : "#f2ecdc"
            }
            stroke="#23211e"
            strokeWidth="3"
            strokeDasharray={
              pinStates.find((p) => p.pin.entity_id === "place:oyamato")
                ?.collected
                ? undefined
                : "8 6"
            }
          />
          {/* Shikoku */}
          <path
            d="M402,544 L478,526 L504,562 L462,586 L406,574 Z"
            fill={
              pinStates.find((p) => p.pin.entity_id === "place:iyo-no-futana")
                ?.collected
                ? "#93cf7a"
                : "#f2ecdc"
            }
            stroke="#23211e"
            strokeWidth="3"
            strokeDasharray={
              pinStates.find((p) => p.pin.entity_id === "place:iyo-no-futana")
                ?.collected
                ? undefined
                : "8 6"
            }
          />
          {/* Kyushu */}
          <path
            d="M250,536 L326,536 L342,608 L292,652 L248,622 L238,572 Z"
            fill={
              pinStates.find((p) => p.pin.entity_id === "place:tsukushi")
                ?.collected
                ? "#93cf7a"
                : "#f2ecdc"
            }
            stroke="#23211e"
            strokeWidth="3"
            strokeDasharray={
              pinStates.find((p) => p.pin.entity_id === "place:tsukushi")
                ?.collected
                ? undefined
                : "8 6"
            }
          />

          {/* Map Pins */}
          {pinStates.map(({ pin, entity, collected }) => (
            <g
              key={pin.entity_id}
              className={collected ? "svg-node" : undefined}
              onClick={
                collected ? () => onInspectEntity(pin.entity_id) : undefined
              }
            >
              <circle
                cx={pin.x}
                cy={pin.y}
                r={collected ? 20 : 15}
                fill={collected ? entity.color : "#fffdf7"}
                stroke="#23211e"
                strokeWidth="3"
                strokeDasharray={collected ? undefined : "4 3"}
              />
              <text
                x={pin.x}
                y={pin.y + 7}
                textAnchor="middle"
                fontSize={collected ? "18" : "16"}
                fill={collected ? "#fff" : "#7c7567"}
                fontFamily="var(--font-pixel)"
              >
                {collected ? entity.icon : "？"}
              </text>

              {collected && (
                <g>
                  <rect
                    x={pin.x - 68}
                    y={pin.y + 24}
                    width="136"
                    height="28"
                    rx="4"
                    fill="#fffdf7"
                    stroke="#23211e"
                    strokeWidth="2"
                  />
                  <text
                    x={pin.x}
                    y={pin.y + 43}
                    textAnchor="middle"
                    fontSize="14"
                    fill="#23211e"
                    fontFamily="var(--font-pixel)"
                  >
                    {pin.modern_name ?? entity.name}
                  </text>
                </g>
              )}
            </g>
          ))}
        </svg>
      </div>
      <p className="viz-caption">
        白地図 {collectedCount} / {pinStates.length} スポット解放（ピンをタップで詳細）
      </p>
    </div>
  );
}
