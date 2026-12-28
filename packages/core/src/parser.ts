import type { InlineToken } from "./schema.js";

const KENTEN_PATTERN = /\[\[([^|\]]+)\|([a-z]+:[a-z0-9-]+)\]\]/g;

/**
 * Parses inline kenten markup `[[surface|entity:id]]` into renderable tokens.
 * Keeping inline markup in YAML lets human editors rewrite prose freely
 * without breaking character offsets.
 */
export function parseKentenText(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(KENTEN_PATTERN)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      tokens.push({
        type: "text",
        value: input.slice(lastIndex, matchIndex),
      });
    }

    tokens.push({
      type: "kenten",
      surface: match[1],
      entityId: match[2],
    });

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < input.length) {
    tokens.push({
      type: "text",
      value: input.slice(lastIndex),
    });
  }

  return tokens;
}

/**
 * Extracts unique entity IDs referenced by kenten tokens in order of first appearance.
 */
export function extractEntityIds(tokens: InlineToken[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  for (const token of tokens) {
    if (token.type === "kenten" && !seen.has(token.entityId)) {
      seen.add(token.entityId);
      ordered.push(token.entityId);
    }
  }

  return ordered;
}
