import type { ThemeId, ThemeWallpaper } from "./types";

export interface WallpaperPreset {
  id: string;
  label: string;
  kind: "gradient" | "image";
  /** CSS background value for gradient presets, or high-res image URL */
  value: string;
  preview: string;
}

export const WALLPAPER_PRESETS: Record<ThemeId, WallpaperPreset[]> = {
  dark: [
    {
      id: "dark-obsidian-ember",
      label: "Obsidian Ember",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 80% 55% at 50% -10%, rgba(245, 165, 36, 0.2), transparent 60%), radial-gradient(ellipse 65% 50% at 88% 85%, rgba(18, 72, 82, 0.32), transparent 60%), radial-gradient(ellipse 60% 45% at 10% 78%, rgba(44, 34, 24, 0.45), transparent 65%), linear-gradient(180deg, #0b0d11 0%, #090a0d 100%)",
      preview:
        "radial-gradient(circle at 50% 0%, rgba(245,165,36,0.35), transparent 60%), linear-gradient(160deg, #10141c, #08090c)",
    },
    {
      id: "dark-night-alpine",
      label: "Night Alpine",
      kind: "image",
      value:
        "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2000&q=82",
      preview:
        "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=400&q=60",
    },
    {
      id: "dark-dusk-dune",
      label: "Dusk Dune",
      kind: "image",
      value:
        "https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=2000&q=82",
      preview:
        "https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=400&q=60",
    },
    {
      id: "dark-rain-forest",
      label: "Misty Pines",
      kind: "image",
      value:
        "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=2000&q=82",
      preview:
        "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=400&q=60",
    },
    {
      id: "dark-slate-quiet",
      label: "Quiet Slate",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 75% 55% at 25% 15%, rgba(51, 65, 85, 0.35), transparent 60%), radial-gradient(ellipse 65% 50% at 85% 85%, rgba(30, 41, 59, 0.45), transparent 65%), #090b0f",
      preview: "linear-gradient(135deg, #1e293b, #090b0f)",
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
      id: "light-morning-peak",
      label: "Morning Peak",
      kind: "image",
      value:
        "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2000&q=82",
      preview:
        "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=400&q=60",
    },
    {
      id: "light-soft-coast",
      label: "Quiet Coast",
      kind: "image",
      value:
        "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=82",
      preview:
        "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=60",
    },
    {
      id: "light-paper-arch",
      label: "Sunlit Arch",
      kind: "image",
      value:
        "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=2000&q=82",
      preview:
        "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=60",
    },
  ],
  terminal: [
    {
      id: "term-phosphor-grid",
      label: "Phosphor Grid",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 65% 45% at 50% 42%, rgba(74, 222, 128, 0.12), transparent 65%), linear-gradient(180deg, #040705 0%, #070d09 50%, #030504 100%)",
      preview:
        "radial-gradient(circle at 50% 50%, rgba(74,222,128,0.28), #040705 70%)",
    },
    {
      id: "term-amber-crt",
      label: "Void Console",
      kind: "gradient",
      value:
        "radial-gradient(ellipse 70% 50% at 20% 20%, rgba(34, 197, 94, 0.08), transparent 60%), radial-gradient(ellipse 60% 40% at 80% 80%, rgba(16, 185, 129, 0.07), transparent 60%), #030604",
      preview: "linear-gradient(145deg, #07120a, #020403)",
    },
    {
      id: "term-night-city",
      label: "Nocturne Data",
      kind: "image",
      value:
        "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=2000&q=80",
      preview:
        "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=60",
    },
  ],
};

export const DEFAULT_WALLPAPERS: Record<ThemeId, ThemeWallpaper> = {
  dark: {
    source: "preset",
    value: "dark-obsidian-ember",
    dim: 28,
    blur: 0,
  },
  light: {
    source: "preset",
    value: "light-warm-linen",
    dim: 12,
    blur: 0,
  },
  terminal: {
    source: "preset",
    value: "term-phosphor-grid",
    dim: 42,
    blur: 0,
  },
};

export function findWallpaperPreset(
  theme: ThemeId,
  presetId: string,
): WallpaperPreset | undefined {
  return WALLPAPER_PRESETS[theme].find((p) => p.id === presetId);
}
