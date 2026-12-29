import { ACCENT_SWATCHES } from "../accent";
import { RADIUS_PRESETS } from "../radius";
import type { AppSettings } from "../types";
import { WALLPAPER_PRESETS } from "../wallpapers";
import type { BuiltinCommand } from "./types";

export function buildThemeCommands(settings: AppSettings): BuiltinCommand[] {
  const activeTheme = settings.theme;

  return [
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
  ];
}

export function buildUnsplashCommand(settings: AppSettings): BuiltinCommand {
  return {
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
    action: { type: "load-unsplash", theme: settings.theme },
  };
}

export function buildAppearancePresetCommands(
  settings: AppSettings,
): BuiltinCommand[] {
  const activeTheme = settings.theme;
  const activeWp = settings.wallpapers[activeTheme];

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
    ...wallpaperCommands,
    ...customWpCommands,
    ...accentCommands,
    ...radiusCommands,
  ];
}
