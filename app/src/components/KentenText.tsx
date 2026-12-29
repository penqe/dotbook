import type { KeyboardEvent } from "react";
import type { InlineToken } from "@dotbook/core";

interface KentenTextProps {
  tokens: InlineToken[];
  collectedIds: Set<string>;
  highlightFirstUncollected?: boolean;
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
  highlightFirstUncollected = false,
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

  const firstUncollectedIndex = highlightFirstUncollected
    ? tokens.findIndex(
        (token) => token.type === "kenten" && !collectedIds.has(token.entityId),
      )
    : -1;

  return (
    <>
      {tokens.map((token, index) => {
        if (token.type === "text") {
          return <span key={index}>{token.value}</span>;
        }
        const isCollected = collectedIds.has(token.entityId);
        const isFtueTarget = !isCollected && index === firstUncollectedIndex;
        const className = [
          "lore-inline",
          isCollected ? "collected" : "",
          isFtueTarget ? "is-ftue-target" : "",
        ]
          .filter(Boolean)
          .join(" ");

        const chars = Array.from(token.surface);
        const firstChar = chars[0] ?? "";
        const restChars = chars.slice(1).join("");

        return (
          <span
            key={`${token.entityId}-${index}`}
            role="button"
            tabIndex={0}
            className={className}
            data-ftue-target={isFtueTarget ? "true" : undefined}
            onClick={() => onSelectEntity(token.entityId, token.surface)}
            onKeyDown={(e) => handleKeyDown(e, token.entityId, token.surface)}
            aria-label={
              isCollected
                ? `${token.surface}（採集済み・LOREを見る）`
                : `${token.surface}（LOREを採集）`
            }
            title={
              isCollected
                ? `${token.surface}（採集済み・LOREを見る）`
                : `${token.surface}（タップしてLOREを採集）`
            }
          >
            {isCollected ? (
              token.surface
            ) : (
              <>
                <span className="lore-lead">
                  <span className="lore-pip" aria-hidden="true" />
                  {firstChar}
                </span>
                {restChars}
              </>
            )}
          </span>
        );
      })}
    </>
  );
}
