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
  "place:takamagahara": { x: 200, y: 46 },
  "concept:futomani": { x: 380, y: 46 },
  "deity:izanagi": { x: 145, y: 138 },
  "deity:izanami": { x: 375, y: 138 },
  "item:amenonuboko": { x: 260, y: 212 },
  "place:onogoro": { x: 110, y: 292 },
  "item:amenomihashira": { x: 110, y: 368 },
  "deity:hiruko": { x: 260, y: 292 },
  "place:awashima": { x: 405, y: 292 },
  "place:awaji": { x: 74, y: 468 },
  "place:iyo-no-futana": { x: 198, y: 468 },
  "place:oki": { x: 322, y: 468 },
  "place:tsukushi": { x: 446, y: 468 },
  "place:iki": { x: 74, y: 540 },
  "place:tsushima": { x: 198, y: 540 },
  "place:sado": { x: 322, y: 540 },
  "place:oyamato": { x: 446, y: 540 },
  "concept:oyashima": { x: 260, y: 612 },
  // Shikoku & Kyushu 4 aspect deities
  "deity:ehime": { x: 74, y: 694 },
  "deity:iiyorihiko": { x: 198, y: 694 },
  "deity:oogetsuhime": { x: 322, y: 694 },
  "deity:takeyoriwake": { x: 446, y: 694 },
  "deity:shirahiwake": { x: 74, y: 760 },
  "deity:toyohiwake": { x: 198, y: 760 },
  "deity:takehimukahi": { x: 322, y: 760 },
  "deity:takehiwake": { x: 446, y: 760 },
  // 6 smaller islands born on the return journey
  "place:kibi-no-kojima": { x: 96, y: 856 },
  "place:azukijima": { x: 260, y: 856 },
  "place:ooshima": { x: 424, y: 856 },
  "place:himejima": { x: 96, y: 924 },
  "place:chika": { x: 260, y: 924 },
  "place:futago": { x: 424, y: 924 },
};

const KARAMAZOV_NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  "concept:buffoonery": { x: 92, y: 62 },
  "person:fyodor": { x: 260, y: 62 },
  "place:karamazov-house": { x: 428, y: 62 },
  "person:smerdyakov": { x: 428, y: 130 },
  "person:dmitri": { x: 92, y: 222 },
  "person:ivan": { x: 260, y: 222 },
  "person:alexey": { x: 428, y: 222 },
  "item:inheritance": { x: 76, y: 344 },
  "person:grushenka": { x: 198, y: 332 },
  "person:katerina": { x: 322, y: 332 },
  "concept:everything-permitted": { x: 260, y: 404 },
  "concept:starets": { x: 92, y: 504 },
  "person:zosima": { x: 260, y: 504 },
  "place:monastery": { x: 428, y: 504 },
};

