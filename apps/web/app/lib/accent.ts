/**
 * Custom accent color helpers: validation, accessible foreground contrast,
 * curated swatches, and live CSS variable application.
 */

import type { ThemeId } from "./types";

export interface AccentSwatch {
  label: string;
  hex: string;
}

export const THEME_DEFAULT_ACCENTS: Record<ThemeId, string> = {
  dark: "#38bdf8",
  light: "#0f766e",
  terminal: "#4ade80",
};

export const ACCENT_SWATCHES: AccentSwatch[] = [
  { label: "Sky", hex: "#38bdf8" },
  { label: "Cobalt", hex: "#60a5fa" },
  { label: "Mint", hex: "#34d399" },
  { label: "Teal", hex: "#2dd4bf" },
  { label: "Coral", hex: "#fb7185" },
  { label: "Peach", hex: "#fb923c" },
  { label: "Amber", hex: "#f5a524" },
  { label: "Silver", hex: "#e4e4e7" },
];

export function normalizeHex(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split("")
      .map((ch) => ch + ch)
      .join("");
    return `#${expanded.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  return null;
}

export function hexToRgb(
  hex: string,
): { r: number; g: number; b: number } | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  const num = Number.parseInt(normalized.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/** Computes WCAG relative luminance (0..1) for a hex color. */
export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return (
    0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b)
  );
}

/** Mixes two hex colors linearly (t = 0 returns hexA, t = 1 returns hexB). */
export function mixHex(hexA: string, hexB: string, t: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  if (!a || !b) return hexA;
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, "0");
  return `#${toHex(a.r + (b.r - a.r) * t)}${toHex(a.g + (b.g - a.g) * t)}${toHex(a.b + (b.b - a.b) * t)}`;
}

/** Computes WCAG relative luminance to pick dark or light foreground text. */
export function readableForeground(hex: string): string {
  return relativeLuminance(hex) > 0.42 ? "#081018" : "#f8fafc";
}

const ACCENT_VARS = [
  "--accent",
  "--accent-fg",
  "--accent-soft",
  "--surface-active",
  "--ring",
  "--command-shadow-focused",
] as const;

export function applyAccentColor(
  accentColor?: string | null,
  theme: ThemeId = "dark",
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const normalized = accentColor ? normalizeHex(accentColor) : null;
  if (!normalized) {
    for (const v of ACCENT_VARS) root.style.removeProperty(v);
    return;
  }

  // Clamp washed-out light accents on light theme (e.g. Silver #e4e4e7 on white)
  // and ultra-dark accents on dark/terminal themes so icons, text, and focus rings stay crisp.
  let uiHex = normalized;
  const lum = relativeLuminance(normalized);
  if (theme === "light" && lum > 0.52) {
    uiHex = mixHex(normalized, "#0f172a", 0.58);
  } else if (theme !== "light" && lum < 0.06) {
    uiHex = mixHex(normalized, "#f8fafc", 0.55);
  }

  const rgb = hexToRgb(uiHex);
  if (!rgb) return;
  const fg = readableForeground(uiHex);
  const softAlpha = theme === "light" ? 0.14 : 0.16;
  const activeAlpha = theme === "light" ? 0.18 : 0.14;
  const ringAlpha = theme === "light" ? 0.58 : 0.52;
  const outlineAlpha = theme === "light" ? 0.72 : 0.62;
  const glowAlpha = theme === "light" ? 0.22 : 0.28;

  const soft = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${softAlpha})`;
  const active = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${activeAlpha})`;
  const ring = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${ringAlpha})`;
  const glow = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${glowAlpha})`;
  const outline = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${outlineAlpha})`;

  root.style.setProperty("--accent", uiHex);
  root.style.setProperty("--accent-fg", fg);
  root.style.setProperty("--accent-soft", soft);
  root.style.setProperty("--surface-active", active);
  root.style.setProperty("--ring", ring);
  root.style.setProperty(
    "--command-shadow-focused",
    theme === "light"
      ? `0 28px 72px -20px rgba(20, 22, 28, 0.28), 0 12px 28px -10px ${glow}, 0 0 0 1.5px ${outline}, 0 0 28px -6px ${glow}, inset 0 1px 0 rgba(255, 255, 255, 0.96)`
      : `0 32px 84px -18px rgba(0, 0, 0, 0.76), 0 12px 32px -10px rgba(0, 0, 0, 0.48), 0 0 0 1.5px ${outline}, 0 0 36px -6px ${glow}, inset 0 1px 0 rgba(255, 255, 255, 0.16)`,
  );
}
