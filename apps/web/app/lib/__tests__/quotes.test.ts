import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";

import {
  type CachedQuote,
  CALM_QUOTES,
  CUSTOM_QUOTE_INDEX_KEY,
  fetchAndCacheQuote,
  getCachedQuotes,
  getZenQuote,
  NAVAL_QUOTES,
  parseCustomQuotes,
  pickQuoteOnLoad,
  QUOTE_CACHE_MAX_ENTRIES,
  QUOTE_CACHE_TTL_MS,
  QUOTES_CACHE_KEY,
  saveCachedQuote,
} from "../quotes";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

let originalWindow: (Window & typeof globalThis) | undefined;
let memoryStorage: Storage;

beforeEach(() => {
  originalWindow = globalThis.window;
  memoryStorage = createMemoryStorage();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: { localStorage: memoryStorage },
  });
});

afterEach(() => {
  if (originalWindow === undefined) {
    Reflect.deleteProperty(globalThis, "window");
  } else {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      writable: true,
      value: originalWindow,
    });
  }
});

describe("curated quote collections", () => {
  test("NAVAL_QUOTES has 30+ unique, concise, properly attributed quotes", () => {
    expect(NAVAL_QUOTES.length).toBeGreaterThanOrEqual(30);
    const seen = new Set<string>();
    for (const quote of NAVAL_QUOTES) {
      expect(quote.text.trim().length).toBeGreaterThan(10);
      expect(quote.text).toBe(quote.text.trim());
      expect(quote.author).toBe("Naval Ravikant");
      expect(quote.origin).toBe("naval");
      const key = quote.text.toLowerCase();
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  test("CALM_QUOTES has ~12 unique calm quotes", () => {
    expect(CALM_QUOTES.length).toBeGreaterThanOrEqual(10);
    for (const quote of CALM_QUOTES) {
      expect(quote.text.trim().length).toBeGreaterThan(5);
      expect(quote.origin).toBe("calm");
    }
  });

  test("getZenQuote preserves backwards-compatible behavior", () => {
    expect(getZenQuote("  Stay still.  ")).toBe("Stay still.");
    const daily = getZenQuote();
    expect(CALM_QUOTES.some((q) => q.text === daily)).toBe(true);
  });
});

describe("parseCustomQuotes", () => {
  test("parses JSON string arrays and trims whitespace/outer quotes", () => {
    const raw = JSON.stringify([
      '  "First quote"  ',
      "Second quote",
      "   ",
      "\u201cThird quote\u201d",
      42,
      "",
    ]);
    expect(parseCustomQuotes(raw)).toEqual([
      "First quote",
      "Second quote",
      "Third quote",
    ]);
  });

  test("parses newline-separated quotes, ignoring blank lines and outer quotes", () => {
    const raw = [
      "",
      '  "Keep it simple."  ',
      "   ",
      "'Move with intention.'",
      "Breathe deeply.\r",
      "\u2018Stay curious.\u2019",
      "",
    ].join("\n");

    expect(parseCustomQuotes(raw)).toEqual([
      "Keep it simple.",
      "Move with intention.",
      "Breathe deeply.",
      "Stay curious.",
    ]);
  });

  test("falls back to newline parsing when input starts with '[' but is invalid JSON", () => {
    const raw = "[unclosed note\nSecond line";
    expect(parseCustomQuotes(raw)).toEqual(["[unclosed note", "Second line"]);
  });

  test("returns empty array for blank input", () => {
    expect(parseCustomQuotes("   \n\n  ")).toEqual([]);
  });
});

describe("7-day quote cache TTL, deduplication, and capping", () => {
  test("prunes quotes older than 7 days on read and deletes them from storage", () => {
    const now = 1_800_000_000_000;
    const seeded: CachedQuote[] = [
      { text: "Fresh quote", author: "A", savedAt: now - 1000 },
      {
        text: "Boundary quote",
        author: "B",
        savedAt: now - QUOTE_CACHE_TTL_MS,
      },
      {
        text: "Expired quote",
        author: "C",
        savedAt: now - QUOTE_CACHE_TTL_MS - 1,
      },
    ];
    memoryStorage.setItem(QUOTES_CACHE_KEY, JSON.stringify(seeded));

    const result = getCachedQuotes(now);
    expect(result.map((q) => q.text)).toEqual([
      "Fresh quote",
      "Boundary quote",
    ]);

    const persisted = JSON.parse(
      memoryStorage.getItem(QUOTES_CACHE_KEY) ?? "[]",
    ) as CachedQuote[];
    expect(persisted.map((q) => q.text)).toEqual([
      "Fresh quote",
      "Boundary quote",
    ]);
  });

  test("deduplicates by normalized text and prunes expired entries on write", () => {
    const now = 1_800_000_000_000;
    const seeded: CachedQuote[] = [
      {
        text: "Old expired",
        savedAt: now - QUOTE_CACHE_TTL_MS - 5000,
      },
      {
        text: "  Hello   World  ",
        author: "Origin",
        savedAt: now - 10_000,
      },
    ];
    memoryStorage.setItem(QUOTES_CACHE_KEY, JSON.stringify(seeded));

    const saved = saveCachedQuote({ text: "hello world" }, now);
    expect(saved).toHaveLength(1);
    expect(saved[0].savedAt).toBe(now);
    expect(saved[0].author).toBe("Origin");
  });

  test("caps cached entries at QUOTE_CACHE_MAX_ENTRIES keeping newest first", () => {
    const now = 1_800_000_000_000;
    for (let i = 0; i < QUOTE_CACHE_MAX_ENTRIES + 12; i += 1) {
      saveCachedQuote({ text: `Quote number ${i}` }, now + i);
    }

    const cached = getCachedQuotes(now + QUOTE_CACHE_MAX_ENTRIES + 12);
    expect(cached).toHaveLength(QUOTE_CACHE_MAX_ENTRIES);
    expect(cached[0].text).toBe(`Quote number ${QUOTE_CACHE_MAX_ENTRIES + 11}`);
    expect(cached[QUOTE_CACHE_MAX_ENTRIES - 1].text).toBe("Quote number 12");
  });

  test("handles corrupted JSON gracefully", () => {
    memoryStorage.setItem(QUOTES_CACHE_KEY, "{not valid json");
    expect(getCachedQuotes()).toEqual([]);
    expect(memoryStorage.getItem(QUOTES_CACHE_KEY)).toBeNull();
  });
});

describe("pickQuoteOnLoad", () => {
  test("naval mode picks a Naval quote and avoids lastQuoteText", () => {
    const randSpy = spyOn(Math, "random").mockReturnValue(0);
    try {
      const first = pickQuoteOnLoad("naval", []);
      expect(first.origin).toBe("naval");
      expect(first.author).toBe("Naval Ravikant");

      const second = pickQuoteOnLoad("naval", [], first.text);
      expect(second.origin).toBe("naval");
      expect(second.text).not.toBe(first.text);
    } finally {
      randSpy.mockRestore();
    }
  });

  test("custom mode cycles cleanly through customQuotes using persisted index", () => {
    const list = ["Alpha", "Beta", "Gamma"];
    expect(pickQuoteOnLoad("custom", list)).toEqual({
      text: "Alpha",
      origin: "custom",
    });
    expect(memoryStorage.getItem(CUSTOM_QUOTE_INDEX_KEY)).toBe("1");

    expect(pickQuoteOnLoad("custom", list)).toEqual({
      text: "Beta",
      origin: "custom",
    });
    expect(pickQuoteOnLoad("custom", list)).toEqual({
      text: "Gamma",
      origin: "custom",
    });
    expect(pickQuoteOnLoad("custom", list)).toEqual({
      text: "Alpha",
      origin: "custom",
    });
  });

  test("custom mode falls back to curated quotes when customQuotes is empty", () => {
    const quote = pickQuoteOnLoad("custom", []);
    expect(["naval", "calm"]).toContain(quote.origin);
    expect(quote.text.length).toBeGreaterThan(0);
  });

  test("mixed mode includes valid cached API quotes and excludes expired ones", () => {
    const now = 1_800_000_000_000;
    const apiQuote = "A valid cached API quote.";
    const expiredQuote = "An expired cached API quote.";
    memoryStorage.setItem(
      QUOTES_CACHE_KEY,
      JSON.stringify([
        { text: apiQuote, author: "API Author", savedAt: now - 1000 },
        {
          text: expiredQuote,
          author: "Old Author",
          savedAt: now - QUOTE_CACHE_TTL_MS - 10,
        },
      ]),
    );

    const randSpy = spyOn(Math, "random").mockReturnValue(0.99999);
    try {
      const picked = pickQuoteOnLoad("mixed", [], undefined, now);
      expect(picked).toEqual({
        text: apiQuote,
        author: "API Author",
        origin: "api",
      });

      const avoided = pickQuoteOnLoad("mixed", [], apiQuote, now);
      expect(avoided.text).not.toBe(apiQuote);
      expect(avoided.text).not.toBe(expiredQuote);
    } finally {
      randSpy.mockRestore();
    }
  });

  test("is SSR-safe when window is undefined", () => {
    Reflect.deleteProperty(globalThis, "window");
    expect(getCachedQuotes()).toEqual([]);
    expect(pickQuoteOnLoad("custom", ["One", "Two"])).toEqual({
      text: "One",
      origin: "custom",
    });
    expect(pickQuoteOnLoad("naval", []).origin).toBe("naval");
    expect(["naval", "calm", "api"]).toContain(
      pickQuoteOnLoad("mixed", []).origin,
    );
  });
});

describe("fetchAndCacheQuote", () => {
  test("fetches from primary endpoint (dummyjson) and caches result", async () => {
    const now = 1_800_000_000_000;
    const calls: string[] = [];
    const mockFetch = async (input: string | URL | Request) => {
      calls.push(String(input));
      return new Response(
        JSON.stringify({
          id: 1,
          quote: "Well begun is half done.",
          author: "Aristotle",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };

    const quote = await fetchAndCacheQuote({
      now,
      fetcher: mockFetch,
    });
    expect(calls[0]).toBe("https://dummyjson.com/quotes/random");
    expect(quote).toEqual({
      text: "Well begun is half done.",
      author: "Aristotle",
      origin: "api",
    });

    const cached = getCachedQuotes(now);
    expect(cached).toEqual([
      { text: "Well begun is half done.", author: "Aristotle", savedAt: now },
    ]);
  });

  test("falls back to secondary endpoint when primary fails", async () => {
    const now = 1_800_000_000_000;
    const calls: string[] = [];
    const mockFetch = async (input: string | URL | Request) => {
      const url = String(input);
      calls.push(url);
      if (url.includes("dummyjson.com")) {
        return new Response("error", { status: 503 });
      }
      return new Response(
        JSON.stringify({
          text: "Silence is golden.",
          author: "Thomas Carlyle",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };

    const quote = await fetchAndCacheQuote({
      now,
      fetcher: mockFetch,
    });
    expect(calls).toHaveLength(2);
    expect(calls[1]).toBe("https://thequoteshub.com/api/");
    expect(quote).toEqual({
      text: "Silence is golden.",
      author: "Thomas Carlyle",
      origin: "api",
    });
  });

  test("falls back to adviceslip endpoint if first two fail", async () => {
    const now = 1_800_000_000_000;
    const mockFetch = async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("adviceslip.com")) {
        return new Response(
          JSON.stringify({ slip: { id: 8, advice: "Take it easy." } }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      throw new Error("Network down");
    };

    const quote = await fetchAndCacheQuote({
      now,
      fetcher: mockFetch,
    });
    expect(quote).toEqual({ text: "Take it easy.", origin: "api" });
  });

  test("returns null when all endpoints fail without crashing", async () => {
    const mockFetch = async () => {
      throw new Error("Offline");
    };
    const quote = await fetchAndCacheQuote({
      fetcher: mockFetch,
    });
    expect(quote).toBeNull();
  });
});
