import { afterEach, describe, expect, test } from "bun:test";
import {
  clearUtilityCache,
  evaluateSyncUtility,
  matchAsyncUtility,
  runAsyncUtility,
} from "../utilities";

const originalFetch = globalThis.fetch;

function setMockFetch(
  handler: (input: string | URL | Request) => Promise<Response>,
): void {
  globalThis.fetch = Object.assign(handler, {
    preconnect: originalFetch.preconnect,
  });
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  clearUtilityCache();
});

describe("non-hijacking guards", () => {
  const normalQueries = [
    "",
    "a",
    "v",
    "z",
    "hello",
    "new york",
    "yt",
    "gpt",
    "settings",
    "dark",
    "light",
    "2026",
    "25% of 400",
    "1200 + 18%",
    "sqrt(144)",
    "wireless mouse",
    "time",
    "10 km to kg",
    "1000 usd to xyz",
  ];

  test("evaluateSyncUtility returns null for normal searches and math", () => {
    for (const q of normalQueries) {
      expect(evaluateSyncUtility(q)).toBeNull();
    }
  });

  test("matchAsyncUtility returns null for normal searches and sync utilities", () => {
    for (const q of [
      ...normalQueries,
      "10 km to mi",
      "#38bdf8",
      "uuid",
      "time tokyo",
      "today",
      "b64 hello",
    ]) {
      expect(matchAsyncUtility(q)).toBeNull();
    }
  });
});

describe("unit converter", () => {
  test("converts length, weight, temperature, data, speed, and time", () => {
    const km = evaluateSyncUtility("10 km to mi");
    expect(km?.kind).toBe("unit");
    if (km?.kind === "unit") {
      expect(km.toUnit).toBe("mi");
      expect(km.toValue).toBeCloseTo(6.2137, 3);
      expect(km.copyValue).toBe("6.2137 mi");
    }

    const temp = evaluateSyncUtility("72 f to c");
    expect(temp?.kind).toBe("unit");
    if (temp?.kind === "unit") {
      expect(temp.toUnit).toBe("C");
      expect(temp.toValue).toBeCloseTo(22.22, 1);
      expect(temp.title).toContain("°C");
    }

    const negTemp = evaluateSyncUtility("-40 c to f");
    expect(negTemp?.kind).toBe("unit");
    if (negTemp?.kind === "unit") {
      expect(negTemp.toValue).toBeCloseTo(-40, 4);
    }

    const weight = evaluateSyncUtility("5 kg in lb");
    expect(weight?.kind).toBe("unit");
    if (weight?.kind === "unit") {
      expect(weight.toValue).toBeCloseTo(11.0231, 3);
    }

    const data = evaluateSyncUtility("2 gb to mb");
    expect(data?.kind).toBe("unit");
    if (data?.kind === "unit") {
      expect(data.toValue).toBe(2048);
      expect(data.subtitle).toContain("1024-based");
    }

    const cmFt = evaluateSyncUtility("180 cm to ft");
    expect(cmFt?.kind).toBe("unit");
    if (cmFt?.kind === "unit") {
      expect(cmFt.toValue).toBeCloseTo(5.9055, 3);
    }

    const speed = evaluateSyncUtility("100 mph to kmh");
    expect(speed?.kind).toBe("unit");
    if (speed?.kind === "unit") {
      expect(speed.toValue).toBeCloseTo(160.9344, 3);
    }

    // Disambiguate "ms": speed vs time
    const speedMs = evaluateSyncUtility("100 mph to ms");
    expect(speedMs?.kind).toBe("unit");
    if (speedMs?.kind === "unit") {
      expect(speedMs.category).toBe("speed");
      expect(speedMs.toUnit).toBe("m/s");
      expect(speedMs.toValue).toBeCloseTo(44.704, 2);
    }

    const timeMs = evaluateSyncUtility("1500 ms to sec");
    expect(timeMs?.kind).toBe("unit");
    if (timeMs?.kind === "unit") {
      expect(timeMs.category).toBe("time");
      expect(timeMs.toValue).toBe(1.5);
    }

    const time = evaluateSyncUtility("2.5 hrs to min");
    expect(time?.kind).toBe("unit");
    if (time?.kind === "unit") {
      expect(time.toValue).toBe(150);
    }
  });
});

