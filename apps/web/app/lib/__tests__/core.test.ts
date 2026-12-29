import { expect, test } from "bun:test";

import {
  buildBrandSvg,
  buildFaviconDataUrl,
  deriveBrandPalette,
  deriveBrandRadii,
  resolveEffectiveAccent,
} from "../brand";
import { evaluateCalc } from "../calc";
import { buildBuiltinCommands, matchCommands } from "../commands";
import { DEFAULT_ENGINES } from "../default-engines";
import { matchEngines } from "../fuzzy";
import { clampBorderRadius } from "../radius";
import { DEFAULT_SETTINGS } from "../storage";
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

  const translate = DEFAULT_ENGINES.find((e) => e.id === "translate")!;
  expect(translate.params?.[0]?.requiredStep).toBe(true);
  expect(buildEngineUrl(translate, "hello world", { tl: "ja" })).toBe(
    "https://translate.google.com/?sl=auto&tl=ja&text=hello%20world&op=translate",
  );
  const trParsed = parseQueryParams("good morning tl:hi", new Set(["tl"]));
  expect(
    buildEngineUrl(translate, trParsed.cleanQuery, trParsed.overrides),
  ).toBe(
    "https://translate.google.com/?sl=auto&tl=hi&text=good%20morning&op=translate",
  );
});

test("safe calculator evaluates percentages and functions without eval", () => {
  expect(evaluateCalc("25% of 400")?.value).toBe(100);
  expect(evaluateCalc("1200 + 18%")?.value).toBe(1416);
  expect(evaluateCalc("sqrt(144) + 3^2")?.value).toBe(21);
  expect(evaluateCalc("2026")).toBeNull();
  expect(evaluateCalc("wireless mouse")).toBeNull();
});

test("built-in commands match settings, themes, wallpapers, and toggles without hijacking normal queries", () => {
  const cmds = buildBuiltinCommands(DEFAULT_SETTINGS);
  expect(matchCommands(cmds, "settings")[0]?.command.id).toBe("cmd-settings");
  expect(matchCommands(cmds, "dark")[0]?.command.id).toBe("cmd-theme-dark");
  expect(matchCommands(cmds, "light")[0]?.command.id).toBe("cmd-theme-light");
  expect(matchCommands(cmds, "terminal")[0]?.command.id).toBe(
    "cmd-theme-terminal",
  );
  expect(matchCommands(cmds, "theme dark")[0]?.command.id).toBe(
    "cmd-theme-dark",
  );
  expect(matchCommands(cmds, "wallpaper")[0]?.command.id).toBe(
    "cmd-wallpaper-settings",
  );
  expect(matchCommands(cmds, "wallpaper pine")[0]?.command.id).toBe(
    "cmd-wp-dark-deep-pine",
  );
  expect(matchCommands(cmds, "zen")[0]?.command.id).toBe("cmd-zen-mode");
  expect(matchCommands(cmds, "zen clock")[0]?.command.id).toBe("cmd-zen-clock");
  expect(matchCommands(cmds, "seconds")[0]?.command.id).toBe(
    "cmd-toggle-seconds",
  );
  expect(matchCommands(cmds, "unsplash")[0]?.command.id).toBe(
    "cmd-unsplash-refresh",
  );
  expect(matchCommands(cmds, "shortcuts")[0]?.command.id).toBe("cmd-shortcuts");
  expect(matchCommands(cmds, "export")[0]?.command.id).toBe("cmd-export");
  expect(matchCommands(cmds, "clear history")[0]?.command.id).toBe(
    "cmd-clear-history",
  );
  expect(matchCommands(cmds, "notes")[0]?.command.id).toBe("cmd-notes");
  // Short / normal queries never get hijacked
  expect(matchCommands(cmds, "yt")).toHaveLength(0);
  expect(matchCommands(cmds, "v")).toHaveLength(0);
  expect(matchCommands(cmds, "new york")).toHaveLength(0);
  expect(matchCommands(cmds, "study")).toHaveLength(0);
});

test("brand SVG and favicon adapt dynamically to theme and accent color", () => {
  expect(resolveEffectiveAccent("dark")).toBe("#e6e2d8");
  expect(resolveEffectiveAccent("light")).toBe("#2c2b28");
  expect(resolveEffectiveAccent("terminal")).toBe("#4ade80");
  expect(resolveEffectiveAccent("dark", "#fb7185")).toBe("#fb7185");

  const bonePalette = deriveBrandPalette("#e6e2d8");
  expect(bonePalette.ink).toBe("#07131e");

  const charcoalPalette = deriveBrandPalette("#2c2b28");
  expect(charcoalPalette.ink).toBe("#f8fafc");

  const svg = buildBrandSvg("#fb7185", "test");
  expect(svg).toContain("#fb7185");
  expect(svg).toContain('id="test-bg"');
  expect(buildFaviconDataUrl("#34d399")).toStartWith(
    "data:image/svg+xml;charset=utf-8,",
  );

  // Border radius scales both outer app clamping and Stacked Lens SVG rx values
  expect(clampBorderRadius(-5)).toBe(0);
  expect(clampBorderRadius(42)).toBe(20);
  expect(deriveBrandRadii(0).outer).toBe(0);
  expect(deriveBrandRadii(0).front).toBe(0);
  expect(deriveBrandRadii(18).outer).toBe(16);
  expect(buildBrandSvg("#38bdf8", "sharp", 0)).toContain('rx="0"');
});
