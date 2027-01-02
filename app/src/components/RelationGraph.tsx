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

const DEFAULT_VIEW_WIDTH = 520;

export function RelationGraph({
  book,
  chapter,
  progress,
  onInspectEntity,
}: RelationGraphProps) {
  const collectedSet = new Set(progress.collectedIds);
  const visibleRelations = getVisibleRelations(book, chapter, progress);

  const layout = book.graphLayout;
  const layoutNodes = layout?.nodes;
  const hasCustomLayout =
    layoutNodes !== undefined &&
    Object.keys(layoutNodes).some((id) => Boolean(book.entities[id]));

  // Determine ordered node list for the current book
  const nodeIds: string[] = (() => {
    if (hasCustomLayout && layoutNodes) {
      return Object.keys(layoutNodes).filter((id) => Boolean(book.entities[id]));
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
  if (!hasCustomLayout) {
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
    if (hasCustomLayout && layoutNodes?.[id]) return layoutNodes[id];
    const dyn = dynamicPositions.get(id);
    if (dyn) return dyn;
    const col = fallbackIdx % 3;
    const row = Math.floor(fallbackIdx / 3);
    return { x: 94 + col * 166, y: 54 + row * 86 };
  };

  const viewWidth = hasCustomLayout && layout ? layout.width : DEFAULT_VIEW_WIDTH;
  const viewHeight =
    hasCustomLayout && layout
      ? layout.height
      : Math.max(240, Math.ceil(nodeIds.length / 3) * 86 + 32);

  return (
    <div>
      <div className="viz-frame">
        <svg
          className="viz-svg"
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          role="img"
          aria-label={`${book.meta.title}の漸進的相関図`}
        >
          {/* Data-driven tier backdrop bands */}
          {hasCustomLayout &&
            layout?.bands.map((band, idx) => (
              <g key={`${band.label}-${idx}`}>
                <rect
                  x={band.x}
                  y={band.y}
                  width={band.width}
                  height={band.height}
                  rx="6"
                  fill={band.fill}
                />
                <text
                  x={band.label_x ?? band.x + 12}
                  y={band.label_y ?? band.y + 20}
                  fontSize="11"
                  fill={band.label_color}
                  fontFamily="var(--font-pixel)"
                >
                  {band.label}
                </text>
              </g>
            ))}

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