describe("world clock and timezone converter", () => {
  test("resolves common cities and timezone aliases", () => {
    for (const q of [
      "time tokyo",
      "time nyc",
      "time london",
      "time ist",
      "time utc",
      "time sf",
      "time delhi",
      "time singapore",
      "time sydney",
    ]) {
      const res = evaluateSyncUtility(q);
      expect(res?.kind).toBe("clock");
      expect(res?.copyValue.length).toBeGreaterThan(0);
    }
  });

  test("converts time between timezones", () => {
    const res = evaluateSyncUtility("5pm est to ist");
    expect(res?.kind).toBe("clock");
    if (res?.kind === "clock") {
      expect(res.timezone).toBe("Asia/Kolkata");
      // Depending on DST, 5pm ET is either 2:30 AM (+1 day) or 3:30 AM (+1 day) IST
      expect(res.title).toMatch(/(2:30|3:30)\s*AM\s*GMT\+5:30|IST/i);
      expect(res.subtitle).toContain("5:00 PM");
    }

    const utcToTokyo = evaluateSyncUtility("14:00 utc to tokyo");
    expect(utcToTokyo?.kind).toBe("clock");
    if (utcToTokyo?.kind === "clock") {
      expect(utcToTokyo.timeText).toBe("11:00 PM");
    }

    expect(evaluateSyncUtility("25:00 utc to tokyo")).toBeNull();
    expect(evaluateSyncUtility("time unknowncity")).toBeNull();
  });
});

describe("color converter", () => {
  test("converts hex, shorthand hex, rgb, and hsl", () => {
    const hex = evaluateSyncUtility("#38bdf8");
    expect(hex?.kind).toBe("color");
    if (hex?.kind === "color") {
      expect(hex.hex).toBe("#38bdf8");
      expect(hex.swatch).toBe("#38bdf8");
      expect(hex.rgb).toBe("rgb(56, 189, 248)");
      expect(hex.hsl).toBe("hsl(198, 93%, 60%)");
      expect(hex.copyValue).toBe("#38bdf8");
    }

    const shortHex = evaluateSyncUtility("#fff");
    expect(shortHex?.kind).toBe("color");
    if (shortHex?.kind === "color") {
      expect(shortHex.hex).toBe("#ffffff");
      expect(shortHex.rgb).toBe("rgb(255, 255, 255)");
      expect(shortHex.hsl).toBe("hsl(0, 0%, 100%)");
    }

    const rgb = evaluateSyncUtility("rgb(56, 189, 248)");
    expect(rgb?.kind).toBe("color");
    if (rgb?.kind === "color") {
      expect(rgb.hex).toBe("#38bdf8");
    }

    const hsl = evaluateSyncUtility("hsl(198, 93%, 60%)");
    expect(hsl?.kind).toBe("color");
    if (hsl?.kind === "color") {
      expect(hsl.rgb).toBe("rgb(58, 191, 248)");
    }

    expect(evaluateSyncUtility("rgb(300, 0, 0)")).toBeNull();
    expect(evaluateSyncUtility("hsl(120, 150%, 50%)")).toBeNull();
  });
});

describe("dev and text utilities", () => {
  test("generates UUIDs and clamped cryptographic passwords", () => {
    const uuid = evaluateSyncUtility("uuid");
    expect(uuid?.kind).toBe("uuid");
    expect(uuid?.copyValue).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );

    const guid = evaluateSyncUtility("guid");
    expect(guid?.kind).toBe("uuid");

    const pwDefault = evaluateSyncUtility("password");
    expect(pwDefault?.kind).toBe("password");
    expect(pwDefault?.copyValue.length).toBe(18);

    const pw20 = evaluateSyncUtility("password 20");
    expect(pw20?.copyValue.length).toBe(20);

    const pwLow = evaluateSyncUtility("pass 3");
    expect(pwLow?.copyValue.length).toBe(8);

    const pwHigh = evaluateSyncUtility("password 999");
    expect(pwHigh?.copyValue.length).toBe(64);
  });

  test("handles unix timestamps (current, 10-digit sec, 13-digit ms)", () => {
    const now = evaluateSyncUtility("unix");
    expect(now?.kind).toBe("timestamp");
    expect(now?.copyValue).toMatch(/^\d{10}$/);

    const sec = evaluateSyncUtility("1700000000");
    expect(sec?.kind).toBe("timestamp");
    expect(sec?.title).toBe("2023-11-14T22:13:20.000Z");

    const ms = evaluateSyncUtility("1700000000000");
    expect(ms?.kind).toBe("timestamp");
    expect(ms?.title).toBe("2023-11-14T22:13:20.000Z");
  });

  test("encodes/decodes base64 (UTF-8 safe) and URL strings", () => {
    const enc = evaluateSyncUtility("b64 hello 🌍");
    expect(enc?.kind).toBe("base64");
    expect(enc?.copyValue).toBe("aGVsbG8g8J+MjQ==");

    const dec = evaluateSyncUtility("b64d aGVsbG8g8J+MjQ==");
    expect(dec?.kind).toBe("base64");
    expect(dec?.copyValue).toBe("hello 🌍");

    expect(evaluateSyncUtility("b64d !!!not-base64!!!")).toBeNull();

    const uEnc = evaluateSyncUtility("urlencode a b&c=d");
    expect(uEnc?.kind).toBe("url");
    expect(uEnc?.copyValue).toBe("a%20b%26c%3Dd");

    const uDec = evaluateSyncUtility("urldecode a%20b%26c%3Dd");
    expect(uDec?.kind).toBe("url");
    expect(uDec?.copyValue).toBe("a b&c=d");

    expect(evaluateSyncUtility("urldecode %E0%A4%A")).toBeNull();
  });

  test("converts text case and counts chars/words/lines", () => {
    expect(evaluateSyncUtility("upper Hello World")?.copyValue).toBe(
      "HELLO WORLD",
    );
    expect(evaluateSyncUtility("lower Hello World")?.copyValue).toBe(
      "hello world",
    );
    expect(evaluateSyncUtility("title hello world")?.copyValue).toBe(
      "Hello World",
    );
    expect(evaluateSyncUtility("slug Café & Bar 2026!")?.copyValue).toBe(
      "cafe-bar-2026",
    );
    expect(evaluateSyncUtility("camel hello_world-test")?.copyValue).toBe(
      "helloWorldTest",
    );
    expect(evaluateSyncUtility("snake helloWorldTest")?.copyValue).toBe(
      "hello_world_test",
    );

    const lenRes = evaluateSyncUtility("len hi there");
    expect(lenRes?.kind).toBe("stats");
    expect(lenRes?.copyValue).toBe("8");
    expect(lenRes?.subtitle).toContain("7 no spaces");
    expect(lenRes?.subtitle).toContain("2 words");

    const wordsRes = evaluateSyncUtility("words one two three");
    expect(wordsRes?.kind).toBe("stats");
    expect(wordsRes?.copyValue).toBe("3");
  });
});

