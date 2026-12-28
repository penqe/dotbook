import type { InlineToken } from "@dotbook/core";

interface KentenTextProps {
  tokens: InlineToken[];
  collectedIds: Set<string>;
  onSelectEntity: (entityId: string, surface: string) => void;
}

/**
 * Renders inline collectible LORE tokens using pure `display: inline` flow
 * so multi-character phrases wrap naturally across vertical-rl lines without splitting columns.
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
            className={`lore-inline${isCollected ? " collected" : ""}`}
            onClick={() => onSelectEntity(token.entityId, token.surface)}
            title={
              isCollected
                ? `${token.surface}（採集済み・LOREを見る）`
                : `${token.surface}（タップしてLOREを採集）`
            }
          >
            {token.surface}
          </button>
        );
      })}
    </>
  );
}
