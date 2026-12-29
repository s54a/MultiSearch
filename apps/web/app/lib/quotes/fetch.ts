import {
  getCachedQuotes,
  getStorage,
  normalizeQuoteText,
  readCustomIndex,
  saveCachedQuote,
  writeCustomIndex,
} from "./cache";
import {
  CALM_QUOTES,
  DEFAULT_FETCH_TIMEOUT_MS,
  NAVAL_QUOTES,
  QUOTE_ENDPOINTS,
} from "./data";
import type { FetchQuoteOptions, QuoteItem, QuoteSource } from "./types";

function pickRandomAvoiding(
  pool: readonly QuoteItem[],
  lastQuoteText?: string,
): QuoteItem {
  if (pool.length === 1) return pool[0];
  const lastKey = lastQuoteText ? normalizeQuoteText(lastQuoteText) : "";
  const candidates = lastKey
    ? pool.filter((q) => normalizeQuoteText(q.text) !== lastKey)
    : pool;
  const activePool = candidates.length > 0 ? candidates : pool;
  const index = Math.floor(Math.random() * activePool.length);
  return activePool[index];
}

function buildMixedPool(now: number): QuoteItem[] {
  const seen = new Set<string>();
  const pool: QuoteItem[] = [];

  for (const item of [...NAVAL_QUOTES, ...CALM_QUOTES]) {
    const key = normalizeQuoteText(item.text);
    if (seen.has(key)) continue;
    seen.add(key);
    pool.push(item);
  }

  for (const cached of getCachedQuotes(now)) {
    const key = normalizeQuoteText(cached.text);
    if (seen.has(key)) continue;
    seen.add(key);
    pool.push(
      cached.author
        ? { text: cached.text, author: cached.author, origin: "api" }
        : { text: cached.text, origin: "api" },
    );
  }

  return pool;
}

/**
 * Picks a quote for the current page load according to the selected QuoteSource.
 * - "naval": random Naval Ravikant quote, avoiding `lastQuoteText` when possible.
 * - "custom": cycles cleanly through `customQuotes` via persisted index; falls back to curated quotes if empty.
 * - "mixed": random quote from Naval, calm, and valid (non-expired) cached API quotes, avoiding `lastQuoteText`.
 */
export function pickQuoteOnLoad(
  source: QuoteSource,
  customQuotes: string[],
  lastQuoteText?: string,
  now: number = Date.now(),
): QuoteItem {
  if (source === "naval") {
    return pickRandomAvoiding(NAVAL_QUOTES, lastQuoteText);
  }

  if (source === "custom") {
    const cleaned = customQuotes
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    if (cleaned.length > 0) {
      const storage = getStorage();
      const storedIndex = storage ? readCustomIndex(storage) : 0;
      const index =
        ((storedIndex % cleaned.length) + cleaned.length) % cleaned.length;
      if (storage) {
        writeCustomIndex(storage, (index + 1) % cleaned.length);
      }
      return { text: cleaned[index], origin: "custom" };
    }
    return pickRandomAvoiding([...NAVAL_QUOTES, ...CALM_QUOTES], lastQuoteText);
  }

  return pickRandomAvoiding(buildMixedPool(now), lastQuoteText);
}

/**
 * Fetches a fresh quote from the free CORS-verified API fallback chain and caches it
 * under QUOTES_CACHE_KEY (pruning entries older than 7 days). Returns null if offline/all fail.
 */
export async function fetchAndCacheQuote(
  options?: FetchQuoteOptions,
): Promise<QuoteItem | null> {
  const doFetch =
    options?.fetcher ?? (typeof fetch === "function" ? fetch : undefined);
  if (!doFetch) return null;

  const now = options?.now ?? Date.now();
  const timeoutMs = options?.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS;

  for (const endpoint of QUOTE_ENDPOINTS) {
    if (options?.signal?.aborted) return null;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | undefined;
    let signal = options?.signal;

    if (!signal && typeof AbortController !== "undefined" && timeoutMs > 0) {
      controller = new AbortController();
      signal = controller.signal;
      timer = setTimeout(() => controller?.abort(), timeoutMs);
    }

    try {
      const response = await doFetch(
        endpoint.url,
        signal ? { signal } : undefined,
      );
      if (!response.ok) continue;

      const data: unknown = await response.json();
      const parsed = endpoint.parse(data);
      if (!parsed) continue;

      saveCachedQuote(parsed, now);
      return parsed.author
        ? { text: parsed.text, author: parsed.author, origin: "api" }
        : { text: parsed.text, origin: "api" };
    } catch {
      // Try next endpoint in fallback chain
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  return null;
}

/** Picks a calm daily quote deterministically so it stays grounded across reloads. */
export function getZenQuote(customQuote?: string): string {
  const clean = customQuote?.trim();
  if (clean) return clean;
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000,
  );
  return CALM_QUOTES[dayOfYear % CALM_QUOTES.length].text;
}