describe("date math", () => {
  test("supports today, tomorrow, yesterday, days until/since, and date +/-", () => {
    const today = evaluateSyncUtility("today");
    expect(today?.kind).toBe("date");
    expect(today?.copyValue).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const tomorrow = evaluateSyncUtility("tomorrow");
    expect(tomorrow?.kind).toBe("date");

    const yesterday = evaluateSyncUtility("yesterday");
    expect(yesterday?.kind).toBe("date");

    const until = evaluateSyncUtility("days until 2027-01-01");
    expect(until?.kind).toBe("date");
    expect(until?.copyValue).toMatch(/^\d+$/);

    const since = evaluateSyncUtility("days since 2025-01-01");
    expect(since?.kind).toBe("date");
    expect(since?.copyValue).toMatch(/^\d+$/);

    expect(evaluateSyncUtility("days until 2026-02-31")).toBeNull();

    const plusDays = evaluateSyncUtility("date + 30 days");
    expect(plusDays?.kind).toBe("date");
    expect(plusDays?.subtitle).toContain("+ 30 days");

    const minusWeeks = evaluateSyncUtility("date - 2 weeks");
    expect(minusWeeks?.kind).toBe("date");
    expect(minusWeeks?.subtitle).toContain("- 2 weeks");

    const plusMonths = evaluateSyncUtility("date + 3 months");
    expect(plusMonths?.kind).toBe("date");
    expect(plusMonths?.subtitle).toContain("+ 3 months");
  });
});

