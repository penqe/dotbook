import type { InlineToken } from "@dotbook/core";

interface KentenTextProps {
  tokens: InlineToken[];
  collectedIds: Set<string>;
  onSelectEntity: (entityId: string, surface: string) => void;
}

/**
 * Renders inline collectible entities with the "Hotaru-ten" (8-bit blinking firefly dots)
 * style when undiscovered, settling into a calm vermilion seal (shuin) once collected.
 */
export function KentenText({
  tokens,
  collectedIds,
  onSelectEntity,
}: KentenTextProps) {
  return (
    <>
      {tokens.map((token, index) => {
        if (token.type === "text") {
          return <span key={index}>{token.value}</span>;
        }
        const isCollected = collectedIds.has(token.entityId);
        return (
          <button
            key={`${token.entityId}-${index}`}
            type="button"
            className={`hotaru-btn${isCollected ? " collected" : ""}`}
            onClick={() => onSelectEntity(token.entityId, token.surface)}
            title={
              isCollected
                ? `${token.surface}（採集済み・カードを見る）`
                : `${token.surface}（なにかが光っている…タップして採集！）`
            }
          >
            <span className="hotaru-label">{token.surface}</span>
            <span className="hotaru-mark" aria-hidden="true" />
          </button>
        );
      })}
    </>
  );
}
