import type { SearchEngine } from "./types";

/**
 * Extracts inline param overrides from query text, e.g.:
 * "wireless mouse sort:price-asc-rank" -> { cleanQuery: "wireless mouse", overrides: { sort: "price-asc-rank" } }
 */
export function parseQueryParams(
  rawQuery: string,
  allowedKeys: Set<string>,
): { cleanQuery: string; overrides: Record<string, string> } {
  if (allowedKeys.size === 0 || !rawQuery.includes(":")) {
    return { cleanQuery: rawQuery.trim(), overrides: {} };
  }

  const overrides: Record<string, string> = {};
  const tokens = rawQuery.trim().split(/\s+/);
  const kept: string[] = [];

  for (const token of tokens) {
    const match = token.match(/^([a-zA-Z0-9_-]+):(.+)$/);
    if (match && allowedKeys.has(match[1].toLowerCase())) {
      overrides[match[1].toLowerCase()] = match[2];
    } else {
      kept.push(token);
    }
  }

  return {
    cleanQuery: kept.join(" ").trim(),
    overrides,
  };
}

/**
 * Builds the final URL for a search engine given a query and optional param overrides.
 * Handles:
 * - Direct non-searchable URLs
 * - Empty queries (navigates to site origin instead of empty search)
 * - Classic `%s` placeholder
 * - Modern `{query}` placeholder
 * - Multi-param `{sort}`, `{brand}`, etc. with defaults + overrides
 */
export function buildEngineUrl(
  engine: SearchEngine,
  query: string,
  paramOverrides?: Record<string, string>,
): string {
  const trimmed = query.trim();

  if (
    engine.directOnly ||
    (!engine.url.includes("%s") && !engine.url.includes("{query}"))
  ) {
    return engine.url;
  }

  // If user pressed Enter with no query on a searchable engine, open its homepage cleanly
  if (!trimmed) {
    try {
      const sanitized = engine.url
        .replace(/%s/g, "x")
        .replace(/\{[^}]+\}/g, "x");
      return new URL(sanitized).origin;
    } catch {
      return engine.url;
    }
  }

  const encoded = encodeURIComponent(trimmed);
  let url = engine.url.replace(/%s/g, encoded).replace(/\{query\}/g, encoded);

  // Substitute multi-params
  if (engine.params && engine.params.length > 0) {
    for (const param of engine.params) {
      const overrideVal =
        paramOverrides?.[param.key] ??
        paramOverrides?.[param.key.toLowerCase()];
      const finalVal = overrideVal ?? param.defaultValue ?? "";
      url = url.replace(
        new RegExp(`\\{${param.key}\\}`, "g"),
        encodeURIComponent(finalVal),
      );
    }
  }

  // Clean up any leftover unconfigured {placeholder}
  url = url.replace(/\{[^}]+\}/g, "");
  return url;
}

/**
 * Extracts all `{param}` names (excluding `{query}`) from a URL template.
 */
export function detectTemplateParams(urlTemplate: string): string[] {
  const keys = new Set<string>();
  const regex = /\{([a-zA-Z0-9_-]+)\}/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(urlTemplate)) !== null) {
    const key = match[1];
    if (key.toLowerCase() !== "query") {
      keys.add(key);
    }
  }
  return Array.from(keys);
}
