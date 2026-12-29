/**
 * Global corner radius presets and live CSS custom property application.
 * Scales outer shells, inner cards, chips, AND the Stacked Lens brand mark/favicon.
 */

export interface RadiusPreset {
  id: string;
  label: string;
  /** Base outer radius in px (0..20) */
  px: number;
}

export const DEFAULT_BORDER_RADIUS = 12;

export const RADIUS_PRESETS: RadiusPreset[] = [
  { id: "sharp", label: "Sharp", px: 0 },
  { id: "crisp", label: "Crisp", px: 6 },
  { id: "balanced", label: "Balanced", px: 12 },
  { id: "soft", label: "Soft", px: 18 },
];

export function clampBorderRadius(px?: number): number {
  if (typeof px !== "number" || !Number.isFinite(px)) {
    return DEFAULT_BORDER_RADIUS;
  }
  return Math.max(0, Math.min(20, Math.round(px)));
}

/** Converts outer radius px (0..20) into a normalized scale (0..1) for the SVG mark. */
export function radiusToScale(px?: number): number {
  return clampBorderRadius(px) / 18;
}

export function applyBorderRadius(px?: number): void {
  if (typeof document === "undefined") return;
  const outer = clampBorderRadius(px);
  const inner = Math.round(outer * 0.68);
  const chip = Math.round(outer * 0.45);
  const kbd = Math.min(6, Math.round(outer * 0.3));
  const root = document.documentElement;
  root.style.setProperty("--radius-outer", `${outer}px`);
  root.style.setProperty("--radius-inner", `${inner}px`);
  root.style.setProperty("--radius-chip", `${chip}px`);
  root.style.setProperty("--radius-kbd", `${kbd}px`);
}
