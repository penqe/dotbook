import type { KeyboardEvent } from "react";
import type { InlineToken } from "@dotbook/core";

interface KentenTextProps {
  tokens: InlineToken[];
  collectedIds: Set<string>;
  discoveredSurfaces?: Record<string, string[]>;
  highlightFirstUncollected?: boolean;
  onSelectEntity: (entityId: string, surface: string) => void;
}

function renderProseSegment(text: string, keyPrefix: string) {
  if (!text.includes("—")) return text;
  const parts = text.split(/(—+)/g);
  return parts.map((part, idx) =>
    part.startsWith("—") ? (
      <span key={`${keyPrefix}-dash-${idx}`} className="jp-dash">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/**
 * Renders inline collectible LORE tokens using a true inline <span> (not <button>,
 * because browsers treat <button> as an atomic inline-block that cannot wrap cleanly
 * across vertical-rl lines).
 */
export function KentenText({
  tokens,
  collectedIds,
  discoveredSurfaces,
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
          return (
            <span key={index}>
              {renderProseSegment(token.value, `t-${index}`)}
            </span>
          );
        }
        const isCollected = collectedIds.has(token.entityId);
        const isNewSurface =
          isCollected &&
          discoveredSurfaces !== undefined &&
          !(discoveredSurfaces[token.entityId]?.includes(token.surface) ?? false);
        const isFtueTarget = !isCollected && index === firstUncollectedIndex;
        const className = [
          "lore-inline",
          isCollected ? "collected" : "",
          isNewSurface ? "has-new-alias" : "",
          isFtueTarget ? "is-ftue-target" : "",
        ]
          .filter(Boolean)
          .join(" ");

        const chars = Array.from(token.surface);
        const firstChar = chars[0] ?? "";
        const restChars = chars.slice(1).join("");
        const headChars = chars.slice(0, -1).join("");
        const lastChar = chars[chars.length - 1] ?? "";

        const ariaLabel = !isCollected
          ? `${token.surface}（LOREを採集）`
          : isNewSurface
            ? `${token.surface}（べつの呼び名を発見・タップで追加）`
            : `${token.surface}（採集済み・LOREを見る）`;

        const titleText = !isCollected
          ? `${token.surface}（タップしてLOREを採集）`
          : isNewSurface
            ? `${token.surface}（新しい呼び名をコレクションに追加）`
            : `${token.surface}（採集済み・LOREを見る）`;

        return (
          <span
            key={`${token.entityId}-${index}`}
            role="button"
            tabIndex={0}
            className={className}
            data-ftue-target={isFtueTarget ? "true" : undefined}
            onClick={() => onSelectEntity(token.entityId, token.surface)}
            onKeyDown={(e) => handleKeyDown(e, token.entityId, token.surface)}
            aria-label={ariaLabel}
            title={titleText}
          >
            {isCollected ? (
              <>
                {headChars}
                <span className="lore-tail">
                  {lastChar}
                  <span className="lore-done-pip" aria-hidden="true" />
                </span>
              </>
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
