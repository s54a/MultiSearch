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

export function applyAccentColor(accentColor?: string | null): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const normalized = accentColor ? normalizeHex(accentColor) : null;
  if (!normalized) {
    for (const v of ACCENT_VARS) root.style.removeProperty(v);
    return;
  }

  const rgb = hexToRgb(normalized);
  if (!rgb) return;
  const fg = readableForeground(normalized);
  const soft = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`;
  const active = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.14)`;
  const ring = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.52)`;
  const glow = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.28)`;
  const outline = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.62)`;

  root.style.setProperty("--accent", normalized);
  root.style.setProperty("--accent-fg", fg);
  root.style.setProperty("--accent-soft", soft);
  root.style.setProperty("--surface-active", active);
  root.style.setProperty("--ring", ring);
  root.style.setProperty(
    "--command-shadow-focused",
    `0 32px 84px -18px rgba(0, 0, 0, 0.72), 0 12px 32px -10px rgba(0, 0, 0, 0.45), 0 0 0 1.5px ${outline}, 0 0 36px -6px ${glow}, inset 0 1px 0 rgba(255, 255, 255, 0.16)`,
  );
}
