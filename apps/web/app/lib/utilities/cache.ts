// ── Async Caching & Fetch Helpers ───────────────────────────────────────────

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
export const IP_TTL_MS = 15 * 60 * 1000;
export const CURRENCY_TTL_MS = 6 * 60 * 60 * 1000;
export const WEATHER_TTL_MS = 10 * 60 * 1000;
export const DICTIONARY_TTL_MS = 24 * 60 * 60 * 1000;
const FX_STORAGE_PREFIX = "multisearch:fx:";

export function getCached<T>(key: string): T | undefined {
  const entry = memoryCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return undefined;
  }
  return entry.value as T;
}

export function setCached<T>(key: string, value: T, ttlMs: number): void {
  memoryCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function getStoredFx(
  key: string,
): { rate: number; date?: string } | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(FX_STORAGE_PREFIX + key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as CacheEntry<{
      rate: number;
      date?: string;
    }>;
    if (
      !parsed ||
      typeof parsed.expiresAt !== "number" ||
      Date.now() > parsed.expiresAt
    ) {
      window.localStorage.removeItem(FX_STORAGE_PREFIX + key);
      return undefined;
    }
    if (
      typeof parsed.value?.rate !== "number" ||
      !Number.isFinite(parsed.value.rate)
    ) {
      return undefined;
    }
    return parsed.value;
  } catch {
    return undefined;
  }
}

export function setStoredFx(
  key: string,
  value: { rate: number; date?: string },
  ttlMs: number,
): void {
  if (typeof window === "undefined") return;
  try {
    const entry: CacheEntry<{ rate: number; date?: string }> = {
      value,
      expiresAt: Date.now() + ttlMs,
    };
    window.localStorage.setItem(FX_STORAGE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

/** Clear all in-memory (and FX localStorage) utility caches. */
export function clearUtilityCache(): void {
  memoryCache.clear();
  if (typeof window !== "undefined") {
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(FX_STORAGE_PREFIX)) toRemove.push(k);
      }
      for (const k of toRemove) {
        window.localStorage.removeItem(k);
      }
    } catch {
      // Ignore storage access errors
    }
  }
}

export function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === "AbortError") ||
    (err instanceof Error && err.name === "AbortError")
  );
}

export async function fetchJson<T>(
  url: string,
  signal?: AbortSignal,
): Promise<T | null> {
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (err) {
    if (isAbortError(err)) throw err;
    return null;
  }
}
