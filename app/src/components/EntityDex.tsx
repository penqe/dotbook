import { useState } from "react";
import type {
  CompiledBook,
  CompiledChapter,
  ReadingProgress,
} from "@dotbook/core";
import { resolveEntity } from "@dotbook/core";
import { PixelIcon } from "./PixelIcon";
import { SpecimenView } from "./SpecimenView";

interface EntityDexProps {
  book: CompiledBook;
  chapter: CompiledChapter;
  progress: ReadingProgress;
  onInspectEntity: (entityId: string) => void;
}

const ROLE_LABELS: Record<string, string> = {
  deity: "神",
  person: "人",
  place: "地名・島",
  item: "アイテム",
  concept: "ことば",
  creature: "生き物",
};

export function EntityDex({
  book,
  chapter,
  progress,
  onInspectEntity,
}: EntityDexProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const entries = chapter.collectibleEntityIds
    .map((entityId) => {
      const entity = book.entities[entityId];
      if (!entity) return null;
      return resolveEntity(entity, chapter, progress, book);
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const collectedCount = entries.filter((e) => e.collected).length;
  const multiAliasEntries = entries.filter((e) => e.totalAliasCount > 1);
  const discoveredAliasTotal = multiAliasEntries.reduce(
    (sum, e) => sum + e.discoveredAliasCount,
    0,
  );
  const totalAliasPool = multiAliasEntries.reduce(
    (sum, e) => sum + e.totalAliasCount,
    0,
  );

  return (
    <div className="dex-wrapper">
      {totalAliasPool > 0 && (
        <div className="dex-summary-bar" aria-label="ずかん採集サマリー">
          <span className="dex-summary-item">
            <PixelIcon name="nav_dex" size={13} />
            <span>
              LORE {collectedCount}/{entries.length}
            </span>
          </span>
          <span className="dex-summary-item is-alias">
            <PixelIcon name="alias" size={13} />
            <span>
              呼び名コレクション {discoveredAliasTotal}/{totalAliasPool}
            </span>
          </span>
        </div>
      )}

      <div className="dex-grid" aria-label="採集カード図鑑">
        {entries.map((resolved) => {
          const { entity } = resolved;

          if (!resolved.collected) {
            return (
              <button
                key={entity.id}
                type="button"
                className="dex-card locked"
                disabled
                aria-label="未採集のカード"
              >
                <div className="dex-specimen-stage" aria-hidden="true">
                  <SpecimenView
                    entityId={entity.id}
                    roles={entity.roles}
                    locked
                    scale={2}
                  />
                </div>
                <div className="dex-card-head">
                  <span className="dex-name">？？？</span>
                </div>
                <p className="dex-quip">光る LORE をタップして採集しよう</p>
              </button>
            );
          }

          const foundNames = resolved.aliasCollection.filter(
            (a) => a.discovered,
          );
          const remainingAliases =
            resolved.totalAliasCount - resolved.discoveredAliasCount;
          const isHovered = hoveredId === entity.id;

          return (
            <button
              key={entity.id}
              type="button"
              className="dex-card"
              onClick={() => onInspectEntity(entity.id)}
              onMouseEnter={() => setHoveredId(entity.id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === entity.id ? null : prev))}
              onFocus={() => setHoveredId(entity.id)}
              onBlur={() => setHoveredId((prev) => (prev === entity.id ? null : prev))}
            >
              <div className="dex-specimen-stage" aria-hidden="true">
                <SpecimenView
                  entityId={entity.id}
                  roles={entity.roles}
                  scale={2}
                  animated={isHovered}
                />
              </div>
              <div className="dex-card-head">
                <span className="dex-name">{entity.name}</span>
              </div>
              <div className="dex-roles">
                {entity.roles.map((role) => (
                  <span key={role} className="role-chip">
                    {ROLE_LABELS[role] ?? role}
                  </span>
                ))}
                {entity.aspects.length > 0 && (
                  <span className="role-chip">{entity.aspects.length}面</span>
                )}
              </div>
              <p className="dex-quip">{resolved.activeStage.title}</p>

              {resolved.totalAliasCount > 1 && (
                <div
                  className="dex-alias-box"
                  aria-label={`呼び名コレクション ${resolved.discoveredAliasCount}/${resolved.totalAliasCount}`}
                >
                  <div className="dex-alias-head">
                    <PixelIcon name="alias" size={11} />
                    <span>
                      呼び名 {resolved.discoveredAliasCount}/
                      {resolved.totalAliasCount}
                    </span>
                  </div>
                  <div className="dex-alias-list">
                    {foundNames.slice(0, 3).map((entry) => (
                      <span
                        key={entry.label}
                        className={`dex-alias-pill${entry.isPrimary ? " is-primary" : " is-found"}`}
                      >
                        {entry.label}
                      </span>
                    ))}
                    {foundNames.length > 3 && (
                      <span className="dex-alias-pill is-more">
                        +{foundNames.length - 3}
                      </span>
                    )}
                    {remainingAliases > 0 && (
                      <span className="dex-alias-pill is-unfound">
                        未採集 {remainingAliases}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
