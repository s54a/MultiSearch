export type QuoteSource = "mixed" | "naval" | "custom";
export type QuoteOrigin = "naval" | "calm" | "api" | "custom";

export interface QuoteItem {
  text: string;
  author?: string;
  origin: QuoteOrigin;
}

export interface CachedQuote {
  text: string;
  author?: string;
  savedAt: number;
}

export interface FetchQuoteOptions {
  now?: number;
  signal?: AbortSignal;
  fetcher?: (
    input: string | URL | Request,
    init?: RequestInit,
  ) => Promise<Response>;
  timeoutMs?: number;
}

export const QUOTES_CACHE_KEY = "multisearch:v2:quotes-cache";
export const CUSTOM_QUOTE_INDEX_KEY = "multisearch:v2:custom-quote-idx";
export const QUOTE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const QUOTE_CACHE_MAX_ENTRIES = 50;

const DEFAULT_FETCH_TIMEOUT_MS = 6000;

const NAVAL_QUOTE_TEXTS: readonly string[] = [
  "Seek wealth, not money or status. Wealth is having assets that earn while you sleep.",
  "Earn with your mind, not your time.",
  "Play long-term games with long-term people.",
  "All the returns in life, whether in wealth, relationships, or knowledge, come from compound interest.",
  "Pick business partners with high intelligence, energy, and, above all, integrity.",
  "You're not going to get rich renting out your time. You must own equity (a piece of a business) to gain your financial freedom.",
  "Specific knowledge is found by pursuing your genuine curiosity and passion rather than whatever is hot right now.",
  "Code and media are permissionless leverage. They're the leverage behind the newly rich.",
  "Fortunes require leverage. Business leverage comes from capital, people, and products with no marginal cost of replication.",
  "Learn to sell. Learn to build. If you can do both, you will be unstoppable.",
  "Escape competition through authenticity.",
  "No one can compete with you on being you.",
  "Productize yourself.",
  "Impatience with actions, patience with results.",
  "Work as hard as you can. Even though who you work with and what you work on are more important than how hard you work.",
  "If you can't see yourself working with someone for life, don't work with them for a day.",
  "Set and enforce an aspirational personal hourly rate.",
  "Study microeconomics, game theory, psychology, persuasion, ethics, mathematics, and computers.",
  "Judgment requires experience, but can be built faster by learning foundational skills.",
  "Read what you love until you love to read.",
  "Reading is faster than listening. Doing is faster than watching.",
  "The genuine love for reading itself, when cultivated, is a superpower.",
  "The most important skill for getting rich is becoming a perpetual learner.",
  "Inspiration is perishable; act on it immediately.",
  "A calm mind, a fit body, and a house full of love. These things cannot be bought. They must be earned.",
  "Health, love, and your mission, in that order. Nothing else matters.",
  "The three big ones in life are wealth, health, and happiness. We pursue them in that order, but their importance is reverse.",
  "Happiness is a choice and a skill, and you can dedicate yourself to learning that skill and making that choice.",
  "Happiness is the state when nothing is missing.",
  "Desire is a contract that you make with yourself to be unhappy until you get what you want.",
  "Peace is happiness at rest, and happiness is peace in motion.",
  "A busy calendar and a busy mind will destroy your ability to do anything great.",
  "A rational person can find peace by cultivating indifference to things outside of their control.",
  "Meditation is intermittent fasting for the mind.",
  "Self-esteem is just the reputation you have with yourself.",
  "The closer you want to get to the truth, the more silent you have to become inside.",
  "The measure of wisdom is how calm you are when facing any given situation.",
  "Retirement is when you stop sacrificing today for an imaginary tomorrow.",
  "Money won't solve all of your problems, but it will solve all of your money problems.",
  "If you're evenly split on a difficult decision, take the path more painful in the short term.",
];

export const NAVAL_QUOTES: readonly QuoteItem[] = NAVAL_QUOTE_TEXTS.map(
  (text) => ({
    text,
    author: "Naval Ravikant",
    origin: "naval",
  }),
);

const CALM_QUOTE_TEXTS: readonly string[] = [
  "Simplicity is the ultimate sophistication.",
  "Clarity precedes mastery.",
  "Focus is a matter of deciding what things you are not going to do.",
  "Less noise, deeper work.",
  "Make it simple, but significant.",
  "One thing at a time, done well.",
  "Small deliberate steps compound faster than frantic sprints.",
  "Silence is where clear ideas surface.",
  "Energy flows where attention goes.",
  "Build things that feel calm to use.",
  "Subtract until only the essential remains.",
  "Speed follows clarity.",
];

export const CALM_QUOTES: readonly QuoteItem[] = CALM_QUOTE_TEXTS.map(
  (text) => ({
    text,
    origin: "calm",
  }),
);

interface QuoteEndpoint {
  url: string;
  parse: (data: unknown) => { text: string; author?: string } | null;
}

/**
 * Free, no-key, CORS-verified quotes endpoints (ordered by preference).
 * - dummyjson.com/quotes/random: HTTP 200, echoes Origin in ACAO
 * - thequoteshub.com/api/: HTTP 200, ACAO: *
 * - api.adviceslip.com/advice: HTTP 200, ACAO: *
 */
const QUOTE_ENDPOINTS: readonly QuoteEndpoint[] = [
  {
    url: "https://dummyjson.com/quotes/random",
    parse: (data) => {
      if (!isRecord(data)) return null;
      const text = cleanQuoteText(data.quote);
      if (!text) return null;
      const author = cleanAuthor(data.author);
      return author ? { text, author } : { text };
    },
  },
  {
    url: "https://thequoteshub.com/api/",
    parse: (data) => {
      if (!isRecord(data)) return null;
      const text = cleanQuoteText(data.text);
      if (!text) return null;
      const author = cleanAuthor(data.author);
      return author ? { text, author } : { text };
    },
  },
  {
    url: "https://api.adviceslip.com/advice",
    parse: (data) => {
      if (!isRecord(data) || !isRecord(data.slip)) return null;
      const text = cleanQuoteText(data.slip.advice);
      return text ? { text } : null;
    },
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function normalizeQuoteText(text: string): string {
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

function readCustomIndex(storage: Storage): number {
  try {
    const raw = storage.getItem(CUSTOM_QUOTE_INDEX_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeCustomIndex(storage: Storage, index: number): void {
  try {
    storage.setItem(CUSTOM_QUOTE_INDEX_KEY, String(index));
  } catch {
    // ignore
  }
}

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
