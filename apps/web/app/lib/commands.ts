import { ACCENT_SWATCHES } from "./accent";
import type { QuoteSource } from "./quotes";
import { clampBorderRadius, RADIUS_PRESETS } from "./radius";
import type { AppSettings, ThemeId } from "./types";
import { WALLPAPER_PRESETS } from "./wallpapers";

export type SettingsTab = "general" | "appearance" | "shortcuts" | "data";
export type WorkspaceTab = "notes" | "bookmarks" | "history" | "presets";

export type CommandIcon =
  | "settings"
  | "palette"
  | "moon"
  | "sun"
  | "terminal"
  | "image"
  | "keyboard"
  | "download"
  | "upload"
  | "grid"
  | "plus"
  | "notes"
  | "bookmark"
  | "history"
  | "preset"
  | "clock"
  | "dock"
  | "external"
  | "trash"
  | "sparkles"
  | "monitor";

export type CommandAction =
  | { type: "open-settings"; tab: SettingsTab }
  | { type: "set-theme"; theme: ThemeId }
  | { type: "cycle-theme" }
  | { type: "set-accent"; hex: string; label: string }
  | { type: "set-radius"; px: number; label: string }
  | { type: "set-quote-source"; source: QuoteSource }
  | { type: "next-quote" }
  | { type: "open-guide" }
  | { type: "set-wallpaper"; theme: ThemeId; presetId: string; label: string }
  | {
      type: "set-custom-wallpaper";
      theme: ThemeId;
      customId: string;
      label: string;
    }
  | { type: "load-unsplash"; theme: ThemeId; category?: string }
  | { type: "open-all-engines" }
  | { type: "new-engine" }
  | { type: "open-workspace"; tab: WorkspaceTab }
  | {
      type: "toggle-setting";
      key:
        | "showClock"
        | "showQuote"
        | "showSeconds"
        | "zenMode"
        | "zenShowClock"
        | "zenShowDate"
        | "zenShowGreeting"
        | "zenShowQuote"
        | "showWeatherWidget"
        | "showPinnedDock"
        | "openInNewTabByDefault"
        | "advancedShortTokenMode"
        | "cacheFaviconsLocally";
      label: string;
    }
  | { type: "export-json" }
  | { type: "clear-history" }
  | { type: "clear-favicons" };

export interface BuiltinCommand {
  id: string;
  label: string;
  description: string;
  keywords: string[];
  badge: string;
  icon: CommandIcon;
  swatchColor?: string;
  activeLabel?: string;
  keepOpen?: boolean;
  action: CommandAction;
}

export interface MatchedCommand {
  command: BuiltinCommand;
  score: number;
}

