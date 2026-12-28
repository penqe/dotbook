import type {
  CompiledBook,
  CompiledChapter,
  ReadingProgress,
} from "@dotbook/core";
import { getVisibleRelations } from "@dotbook/core";

interface RelationGraphProps {
  book: CompiledBook;
  chapter: CompiledChapter;
  progress: ReadingProgress;
  onInspectEntity: (entityId: string) => void;
}

/**
 * Clean tiered layout coordinates for Chapter 1 entities.
 * Series chapters without fixed overrides automatically fall back to a grid layout.
 */
const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  "place:takamagahara": { x: 260, y: 46 },
  "deity:izanagi": { x: 145, y: 140 },
  "deity:izanami": { x: 375, y: 140 },
  "item:amenonuboko": { x: 260, y: 215 },
  "place:onogoro": { x: 110, y: 295 },
  "item:amenomihashira": { x: 110, y: 372 },
  "deity:hiruko": { x: 260, y: 295 },
  "place:awashima": { x: 405, y: 295 },
  "place:awaji": { x: 74, y: 472 },
  "place:iyo-no-futana": { x: 198, y: 472 },
  "place:oki": { x: 322, y: 472 },
  "place:tsukushi": { x: 446, y: 472 },
  "place:iki": { x: 74, y: 544 },
  "place:tsushima": { x: 198, y: 544 },
  "place:sado": { x: 322, y: 544 },
  "place:oyamato": { x: 446, y: 544 },
  "concept:oyashima": { x: 260, y: 622 },
};

export function RelationGraph({
  book,
  chapter,
  progress,
  onInspectEntity,
}: RelationGraphProps) {
  const collectedSet = new Set(progress.collectedIds);
  const visibleRelations = getVisibleRelations(book, chapter, progress);

  const getPos = (id: string, fallbackIdx: number) => {
    if (NODE_POSITIONS[id]) return NODE_POSITIONS[id];
    const col = fallbackIdx % 4;
    const row = Math.floor(fallbackIdx / 4);
    return { x: 80 + col * 120, y: 60 + row * 85 };
  };

  return (
    <div>
      <div className="viz-frame">
        <svg
          className="viz-svg"
          viewBox="0 0 520 666"
          role="img"
          aria-label="国生みの漸進的相関図"
        >
          {/* Tier backdrop bands */}
          <rect x="12" y="14" width="496" height="68" rx="6" fill="#efe6cf" />
          <text
            x="24"
            y="34"
            fontSize="11"
            fill="#625c52"
            fontFamily="var(--font-pixel)"
          >
            高天原
          </text>

          <rect x="12" y="418" width="496" height="164" rx="6" fill="#e6f0e9" />
          <text
            x="24"
            y="438"
            fontSize="11"
            fill="#2f7d57"
            fontFamily="var(--font-pixel)"
          >
            大八島（8つの島）
          </text>

          {/* Visible relation edges */}
          {visibleRelations.map(({ relation, fromIds }) => {
            const toPos = getPos(relation.to, 0);
            const activeFromIds = fromIds.filter((id) => collectedSet.has(id));
            return activeFromIds.map((fromId) => {
              const fromPos = getPos(fromId, 0);
              const midX = (fromPos.x + toPos.x) / 2;
              const midY = (fromPos.y + toPos.y) / 2;
              const isSpouse = relation.kind === "spouse_of";
              return (
                <g key={`${relation.id}-${fromId}`}>
                  <line
                    x1={fromPos.x}
                    y1={fromPos.y}
                    x2={toPos.x}
                    y2={toPos.y}
                    stroke={isSpouse ? "#c94a38" : "#2c6e91"}
                    strokeWidth={isSpouse ? 3 : 2}
                    strokeDasharray={relation.kind === "located_at" ? "4 3" : undefined}
                  />
                  {activeFromIds.length === 1 && (
                    <text
                      x={midX}
                      y={midY - 4}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="#23211e"
                      fontFamily="var(--font-pixel)"
                    >
                      {relation.label}
                    </text>
                  )}
                </g>
              );
            });
          })}

          {/* Entity nodes */}
          {Object.keys(NODE_POSITIONS).map((id, idx) => {
            const entity = book.entities[id];
            if (!entity) return null;
            const pos = getPos(id, idx);
            const isCollected = collectedSet.has(id);
            const shortName =
              entity.name.length > 7
                ? `${entity.name.slice(0, 6)}…`
                : entity.name;

            return (
              <g
                key={id}
                className={isCollected ? "svg-node" : undefined}
                onClick={isCollected ? () => onInspectEntity(id) : undefined}
              >
                <rect
                  x={pos.x - 52}
                  y={pos.y - 18}
                  width="104"
                  height="36"
                  fill={isCollected ? "#fffdf7" : "#ebe4d2"}
                  stroke={isCollected ? "#23211e" : "#9c9484"}
                  strokeWidth={isCollected ? 2 : 1.5}
                  strokeDasharray={isCollected ? undefined : "4 2"}
                />
                {isCollected && (
                  <rect
                    x={pos.x - 48}
                    y={pos.y - 4}
                    width="8"
                    height="8"
                    fill={entity.color}
                    stroke="#23211e"
                    strokeWidth="1.5"
                  />
                )}
                <text
                  x={isCollected ? pos.x + 4 : pos.x}
                  y={pos.y + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fill={isCollected ? "#23211e" : "#8a8273"}
                  fontFamily="var(--font-pixel)"
                >
                  {isCollected ? shortName : "？"}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="viz-caption">
        つながり {visibleRelations.length} / {book.relations.length} 本が開通（ノードをタップでカード表示）
      </p>
    </div>
  );
}
