import type { ThemeId, ThemeWallpaper } from "./types";

export interface WallpaperPreset {
  id: string;
  label: string;
  kind: "solid" | "gradient" | "image";
  /** CSS background value for solid/gradient presets, or high-res image URL */
  value: string;
  preview: string;
}

/**
 * Default theme wallpapers are purely fast, zero-network solid colors & gradients.
 * Photos load on demand via Unsplash API categories, pasted URL, or local upload.
 */
export const WALLPAPER_PRESETS: Record<ThemeId, WallpaperPreset[]> = {
  dark: [
    {
      id: "dark-obsidian-ember",
      label: "Obsidian Sky",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 80% 55% at 50% -10%, rgba(56, 189, 248, 0.18), transparent 60%), radial-gradient(ellipse 65% 50% at 88% 85%, rgba(18, 72, 92, 0.3), transparent 60%), radial-gradient(ellipse 60% 45% at 10% 78%, rgba(20, 32, 46, 0.42), transparent 65%), linear-gradient(180deg, #0b0d11 0%, #090a0d 100%)",
      preview:
        "radial-gradient(circle at 50% 0%, rgba(56,189,248,0.36), transparent 60%), linear-gradient(160deg, #0f1724, #08090c)",
    },
    {
      id: "dark-slate-quiet",
      label: "Quiet Slate",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 75% 55% at 25% 15%, rgba(51, 65, 85, 0.42), transparent 60%), radial-gradient(ellipse 65% 50% at 85% 85%, rgba(30, 41, 59, 0.5), transparent 65%), #090b0f",
      preview: "linear-gradient(135deg, #273449, #090b0f)",
    },
    {
      id: "dark-deep-pine",
      label: "Deep Pine",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 70% 55% at 20% 20%, rgba(16, 185, 129, 0.18), transparent 62%), radial-gradient(ellipse 60% 50% at 85% 80%, rgba(6, 78, 59, 0.35), transparent 65%), linear-gradient(180deg, #070d0c 0%, #050808 100%)",
      preview: "linear-gradient(135deg, #065f46, #060a09)",
    },
    {
      id: "dark-indigo-dusk",
      label: "Indigo Dusk",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 75% 55% at 80% 10%, rgba(99, 102, 241, 0.24), transparent 60%), radial-gradient(ellipse 60% 50% at 15% 85%, rgba(56, 189, 248, 0.12), transparent 60%), linear-gradient(180deg, #0b0d17 0%, #07080f 100%)",
      preview: "linear-gradient(135deg, #312e81, #07080f)",
    },
    {
      id: "dark-warm-graphite",
      label: "Warm Graphite",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 70% 55% at 50% 0%, rgba(251, 146, 60, 0.14), transparent 60%), linear-gradient(180deg, #141210 0%, #0a0908 100%)",
      preview: "linear-gradient(135deg, #3b2d22, #0a0908)",
    },
    {
      id: "dark-pure-void",
      label: "Pure Void",
      kind: "solid",
      value: "#08090c",
      preview: "#08090c",
    },
  ],
  light: [
    {
      id: "light-warm-linen",
      label: "Warm Linen",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 75% 55% at 15% 10%, rgba(15, 118, 110, 0.12), transparent 60%), radial-gradient(ellipse 70% 55% at 85% 85%, rgba(217, 119, 6, 0.11), transparent 60%), linear-gradient(180deg, #f6f2ea 0%, #ebe5d8 100%)",
      preview: "linear-gradient(135deg, #f6f2ea, #dceae7)",
    },
    {
      id: "light-cloud-mist",
      label: "Cloud Mist",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 75% 55% at 80% 15%, rgba(56, 189, 248, 0.18), transparent 60%), radial-gradient(ellipse 70% 50% at 15% 85%, rgba(148, 163, 184, 0.22), transparent 60%), linear-gradient(180deg, #f8fafc 0%, #e9eff5 100%)",
      preview: "linear-gradient(135deg, #e0f2fe, #e2e8f0)",
    },
    {
      id: "light-soft-sage",
      label: "Soft Sage",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 75% 55% at 20% 10%, rgba(16, 185, 129, 0.14), transparent 62%), linear-gradient(180deg, #f3f7f4 0%, #e2ebe5 100%)",
      preview: "linear-gradient(135deg, #dcfce7, #e2ebe5)",
    },
    {
      id: "light-blush-paper",
      label: "Blush Paper",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 75% 55% at 80% 10%, rgba(251, 113, 133, 0.14), transparent 60%), radial-gradient(ellipse 65% 55% at 15% 90%, rgba(251, 191, 36, 0.1), transparent 60%), linear-gradient(180deg, #fdf6f6 0%, #f1e6e6 100%)",
      preview: "linear-gradient(135deg, #ffe4e6, #f5ebe0)",
    },
    {
      id: "light-crisp-white",
      label: "Crisp Studio",
      kind: "solid",
      value: "#f8fafc",
      preview: "#f8fafc",
    },
    {
      id: "light-sand-solid",
      label: "Warm Sand",
      kind: "solid",
      value: "#ede6da",
      preview: "#ede6da",
    },
  ],
  terminal: [
    {
      id: "term-phosphor-grid",
      label: "Phosphor Grid",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 65% 45% at 50% 42%, rgba(74, 222, 128, 0.14), transparent 65%), linear-gradient(180deg, #040705 0%, #070d09 50%, #030504 100%)",
      preview:
        "radial-gradient(circle at 50% 50%, rgba(74,222,128,0.34), #040705 70%)",
    },
    {
      id: "term-amber-crt",
      label: "Void Console",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 70% 50% at 20% 20%, rgba(34, 197, 94, 0.1), transparent 60%), radial-gradient(ellipse 60% 40% at 80% 80%, rgba(16, 185, 129, 0.08), transparent 60%), #030604",
      preview: "linear-gradient(145deg, #092014, #020403)",
    },
    {
      id: "term-cyan-tty",
      label: "Cyan TTY",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 70% 50% at 50% 15%, rgba(56, 189, 248, 0.14), transparent 65%), linear-gradient(180deg, #04090c 0%, #020507 100%)",
      preview: "linear-gradient(145deg, #082f49, #020507)",
    },
    {
      id: "term-pure-black",
      label: "CRT Black",
      kind: "solid",
      value: "#030504",
      preview: "#030504",
    },
  ],
};

export const UNSPLASH_CATEGORIES = [
  "minimal",
  "nature",
  "cars",
  "architecture",
  "mountains",
  "space",
  "cyberpunk",
  "abstract",
] as const;

export const DEFAULT_WALLPAPERS: Record<ThemeId, ThemeWallpaper> = {
  dark: {
    source: "preset",
    value: "dark-obsidian-ember",
    dim: 24,
    blur: 0,
  },
  light: {
    source: "preset",
    value: "light-warm-linen",
    dim: 10,
    blur: 0,
  },
  terminal: {
    source: "preset",
    value: "term-phosphor-grid",
    dim: 36,
    blur: 0,
  },
};

export function findWallpaperPreset(
  theme: ThemeId,
  presetId: string,
): WallpaperPreset | undefined {
  return WALLPAPER_PRESETS[theme].find((p) => p.id === presetId);
}
