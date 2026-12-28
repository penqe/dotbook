import type {
  CompiledBook,
  CompiledChapter,
  ReadingProgress,
} from "@dotbook/core";
import { resolveEntity } from "@dotbook/core";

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
  return (
    <div className="dex-grid" aria-label="採集カード図鑑">
      {chapter.collectibleEntityIds.map((entityId) => {
        const entity = book.entities[entityId];
        if (!entity) return null;
        const resolved = resolveEntity(entity, chapter, progress);

        if (!resolved.collected) {
          return (
            <button
              key={entity.id}
              type="button"
              className="dex-card locked"
              disabled
              aria-label="未採集のカード"
            >
              <div className="dex-card-head">
                <span className="dex-icon" aria-hidden="true">
                  ？
                </span>
                <span className="dex-name">？？？</span>
              </div>
              <p className="dex-quip">光る LORE をタップして採集しよう</p>
            </button>
          );
        }

        return (
          <button
            key={entity.id}
            type="button"
            className="dex-card"
            onClick={() => onInspectEntity(entity.id)}
          >
            <div className="dex-card-head">
              <span className="dex-icon" aria-hidden="true">
                {entity.icon}
              </span>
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
          </button>
        );
      })}
    </div>
  );
}
