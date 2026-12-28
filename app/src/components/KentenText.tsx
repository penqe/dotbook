import type { KeyboardEvent } from "react";
import type { InlineToken } from "@dotbook/core";

interface KentenTextProps {
  tokens: InlineToken[];
  collectedIds: Set<string>;
  onSelectEntity: (entityId: string, surface: string) => void;
}

/**
 * Renders inline collectible LORE tokens using a true inline <span> (not <button>,
 * because browsers treat <button> as an atomic inline-block that cannot wrap cleanly
 * across vertical-rl lines).
 */
export function KentenText({
  tokens,
  collectedIds,
  onSelectEntity,
}: KentenTextProps) {
  const handleKeyDown = (
    e: KeyboardEvent<HTMLSpanElement>,
    entityId: string,
    surface: string,
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelectEntity(entityId, surface);
    }
  };

  return (
    <>
      {tokens.map((token, index) => {
        if (token.type === "text") {
          return <span key={index}>{token.value}</span>;
        }
        const isCollected = collectedIds.has(token.entityId);
        return (
          <span
            key={`${token.entityId}-${index}`}
            role="button"
            tabIndex={0}
            className={`lore-inline${isCollected ? " collected" : ""}`}
            onClick={() => onSelectEntity(token.entityId, token.surface)}
            onKeyDown={(e) => handleKeyDown(e, token.entityId, token.surface)}
            title={
              isCollected
                ? `${token.surface}（採集済み・LOREを見る）`
                : `${token.surface}（タップしてLOREを採集）`
            }
          >
            {token.surface}
          </span>
        );
      })}
    </>
  );
}
