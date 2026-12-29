import {
  CUSTOM_QUOTE_INDEX_KEY,
  QUOTE_CACHE_MAX_ENTRIES,
  QUOTE_CACHE_TTL_MS,
  QUOTES_CACHE_KEY,
} from "./data";
import type { CachedQuote } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function normalizeQuoteText(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

function stripOuterQuotes(value: string): string {
  let out = value.trim();
  const pairs: readonly [string, string][] = [
    ['"', '"'],
    ["'", "'"],
    ["\u201c", "\u201d"],
    ["\u2018", "\u2019"],
  ];
  while (out.length >= 2) {
    const matched = pairs.some(
      ([open, close]) => out.startsWith(open) && out.endsWith(close),
    );
    if (!matched) break;
    out = out.slice(1, -1).trim();
  }
  return out;
}

function cleanQuoteText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/\s+/g, " ");
  return cleaned.length > 0 ? cleaned : null;
}

function cleanAuthor(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = value.trim().replace(/\s+/g, " ");
  return cleaned.length > 0 ? cleaned : undefined;
}

function pruneAndDedupe(
  entries: readonly unknown[],
  now: number,
): { items: CachedQuote[]; changed: boolean } {
  let changed = false;
  const byKey = new Map<string, CachedQuote>();

  for (const raw of entries) {
    if (!isRecord(raw)) {
      changed = true;
      continue;
    }
    const text = cleanQuoteText(raw.text);
    const savedAt = raw.savedAt;
    if (
      !text ||
      typeof savedAt !== "number" ||
      !Number.isFinite(savedAt) ||
      now - savedAt > QUOTE_CACHE_TTL_MS
    ) {
      changed = true;
      continue;
    }

    const author = cleanAuthor(raw.author);
    const key = normalizeQuoteText(text);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, author ? { text, author, savedAt } : { text, savedAt });
      if (text !== raw.text || author !== raw.author) {
        changed = true;
      }
      continue;
    }

    changed = true;
    const isNewer = savedAt >= existing.savedAt;
    const mergedAuthor = isNewer
      ? (author ?? existing.author)
      : (existing.author ?? author);
    const mergedText = isNewer ? text : existing.text;
    const mergedSavedAt = isNewer ? savedAt : existing.savedAt;
    byKey.set(
      key,
      mergedAuthor
        ? { text: mergedText, author: mergedAuthor, savedAt: mergedSavedAt }
        : { text: mergedText, savedAt: mergedSavedAt },
    );
  }

  const sorted = Array.from(byKey.values()).sort(
    (a, b) => b.savedAt - a.savedAt,
  );
  if (sorted.length > QUOTE_CACHE_MAX_ENTRIES) {
    changed = true;
  }
  const capped = sorted.slice(0, QUOTE_CACHE_MAX_ENTRIES);
  if (capped.length !== entries.length) {
    changed = true;
  }
  return { items: capped, changed };
}

function writeCache(storage: Storage, items: readonly CachedQuote[]): void {
  try {
    storage.setItem(QUOTES_CACHE_KEY, JSON.stringify(items));
  } catch {
    // Quota exceeded or storage disabled
  }
}

/**
 * Reads cached API quotes from localStorage, pruning entries older than 7 days,
 * deduplicating by normalized text, and capping size. Persists cleanup if needed.
 */
export function getCachedQuotes(now: number = Date.now()): CachedQuote[] {
  const storage = getStorage();
  if (!storage) return [];

  let raw: string | null;
  try {
    raw = storage.getItem(QUOTES_CACHE_KEY);
  } catch {
    return [];
  }
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    try {
      storage.removeItem(QUOTES_CACHE_KEY);
    } catch {
      // ignore
    }
    return [];
  }

  if (!Array.isArray(parsed)) {
    writeCache(storage, []);
    return [];
  }

  const { items, changed } = pruneAndDedupe(parsed, now);
  if (changed) {
    writeCache(storage, items);
  }
  return items;
}

/**
 * Saves an API quote into localStorage while pruning expired entries (>7 days),
 * deduplicating by normalized text, and capping at QUOTE_CACHE_MAX_ENTRIES.
 */
export function saveCachedQuote(
  quote: { text: string; author?: string },
  now: number = Date.now(),
): CachedQuote[] {
  const text = cleanQuoteText(quote.text);
  const existing = getCachedQuotes(now);
  if (!text) return existing;

  const author = cleanAuthor(quote.author);
  const entry: CachedQuote = author
    ? { text, author, savedAt: now }
    : { text, savedAt: now };

  const { items } = pruneAndDedupe([entry, ...existing], now);
  const storage = getStorage();
  if (storage) {
    writeCache(storage, items);
  }
  return items;
}

/**
 * Parses user-supplied custom quotes from either a JSON string array
 * (`["Quote 1", "Quote 2"]`) or newline-separated lines.
 * Trims whitespace, strips wrapping outer quotes, and drops blank entries.
 */
export function parseCustomQuotes(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("[")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item): item is string => typeof item === "string")
          .map((item) => stripOuterQuotes(item))
          .filter((item) => item.length > 0);
      }
    } catch {
      // Not valid JSON array; fall back to newline-separated parsing
    }
  }

  return raw
    .split(/\r?\n/)
    .map((line) => stripOuterQuotes(line))
    .filter((line) => line.length > 0);
}

export function readCustomIndex(storage: Storage): number {
  try {
    const raw = storage.getItem(CUSTOM_QUOTE_INDEX_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function writeCustomIndex(storage: Storage, index: number): void {
  try {
    storage.setItem(CUSTOM_QUOTE_INDEX_KEY, String(index));
  } catch {
    // ignore
  }
}