export function buildBuiltinCommands(settings: AppSettings): BuiltinCommand[] {
  const activeTheme = settings.theme;
  const activeWp = settings.wallpapers[activeTheme];

  const core: BuiltinCommand[] = [
    {
      id: "cmd-settings",
      label: "Open Settings",
      description: "General preferences, themes, shortcuts, and backup",
      keywords: [
        "settings",
        "setting",
        "preferences",
        "prefs",
        "config",
        "options",
      ],
      badge: "Settings",
      icon: "settings",
      action: { type: "open-settings", tab: "general" },
    },
    {
      id: "cmd-appearance",
      label: "Appearance & Theme Settings",
      description: "Customize theme, accent color, and wallpaper",
      keywords: ["appearance", "settings appearance", "look", "style"],
      badge: "Settings",
      icon: "palette",
      action: { type: "open-settings", tab: "appearance" },
    },
    {
      id: "cmd-shortcuts",
      label: "Keyboard Shortcuts",
      description: "View or rebind hotkeys",
      keywords: ["shortcuts", "shortcut", "keybinds", "hotkeys", "keys"],
      badge: "Settings",
      icon: "keyboard",
      action: { type: "open-settings", tab: "shortcuts" },
    },
    {
      id: "cmd-data",
      label: "Data & Backup Settings",
      description: "Import, export, or reset local data",
      keywords: ["data", "backup", "import", "restore", "reset", "json"],
      badge: "Settings",
      icon: "upload",
      action: { type: "open-settings", tab: "data" },
    },
    {
      id: "cmd-export",
      label: "Export Backup JSON",
      description: "Download settings, engines, notes, bookmarks, and history",
      keywords: ["export", "download backup", "backup json", "save backup"],
      badge: "Action",
      icon: "download",
      action: { type: "export-json" },
    },
    {
      id: "cmd-theme-dark",
      label: "Theme: Dark",
      description: "Obsidian dark theme",
      keywords: ["theme", "dark", "dark mode", "theme dark", "obsidian"],
      badge: "Theme",
      icon: "moon",
      activeLabel: activeTheme === "dark" ? "Active" : undefined,
      keepOpen: true,
      action: { type: "set-theme", theme: "dark" },
    },
    {
      id: "cmd-theme-light",
      label: "Theme: Light",
      description: "Porcelain light theme",
      keywords: ["theme", "light", "light mode", "theme light", "porcelain"],
      badge: "Theme",
      icon: "sun",
      activeLabel: activeTheme === "light" ? "Active" : undefined,
      keepOpen: true,
      action: { type: "set-theme", theme: "light" },
    },
    {
      id: "cmd-theme-terminal",
      label: "Theme: Terminal",
      description: "Phosphor monospace CRT theme",
      keywords: [
        "theme",
        "terminal",
        "theme terminal",
        "console",
        "crt",
        "matrix",
        "phosphor",
      ],
      badge: "Theme",
      icon: "terminal",
      activeLabel: activeTheme === "terminal" ? "Active" : undefined,
      keepOpen: true,
      action: { type: "set-theme", theme: "terminal" },
    },
    {
      id: "cmd-theme-cycle",
      label: "Cycle Theme",
      description: "Switch to the next theme",
      keywords: ["theme cycle", "switch theme", "next theme", "change theme"],
      badge: "Theme",
      icon: "sparkles",
      keepOpen: true,
      action: { type: "cycle-theme" },
    },
    {
      id: "cmd-wallpaper-settings",
      label: "Wallpaper Settings",
      description: "Upload local image, paste URL, dim, or blur",
      keywords: [
        "wallpaper",
        "wallpapers",
        "background",
        "bg",
        "upload wallpaper",
      ],
      badge: "Settings",
      icon: "image",
      action: { type: "open-settings", tab: "appearance" },
    },
    {
      id: "cmd-accent-settings",
      label: "Accent Color Picker",
      description: "Pick a custom hex accent color",
      keywords: ["accent", "accent color", "color", "hex", "custom color"],
      badge: "Settings",
      icon: "palette",
      action: { type: "open-settings", tab: "appearance" },
    },
    {
      id: "cmd-all-engines",
      label: "Browse All Search Engines",
      description: "Filter, pin, edit, or multi-select engines",
      keywords: ["engines", "all engines", "search engines", "directory"],
      badge: "Open",
      icon: "grid",
      action: { type: "open-all-engines" },
    },
    {
      id: "cmd-new-engine",
      label: "Add Custom Search Engine",
      description: "Create a new %s or {query} shortcut",
      keywords: [
        "add engine",
        "new engine",
        "custom engine",
        "create engine",
        "shortcut add",
      ],
      badge: "Create",
      icon: "plus",
      action: { type: "new-engine" },
    },
    {
      id: "cmd-notes",
      label: "Open Notes",
      description: "View, pin, or write local notes",
      keywords: ["notes", "note", "scratchpad"],
      badge: "Open",
      icon: "notes",
      action: { type: "open-workspace", tab: "notes" },
    },
    {
      id: "cmd-bookmarks",
      label: "Open Bookmarks",
      description: "Browse or add saved bookmarks",
      keywords: ["bookmarks", "bookmark", "saved links"],
      badge: "Open",
      icon: "bookmark",
      action: { type: "open-workspace", tab: "bookmarks" },
    },
    {
      id: "cmd-history",
      label: "Open Search History",
      description: "View or re-run past searches",
      keywords: ["history", "search history", "past searches", "recent"],
      badge: "Open",
      icon: "history",
      action: { type: "open-workspace", tab: "history" },
    },
    {
      id: "cmd-presets",
      label: "Open Saved Presets",
      description: "Launch saved multi-engine search presets",
      keywords: ["presets", "preset", "saved presets"],
      badge: "Open",
      icon: "preset",
      action: { type: "open-workspace", tab: "presets" },
    },
    {
      id: "cmd-zen-mode",
      label: "Zen Mode",
      description:
        "Hide title & search bar until you type any key, / or Ctrl+K",
      keywords: ["zen", "zen mode", "focus mode", "minimal", "hide bar"],
      badge: "Toggle",
      icon: "sparkles",
      activeLabel: settings.zenMode ? "On" : "Off",
      keepOpen: true,
      action: { type: "toggle-setting", key: "zenMode", label: "Zen mode" },
    },
    {
      id: "cmd-zen-clock",
      label: "Zen: Toggle Clock",
      description: "Show or hide clock while in Zen mode",
      keywords: ["zen clock", "zen time"],
      badge: "Toggle",
      icon: "clock",
      activeLabel: settings.zenShowClock ? "On" : "Off",
      keepOpen: true,
      action: {
        type: "toggle-setting",
        key: "zenShowClock",
        label: "Zen clock",
      },
    },
    {
      id: "cmd-zen-date",
      label: "Zen: Toggle Date",
      description: "Show or hide date while in Zen mode",
      keywords: ["zen date"],
      badge: "Toggle",
      icon: "clock",
      activeLabel: settings.zenShowDate ? "On" : "Off",
      keepOpen: true,
      action: {
        type: "toggle-setting",
        key: "zenShowDate",
        label: "Zen date",
      },
    },
    {
      id: "cmd-guide",
      label: "Open Guide & Glossary",
      description: "Shortcuts, commands, prefixes, and inline utilities",
      keywords: [
        "guide",
        "glossary",
        "help",
        "commands",
        "cheatsheet",
        "how to",
        "docs",
      ],
      badge: "Open",
      icon: "notes",
      action: { type: "open-guide" },
    },
    {
      id: "cmd-toggle-quote-normal",
      label: "Toggle Quote (Normal Mode)",
      description: "Show or hide the quiet quote below the dock in normal mode",
      keywords: ["show quote", "hide quote", "toggle quote", "quotes show"],
      badge: "Toggle",
      icon: "notes",
      activeLabel: settings.showQuote ? "On" : "Off",
      keepOpen: true,
      action: {
        type: "toggle-setting",
        key: "showQuote",
        label: "Quote",
      },
    },
    {
      id: "cmd-quote-naval",
      label: "Quotes: Only Naval Ravikant",
      description: "Show only curated Naval Ravikant quotes in Zen Mode",
      keywords: ["naval", "only naval", "naval quotes", "quotes naval"],
      badge: "Quotes",
      icon: "sparkles",
      activeLabel: settings.quoteSource === "naval" ? "Active" : undefined,
      keepOpen: true,
      action: { type: "set-quote-source", source: "naval" },
    },
    {
      id: "cmd-quote-mixed",
      label: "Quotes: Mixed (API + Curated)",
      description: "Rotate curated + live API quotes cached for 7 days",
      keywords: ["quotes mixed", "mixed quotes", "quotes api"],
      badge: "Quotes",
      icon: "sparkles",
      activeLabel: settings.quoteSource === "mixed" ? "Active" : undefined,
      keepOpen: true,
      action: { type: "set-quote-source", source: "mixed" },
    },
    {
      id: "cmd-quote-custom",
      label: "Quotes: Custom List",
      description: "Cycle through your own custom quotes",
      keywords: ["quotes custom", "custom quotes", "my quotes"],
      badge: "Quotes",
      icon: "notes",
      activeLabel: settings.quoteSource === "custom" ? "Active" : undefined,
      keepOpen: true,
      action: { type: "set-quote-source", source: "custom" },
    },
    {
      id: "cmd-quote-next",
      label: "Next Quote",
      description: "Show another quote right now",
      keywords: ["next quote", "new quote", "random quote", "quote"],
      badge: "Action",
      icon: "sparkles",
      keepOpen: true,
      action: { type: "next-quote" },
    },
    {
      id: "cmd-weather-widget",
      label: "Toggle Weather Widget",
      description: "Show compact weather next to the clock",
      keywords: ["weather", "weather widget", "forecast", "temperature"],
      badge: "Toggle",
      icon: "sun",
      activeLabel: settings.showWeatherWidget ? "On" : "Off",
      keepOpen: true,
      action: {
        type: "toggle-setting",
        key: "showWeatherWidget",
        label: "Weather widget",
      },
    },
    {
      id: "cmd-zen-greeting",
      label: "Zen: Toggle Greeting",
      description: "Show or hide time-aware greeting in Zen Mode",
      keywords: ["zen greeting", "greeting"],
      badge: "Toggle",
      icon: "sparkles",
      activeLabel: settings.zenShowGreeting ? "On" : "Off",
      keepOpen: true,
      action: {
        type: "toggle-setting",
        key: "zenShowGreeting",
        label: "Zen greeting",
      },
    },
    {
      id: "cmd-zen-quote",
      label: "Zen: Toggle Quote",
      description: "Show or hide daily quote while in Zen mode",
      keywords: ["zen quote", "quote"],
      badge: "Toggle",
      icon: "notes",
      activeLabel: settings.zenShowQuote ? "On" : "Off",
      keepOpen: true,
      action: {
        type: "toggle-setting",
        key: "zenShowQuote",
        label: "Zen quote",
      },
    },
    {
      id: "cmd-toggle-seconds",
      label: "Toggle Clock Seconds",
      description: "Show live seconds in the clock",
      keywords: ["seconds", "clock seconds", "time seconds", "show seconds"],
      badge: "Toggle",
      icon: "clock",
      activeLabel: settings.showSeconds ? "On" : "Off",
      keepOpen: true,
      action: {
        type: "toggle-setting",
        key: "showSeconds",
        label: "Clock seconds",
      },
    },
    {
      id: "cmd-unsplash-refresh",
      label: "Load New Unsplash Photo",
      description: `Fetch a fresh "${settings.unsplashCategory || "minimal"}" wallpaper`,
      keywords: [
        "unsplash",
        "random wallpaper",
        "new wallpaper",
        "next wallpaper",
        "photo",
      ],
      badge: "Action",
      icon: "image",
      keepOpen: true,
      action: { type: "load-unsplash", theme: activeTheme },
    },
    {
      id: "cmd-toggle-clock",
      label: "Toggle Clock",
      description: "Show or hide the clock in the top-left corner",
      keywords: ["clock", "toggle clock", "time", "show clock", "hide clock"],
      badge: "Toggle",
      icon: "clock",
      activeLabel: settings.showClock ? "On" : "Off",
      keepOpen: true,
      action: {
        type: "toggle-setting",
        key: "showClock",
        label: "Clock",
      },
    },
    {
      id: "cmd-toggle-dock",
      label: "Toggle Pinned Quick Dock",
      description: "Show or hide favorite engine pills below the bar",
      keywords: ["dock", "pinned", "quick dock", "toggle dock", "favorites"],
      badge: "Toggle",
      icon: "dock",
      activeLabel: settings.showPinnedDock ? "On" : "Off",
      keepOpen: true,
      action: {
        type: "toggle-setting",
        key: "showPinnedDock",
        label: "Pinned dock",
      },
    },
    {
      id: "cmd-toggle-new-tab",
      label: "Toggle Open in New Tab",
      description: "Default single-engine searches to open in a new tab",
      keywords: ["new tab", "open in new tab", "toggle new tab", "tabs"],
      badge: "Toggle",
      icon: "external",
      activeLabel: settings.openInNewTabByDefault ? "On" : "Off",
      keepOpen: true,
      action: {
        type: "toggle-setting",
        key: "openInNewTabByDefault",
        label: "Open in new tab",
      },
    },
    {
      id: "cmd-clear-history",
      label: "Clear Search History",
      description: "Remove all saved search history locally",
      keywords: ["clear history", "delete history", "wipe history"],
      badge: "Action",
      icon: "trash",
      action: { type: "clear-history" },
    },
    {
      id: "cmd-clear-favicons",
      label: "Clear Favicon Cache",
      description: "Purge cached site icons from IndexedDB",
      keywords: ["clear favicon", "clear favicons", "favicon cache", "icons"],
      badge: "Action",
      icon: "monitor",
      action: { type: "clear-favicons" },
    },
  ];

  // Live wallpaper preset switches for the active theme
  const wallpaperCommands: BuiltinCommand[] = WALLPAPER_PRESETS[
    activeTheme
  ].map((preset) => ({
    id: `cmd-wp-${preset.id}`,
    label: `Wallpaper: ${preset.label}`,
    description: `Switch ${activeTheme} wallpaper to ${preset.label}`,
    keywords: [
      "wallpaper",
      "wallpapers",
      "background",
      preset.label.toLowerCase(),
      `wallpaper ${preset.label.toLowerCase()}`,
    ],
    badge: "Wallpaper",
    icon: "image",
    activeLabel:
      activeWp.source === "preset" && activeWp.value === preset.id
        ? "Active"
        : undefined,
    keepOpen: true,
    action: {
      type: "set-wallpaper",
      theme: activeTheme,
      presetId: preset.id,
      label: preset.label,
    },
  }));

  // User's saved custom color & gradient wallpapers
  const customWpCommands: BuiltinCommand[] = (
    settings.customWallpapers ?? []
  ).map((wp) => ({
    id: `cmd-cwp-${wp.id}`,
    label: `Wallpaper: ${wp.label}`,
    description: `Apply custom ${wp.kind} wallpaper`,
    keywords: [
      "wallpaper",
      "wallpapers",
      "custom",
      wp.label.toLowerCase(),
      `wallpaper ${wp.label.toLowerCase()}`,
    ],
    badge: "Wallpaper",
    icon: "image",
    swatchColor: wp.kind === "solid" ? wp.value : undefined,
    activeLabel:
      activeWp.source === "custom" && activeWp.value === wp.id
        ? "Active"
        : undefined,
    keepOpen: true,
    action: {
      type: "set-custom-wallpaper",
      theme: activeTheme,
      customId: wp.id,
      label: wp.label,
    },
  }));

  // Live accent color switches
  const accentCommands: BuiltinCommand[] = ACCENT_SWATCHES.map((swatch) => ({
    id: `cmd-accent-${swatch.label.toLowerCase()}`,
    label: `Accent: ${swatch.label}`,
    description: `Set accent color to ${swatch.hex}`,
    keywords: [
      "accent",
      "color",
      "accent color",
      swatch.label.toLowerCase(),
      `accent ${swatch.label.toLowerCase()}`,
      swatch.hex.toLowerCase(),
    ],
    badge: "Color",
    icon: "palette",
    swatchColor: swatch.hex,
    activeLabel:
      settings.accentColor?.toLowerCase() === swatch.hex.toLowerCase()
        ? "Active"
        : undefined,
    keepOpen: true,
    action: { type: "set-accent", hex: swatch.hex, label: swatch.label },
  }));

  // Live border radius presets
  const radiusCommands: BuiltinCommand[] = RADIUS_PRESETS.map((preset) => ({
    id: `cmd-radius-${preset.id}`,
    label: `Radius: ${preset.label}`,
    description: `Set app & logo corner radius to ${preset.px}px`,
    keywords: [
      "radius",
      "border radius",
      "corners",
      "rounded",
      preset.label.toLowerCase(),
      `radius ${preset.label.toLowerCase()}`,
    ],
    badge: "Layout",
    icon: "settings",
    activeLabel: settings.borderRadius === preset.px ? "Active" : undefined,
    keepOpen: true,
    action: { type: "set-radius", px: preset.px, label: preset.label },
  }));

  return [
    ...core,
    ...wallpaperCommands,
    ...customWpCommands,
    ...accentCommands,
    ...radiusCommands,
  ];
}