export function RelationGraph({
  book,
  chapter,
  progress,
  onInspectEntity,
}: RelationGraphProps) {
  const collectedSet = new Set(progress.collectedIds);
  const visibleRelations = getVisibleRelations(book, chapter, progress);

  const isKojikiLayout =
    book.meta.book_id === "kojiki" &&
    Object.keys(NODE_POSITIONS).some((id) => Boolean(book.entities[id]));
  const isKaramazovLayout =
    book.meta.book_id === "karamazov" &&
    Object.keys(KARAMAZOV_NODE_POSITIONS).some((id) =>
      Boolean(book.entities[id]),
    );

  // Determine ordered node list for the current book
  const nodeIds: string[] = (() => {
    if (isKojikiLayout) {
      return Object.keys(NODE_POSITIONS).filter((id) => Boolean(book.entities[id]));
    }
    if (isKaramazovLayout) {
      return Object.keys(KARAMAZOV_NODE_POSITIONS).filter((id) =>
        Boolean(book.entities[id]),
      );
    }
    const ids: string[] = [];
    const seen = new Set<string>();
    const add = (id: string) => {
      if (!book.entities[id] || seen.has(id)) return;
      seen.add(id);
      ids.push(id);
    };
    for (const rel of book.relations) {
      const froms = Array.isArray(rel.from) ? rel.from : [rel.from];
      for (const id of froms) add(id);
      add(rel.to);
    }
    if (ids.length === 0) {
      for (const id of chapter.collectibleEntityIds) add(id);
    }
    return ids;
  })();

  const dynamicPositions = new Map<string, { x: number; y: number }>();
  if (!isKojikiLayout && !isKaramazovLayout) {
    const cols = 3;
    const colXs = [94, 260, 426];
    nodeIds.forEach((id, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      dynamicPositions.set(id, {
        x: colXs[col],
        y: 54 + row * 86,
      });
    });
  }

  const getPos = (id: string, fallbackIdx: number) => {
    if (isKojikiLayout && NODE_POSITIONS[id]) return NODE_POSITIONS[id];
    if (isKaramazovLayout && KARAMAZOV_NODE_POSITIONS[id]) {
      return KARAMAZOV_NODE_POSITIONS[id];
    }
    const dyn = dynamicPositions.get(id);
    if (dyn) return dyn;
    const col = fallbackIdx % 3;
    const row = Math.floor(fallbackIdx / 3);
    return { x: 94 + col * 166, y: 54 + row * 86 };
  };

  const viewHeight = isKojikiLayout
    ? 972
    : isKaramazovLayout
      ? 566
      : Math.max(240, Math.ceil(nodeIds.length / 3) * 86 + 32);

  return (
    <div>
      <div className="viz-frame">
        <svg
          className="viz-svg"
          viewBox={`0 0 520 ${viewHeight}`}
          role="img"
          aria-label={`${book.meta.title}の漸進的相関図`}
        >
          {/* Tier backdrop bands (Kojiki Chapter 1 genealogy) */}
          {isKojikiLayout && (
            <>
              <rect x="12" y="14" width="496" height="68" rx="6" fill="#efe6cf" />
              <text
                x="24"
                y="34"
                fontSize="11"
                fill="#625c52"
                fontFamily="var(--font-pixel)"
              >
                高天原・太占
              </text>

              <rect x="12" y="414" width="496" height="164" rx="6" fill="#e6f0e9" />
              <text
                x="24"
                y="434"
                fontSize="11"
                fill="#2f7d57"
                fontFamily="var(--font-pixel)"
              >
                大八島（8つの島）
              </text>

              <rect x="12" y="646" width="496" height="148" rx="6" fill="#f3ebe0" />
              <text
                x="24"
                y="666"
                fontSize="11"
                fill="#8b5a2b"
                fontFamily="var(--font-pixel)"
              >
                四国・九州の4つの顔（面ごとの神名）
              </text>

              <rect x="12" y="808" width="496" height="150" rx="6" fill="#e6eef3" />
              <text
                x="24"
                y="828"
                fontSize="11"
                fill="#2b5b7a"
                fontFamily="var(--font-pixel)"
              >
                帰り道の小島（6つの島）
              </text>
            </>
          )}

          {/* Tier backdrop bands (Karamazov Chapter 1 web of family, romance, and faith) */}
          {isKaramazovLayout && (
            <>
              <rect x="12" y="14" width="496" height="144" rx="6" fill="#f3e6e2" />
              <text
                x="24"
                y="32"
                fontSize="11"
                fill="#8b2635"
                fontFamily="var(--font-pixel)"
              >
                カラマーゾフ家の父と屋敷の影
              </text>

              <rect x="12" y="170" width="496" height="92" rx="6" fill="#e6eef5" />
              <text
                x="24"
                y="188"
                fontSize="11"
                fill="#2c5282"
                fontFamily="var(--font-pixel)"
              >
                三兄弟（激情・理性・信仰）
              </text>

              <rect x="12" y="276" width="496" height="162" rx="6" fill="#f5eadc" />
              <text
                x="24"
                y="294"
                fontSize="11"
                fill="#9c4221"
                fontFamily="var(--font-pixel)"
              >
                遺産・恋愛・危険な思想
              </text>

              <rect x="12" y="452" width="496" height="96" rx="6" fill="#e7f1ea" />
              <text
                x="24"
                y="470"
                fontSize="11"
                fill="#2f7d57"
                fontFamily="var(--font-pixel)"
              >
                北の修道院と長老の教え
              </text>
            </>
          )}

          {/* Visible relation edges */}
          {visibleRelations.map(({ relation, fromIds }) => {
            const toPos = getPos(relation.to, 0);
            const activeFromIds = fromIds.filter((id) => collectedSet.has(id));
            return activeFromIds.map((fromId) => {
              const fromPos = getPos(fromId, 0);
              const midX = (fromPos.x + toPos.x) / 2;
              const midY = (fromPos.y + toPos.y) / 2;
              const isSpouse = relation.kind === "spouse_of";
              const isRivals = relation.kind === "rivals";
              return (
                <g key={`${relation.id}-${fromId}`}>
                  <line
                    x1={fromPos.x}
                    y1={fromPos.y}
                    x2={toPos.x}
                    y2={toPos.y}
                    stroke={isSpouse || isRivals ? "#c94a38" : "#2c6e91"}
                    strokeWidth={isSpouse ? 3 : 2}
                    strokeDasharray={
                      relation.kind === "located_at" || isRivals
                        ? "4 3"
                        : undefined
                    }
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
          {nodeIds.map((id, idx) => {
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
