import {
  mixHex,
  normalizeHex,
  relativeLuminance,
  THEME_DEFAULT_ACCENTS,
} from "./accent";
import type { ThemeId } from "./types";

export interface BrandPalette {
  base: string;
  light: string;
  dark: string;
  ink: string;
  lensStroke: string;
}

export function resolveEffectiveAccent(
  theme: ThemeId,
  customAccent?: string | null,
): string {
  const normalized = customAccent ? normalizeHex(customAccent) : null;
  return (
    normalized ?? THEME_DEFAULT_ACCENTS[theme] ?? THEME_DEFAULT_ACCENTS.dark
  );
}

export function deriveBrandPalette(accentHex: string): BrandPalette {
  const base = normalizeHex(accentHex) ?? THEME_DEFAULT_ACCENTS.dark;
  const light = mixHex(base, "#ffffff", 0.32);
  const dark = mixHex(base, "#050b12", 0.28);
  const isBright = relativeLuminance(base) > 0.36;
  return {
    base,
    light,
    dark,
    ink: isBright ? "#07131e" : "#f8fafc",
    lensStroke: isBright ? light : base,
  };
}

/**
 * Generates the MultiSearch "Stacked Lens" brand mark SVG for any accent hex.
 * Single source of truth for static assets, React UI, and dynamic tab favicons.
 */
export function buildBrandSvg(accentHex: string, idPrefix = "ms"): string {
  const p = deriveBrandPalette(accentHex);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <linearGradient id="${idPrefix}-bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${p.light}"/>
      <stop offset="48%" stop-color="${p.base}"/>
      <stop offset="100%" stop-color="${p.dark}"/>
    </linearGradient>
    <linearGradient id="${idPrefix}-rim" x1="32" y1="2" x2="32" y2="62" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.46"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.06"/>
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#${idPrefix}-bg)"/>
  <rect x="3" y="3" width="58" height="58" rx="15" stroke="url(#${idPrefix}-rim)" stroke-width="1.5"/>
  <rect x="27" y="12" width="24" height="24" rx="7" fill="${p.ink}" fill-opacity="0.22"/>
  <rect x="20" y="18" width="25" height="25" rx="7.5" fill="${p.ink}" fill-opacity="0.38"/>
  <rect x="12" y="24" width="28" height="28" rx="8.5" fill="${p.ink}"/>
  <circle cx="24.5" cy="36.5" r="6" stroke="${p.lensStroke}" stroke-width="3.4"/>
  <path d="M29 41L33.5 45.5" stroke="${p.lensStroke}" stroke-width="3.4" stroke-linecap="round"/>
</svg>`;
}

export function buildFaviconDataUrl(accentHex: string): string {
  const svg = buildBrandSvg(accentHex, "fav");
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

let lastFaviconAccent: string | null = null;
let faviconRevision = 0;

function setHeadFavicon(type: string, href: string, sizes?: string): void {
  const existing = document.querySelectorAll(
    'link[rel="icon"], link[rel="shortcut icon"]',
  );
  for (const el of existing) el.remove();

  const link = document.createElement("link");
  link.id = "ms-favicon-dynamic";
  link.rel = "icon";
  link.type = type;
  if (sizes) link.sizes = sizes;
  link.href = href;
  document.head.appendChild(link);
}

/**
 * Replaces all icon <link> tags with a freshly rasterized 64x64 PNG (plus SVG
 * immediate paint fallback) so Chromium/Brave/Edge/Firefox/Safari always repaint
 * the browser tab favicon when the accent color or theme changes.
 */
export function updateDynamicFavicon(accentHex: string): void {
  if (typeof document === "undefined") return;
  const normalized = normalizeHex(accentHex) ?? THEME_DEFAULT_ACCENTS.dark;
  if (lastFaviconAccent === normalized) return;
  lastFaviconAccent = normalized;

  const rev = ++faviconRevision;
  const svgUrl = buildFaviconDataUrl(normalized);

  // Immediately drop any static /favicon.ico and apply the SVG data URL
  setHeadFavicon("image/svg+xml", svgUrl);

  // Also rasterize to a fresh PNG data URL (Chromium/Brave reliably repaints PNG favicons)
  const img = new Image();
  img.onload = () => {
    if (rev !== faviconRevision) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, 64, 64);
      ctx.drawImage(img, 0, 0, 64, 64);
      const pngUrl = canvas.toDataURL("image/png");
      setHeadFavicon("image/png", pngUrl, "64x64");
    } catch {
      // Keep SVG favicon if canvas export fails
    }
  };
  img.src = svgUrl;
}