/**
 * Matches built-in commands conservatively (prefix / token-prefix) so normal
 * web queries like "new york" or "study" are never hijacked.
 */
export function matchCommands(
  commands: BuiltinCommand[],
  rawQuery: string,
  limit = 5,
): MatchedCommand[] {
  const query = rawQuery.trim().toLowerCase();
  if (query.length < 3) return [];

  const tokens = query.split(/\s+/).filter(Boolean);
  const results: MatchedCommand[] = [];

  // Dynamic custom border radius: "radius 4", "border 14", "border radius 6"
  const customRadMatch =
    /^(?:border\s+)?(?:radius|border|corner|round)\s+(\d{1,2})(?:px)?$/i.exec(
      query,
    );
  if (customRadMatch) {
    const px = clampBorderRadius(Number(customRadMatch[1]));
    results.push({
      command: {
        id: `cmd-radius-custom-${px}`,
        label: `Set Border Radius to ${px}px`,
        description: `Apply ${px}px corner radius to UI, logo mark, and tab favicon`,
        keywords: ["radius", "border radius"],
        badge: "Layout",
        icon: "settings",
        keepOpen: true,
        action: { type: "set-radius", px, label: `${px}px` },
      },
      score: 260,
    });
  }

  for (const cmd of commands) {
    const labelLower = cmd.label.toLowerCase();
    const labelWords = labelLower.split(/[\s:]+/).filter(Boolean);
    const allTerms = [...cmd.keywords, labelLower];

    let bestScore = -1;

    // 1. Exact keyword match (highest)
    if (cmd.keywords.includes(query) || labelLower === query) {
      bestScore = 240;
    } else if (
      cmd.keywords.some((kw) => kw.startsWith(query)) ||
      labelLower.startsWith(query)
    ) {
      // Strong prefix match on keyword or full label
      bestScore = 185 - Math.min(25, labelLower.length);
    } else if (
      tokens.length >= 2 &&
      tokens.every((tok) =>
        allTerms.some((term) =>
          term.split(/[\s:]+/).some((w) => w.startsWith(tok)),
        ),
      )
    ) {
      // Multi-word query like "theme dark" or "wallpaper dusk" or "accent rose"
      bestScore = 210;
    } else if (
      tokens.length === 1 &&
      query.length >= 4 &&
      labelWords.some((w) => w.startsWith(query))
    ) {
      bestScore = 150;
    }

    if (bestScore > 0) {
      // Keep primary Settings / Theme / Wallpaper options ranked ahead of sub-items
      if (cmd.badge === "Settings" || cmd.badge === "Open") bestScore += 8;
      if (cmd.badge === "Wallpaper" || cmd.badge === "Color") bestScore -= 6;
      results.push({ command: cmd, score: bestScore });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
