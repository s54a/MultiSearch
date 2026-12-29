import { expect, test } from "bun:test";
import { evaluateCalc } from "../calc";
import { DEFAULT_ENGINES } from "../default-engines";
import { matchEngines } from "../fuzzy";
import { buildEngineUrl, parseQueryParams } from "../url-builder";

test("fuzzy search ranks yb and yt to YouTube, v to YouTube Channel", () => {
  expect(matchEngines(DEFAULT_ENGINES, "yt", 1)[0]?.item.id).toBe("youtube");
  expect(matchEngines(DEFAULT_ENGINES, "yb", 1)[0]?.item.id).toBe("youtube");
  expect(matchEngines(DEFAULT_ENGINES, "v", 1)[0]?.item.id).toBe("yt-channel");
  expect(matchEngines(DEFAULT_ENGINES, "cl", 1)[0]?.item.id).toBe("claude");
  expect(matchEngines(DEFAULT_ENGINES, "gpt", 1)[0]?.item.id).toBe("chatgpt");
  expect(matchEngines(DEFAULT_ENGINES, "npm", 1)[0]?.item.id).toBe("npmx");
  expect(matchEngines(DEFAULT_ENGINES, "z", 1)[0]?.item.id).toBe("z-ai");
});

test("buildEngineUrl substitutes %s, {query}, and multi-param overrides", () => {
  const channel = DEFAULT_ENGINES.find((e) => e.id === "yt-channel")!;
  expect(buildEngineUrl(channel, "beebomco")).toBe(
    "https://www.youtube.com/@beebomco/videos",
  );

  const amazon = DEFAULT_ENGINES.find((e) => e.id === "amazon")!;
  const parsed = parseQueryParams(
    "wireless mouse sort:price-asc-rank",
    new Set(["sort"]),
  );
  expect(parsed.cleanQuery).toBe("wireless mouse");
  expect(parsed.overrides.sort).toBe("price-asc-rank");
  expect(buildEngineUrl(amazon, parsed.cleanQuery, parsed.overrides)).toBe(
    "https://www.amazon.in/s?k=wireless%20mouse&s=price-asc-rank",
  );
});

test("safe calculator evaluates percentages and functions without eval", () => {
  expect(evaluateCalc("25% of 400")?.value).toBe(100);
  expect(evaluateCalc("1200 + 18%")?.value).toBe(1416);
  expect(evaluateCalc("sqrt(144) + 3^2")?.value).toBe(21);
  expect(evaluateCalc("2026")).toBeNull();
  expect(evaluateCalc("wireless mouse")).toBeNull();
});
