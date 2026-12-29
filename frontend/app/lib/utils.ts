import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function extractDomain(rawUrl: string): string {
  try {
    const normalized = rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`;
    const cleaned = normalized
      .replace(/%s/g, "query")
      .replace(/\{[^}]+\}/g, "query");
    return new URL(cleaned).hostname.replace(/^www\./, "");
  } catch {
    return rawUrl.replace(/^https?:\/\//, "").split("/")[0] || rawUrl;
  }
}

export function ensureAbsoluteUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function isLikelyUrl(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed);
}

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function normalizeShortcutKey(event: KeyboardEvent): string {
  const parts: string[] = [];
  if (event.ctrlKey) parts.push("Ctrl");
  if (event.metaKey) parts.push("Meta");
  if (event.altKey) parts.push("Alt");
  if (event.shiftKey) parts.push("Shift");

  const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;
  if (!["Control", "Meta", "Alt", "Shift"].includes(event.key)) {
    parts.push(key);
  }
  return parts.join("+");
}

export function matchesShortcut(
  event: KeyboardEvent,
  binding: string,
): boolean {
  if (!binding) return false;
  const parts = binding.split("+").map((p) => p.trim().toLowerCase());
  const needsCtrl = parts.includes("ctrl");
  const needsMeta = parts.includes("meta") || parts.includes("cmd");
  const needsAlt = parts.includes("alt");
  const needsShift = parts.includes("shift");
  const keyPart = parts.find(
    (p) => !["ctrl", "meta", "cmd", "alt", "shift"].includes(p),
  );
  if (!keyPart) return false;

  if (keyPart === "/") {
    return (
      event.key === "/" &&
      !needsCtrl === !event.ctrlKey &&
      !needsMeta === !event.metaKey &&
      !needsAlt === !event.altKey
    );
  }

  const eventKey = event.key.toLowerCase();
  const keyMatches =
    eventKey === keyPart ||
    (keyPart === "space" && event.code === "Space") ||
    (keyPart === "esc" && eventKey === "escape");

  if (!keyMatches) return false;
  if (needsCtrl !== event.ctrlKey) return false;
  if (needsMeta !== event.metaKey) return false;
  if (needsAlt !== event.altKey) return false;
  if (needsShift !== event.shiftKey) return false;
  return true;
}

export function displayShortcut(binding: string): string {
  const isMac =
    typeof navigator !== "undefined" &&
    /mac/i.test(navigator.platform || navigator.userAgent);
  return binding
    .replace(/Meta\+/gi, isMac ? "⌘" : "Super+")
    .replace(/Ctrl\+/gi, isMac ? "⌃" : "Ctrl+")
    .replace(/Alt\+/gi, isMac ? "⌥" : "Alt+")
    .replace(/Shift\+/gi, isMac ? "⇧" : "Shift+")
    .replace(/Escape/gi, "Esc");
}

export function monogramColor(label: string): string {
  const palette = [
    "#d97706",
    "#0f766e",
    "#2563eb",
    "#c2410c",
    "#0d9488",
    "#ca8a04",
    "#4f46e5",
    "#be123c",
    "#0284c7",
    "#15803d",
  ];
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = (hash * 31 + label.charCodeAt(i)) | 0;
  }
  return palette[Math.abs(hash) % palette.length];
}