describe("async utility matchers and fetchers", () => {
  test("matches ip, currency, weather, and dictionary queries", () => {
    expect(matchAsyncUtility("ip")?.kind).toBe("ip");
    expect(matchAsyncUtility("my ip")?.kind).toBe("ip");
    expect(matchAsyncUtility("public ip")?.kind).toBe("ip");
    expect(matchAsyncUtility("what is my ip")?.kind).toBe("ip");
    expect(matchAsyncUtility("ipv4")?.kind).toBe("ip");

    const fx1 = matchAsyncUtility("100 usd to inr");
    expect(fx1?.kind).toBe("currency");
    if (fx1?.kind === "currency") {
      expect(fx1.amount).toBe(100);
      expect(fx1.from).toBe("USD");
      expect(fx1.to).toBe("INR");
    }

    const fx2 = matchAsyncUtility("$25 to inr");
    expect(fx2?.kind).toBe("currency");
    if (fx2?.kind === "currency") {
      expect(fx2.amount).toBe(25);
      expect(fx2.from).toBe("USD");
      expect(fx2.to).toBe("INR");
    }

    const fx3 = matchAsyncUtility("€100 in gbp");
    expect(fx3?.kind).toBe("currency");
    if (fx3?.kind === "currency") {
      expect(fx3.from).toBe("EUR");
      expect(fx3.to).toBe("GBP");
    }

    expect(matchAsyncUtility("weather")?.kind).toBe("weather");
    const wd = matchAsyncUtility("weather delhi");
    expect(wd?.kind).toBe("weather");
    if (wd?.kind === "weather") expect(wd.city).toBe("delhi");

    const tl = matchAsyncUtility("temp london");
    expect(tl?.kind).toBe("weather");
    if (tl?.kind === "weather") expect(tl.city).toBe("london");

    const def = matchAsyncUtility("define ephemeral");
    expect(def?.kind).toBe("dictionary");
    if (def?.kind === "dictionary") expect(def.word).toBe("ephemeral");

    const meaning = matchAsyncUtility("meaning serendipity");
    expect(meaning?.kind).toBe("dictionary");
    if (meaning?.kind === "dictionary")
      expect(meaning.word).toBe("serendipity");
  });

  test("runAsyncUtility fetches and caches IP with ipify fallback", async () => {
    let calls = 0;
    setMockFetch(async (input) => {
      calls++;
      const url = String(input);
      if (url.includes("ipapi.co")) {
        return new Response("rate limited", { status: 429 });
      }
      return new Response(JSON.stringify({ ip: "203.0.113.7" }), {
        status: 200,
      });
    });

    const query = matchAsyncUtility("ip")!;
    const first = await runAsyncUtility(query);
    expect(first?.kind).toBe("ip");
    expect(first?.copyValue).toBe("203.0.113.7");

    const callsAfterFirst = calls;
    const second = await runAsyncUtility(query);
    expect(second?.copyValue).toBe("203.0.113.7");
    expect(calls).toBe(callsAfterFirst);
  });

  test("runAsyncUtility fetches currency and reuses cached pair rate", async () => {
    let calls = 0;
    setMockFetch(async () => {
      calls++;
      return new Response(
        JSON.stringify({ rates: { INR: 84 }, date: "2026-12-29" }),
        { status: 200 },
      );
    });

    const q1 = matchAsyncUtility("100 usd to inr")!;
    const r1 = await runAsyncUtility(q1);
    expect(r1?.kind).toBe("currency");
    if (r1?.kind === "currency") {
      expect(r1.converted).toBe(8400);
      expect(r1.rate).toBe(84);
    }

    const q2 = matchAsyncUtility("50 usd to inr")!;
    const r2 = await runAsyncUtility(q2);
    expect(r2?.kind).toBe("currency");
    if (r2?.kind === "currency") {
      expect(r2.converted).toBe(4200);
    }
    expect(calls).toBe(1);
  });

  test("runAsyncUtility fetches weather and falls back nicely without city", async () => {
    setMockFetch(async (input) => {
      const url = String(input);
      if (url.includes("geocoding-api.open-meteo.com")) {
        return new Response(
          JSON.stringify({
            results: [
              {
                name: "Tokyo",
                country: "Japan",
                latitude: 35.6762,
                longitude: 139.6503,
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.includes("api.open-meteo.com")) {
        return new Response(
          JSON.stringify({
            current: {
              temperature_2m: 14.4,
              apparent_temperature: 13.1,
              relative_humidity_2m: 58,
              wind_speed_10m: 12,
              weather_code: 2,
            },
          }),
          { status: 200 },
        );
      }
      return new Response("fail", { status: 500 });
    });

    const cityResult = await runAsyncUtility(
      matchAsyncUtility("weather tokyo")!,
    );
    expect(cityResult?.kind).toBe("weather");
    if (cityResult?.kind === "weather") {
      expect(cityResult.location).toBe("Tokyo, Japan");
      expect(cityResult.condition).toBe("Partly cloudy");
      expect(cityResult.title).toContain("14°C");
    }

    const autoFallback = await runAsyncUtility(matchAsyncUtility("weather")!);
    expect(autoFallback?.kind).toBe("weather");
    expect(autoFallback?.title).toBe("Specify a city for weather");
  });

  test("runAsyncUtility fetches dictionary definitions", async () => {
    setMockFetch(
      async () =>
        new Response(
          JSON.stringify([
            {
              word: "ephemeral",
              phonetic: "/ɪˈfɛm.ər.əl/",
              meanings: [
                {
                  partOfSpeech: "adjective",
                  definitions: [
                    {
                      definition: "Lasting for a very short time.",
                      example: "fashions are ephemeral",
                    },
                  ],
                },
              ],
            },
          ]),
          { status: 200 },
        ),
    );

    const res = await runAsyncUtility(matchAsyncUtility("define ephemeral")!);
    expect(res?.kind).toBe("dictionary");
    if (res?.kind === "dictionary") {
      expect(res.word).toBe("ephemeral");
      expect(res.phonetic).toBe("/ɪˈfɛm.ər.əl/");
      expect(res.partOfSpeech).toBe("adjective");
      expect(res.definition).toBe("Lasting for a very short time.");
    }
  });

  test("runAsyncUtility returns null cleanly when aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const res = await runAsyncUtility(
      matchAsyncUtility("ip")!,
      controller.signal,
    );
    expect(res).toBeNull();
  });
});
