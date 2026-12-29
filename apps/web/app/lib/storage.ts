import { DEFAULT_ENGINES } from "./default-engines";
import { DEFAULT_BORDER_RADIUS } from "./radius";
import type {
  AppSettings,
  BookmarkItem,
  ExportBundle,
  HistoryEntry,
  NoteItem,
  SavedPreset,
  SearchEngine,
  ShortcutMap,
} from "./types";
import { DEFAULT_WALLPAPERS } from "./wallpapers";

export const STORAGE_KEYS = {
  settings: "multisearch:v2:settings",
  engines: "multisearch:v2:engines",
  presets: "multisearch:v2:presets",
  notes: "multisearch:v2:notes",
  bookmarks: "multisearch:v2:bookmarks",
  history: "multisearch:v2:history",
} as const;

export const DEFAULT_SHORTCUTS: ShortcutMap = {
  focusSearch: "/",
  focusSearchAlt: "Ctrl+K",
  toggleMultiPicker: "Alt+E",
  openAllEngines: "Alt+A",
  openWorkspace: "Alt+N",
  openSettings: "Alt+,",
  cycleTheme: "Alt+T",
};

export const CURRENT_SEED_VERSION = 4;

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "dark",
  accentColor: undefined,
  borderRadius: DEFAULT_BORDER_RADIUS,
  seedVersion: CURRENT_SEED_VERSION,
  defaultEngineId: "google",
  openInNewTabByDefault: false,
  multiEngineTrigger: "!",
  advancedShortTokenMode: false,
  showClock: true,
  showQuote: true,
  showSeconds: false,
  zenMode: false,
  zenShowClock: true,
  zenShowDate: true,
  zenShowGreeting: true,
  zenShowQuote: true,
  quoteSource: "mixed",
  zenCustomQuote: "",
  showWeatherWidget: false,
  weatherLocation: "Bengaluru",
  weatherClickTarget: "google",
  weatherCustomUrl: "",
  unsplashAccessKey: "",
  unsplashCategory: "minimal",
  unsplashAutoRefresh: false,
  customWallpapers: [],
  showPinnedDock: true,
  cacheFaviconsLocally: true,
  maxDropdownResults: 6,
  wallpapers: DEFAULT_WALLPAPERS,
  shortcuts: DEFAULT_SHORTCUTS,
  dismissedPopupHint: false,
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded or storage disabled
  }
}

export function loadSettings(): AppSettings {
  const stored = readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
  const hasStored = Object.keys(stored).length > 0;
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    // Preserve missing seedVersion as 0 for pre-migration browsers so additive seeds run once.
    seedVersion: stored.seedVersion ?? (hasStored ? 0 : CURRENT_SEED_VERSION),
    wallpapers: {
      dark: { ...DEFAULT_WALLPAPERS.dark, ...stored.wallpapers?.dark },
      light: { ...DEFAULT_WALLPAPERS.light, ...stored.wallpapers?.light },
      terminal: {
        ...DEFAULT_WALLPAPERS.terminal,
        ...stored.wallpapers?.terminal,
      },
    },
    shortcuts: {
      ...DEFAULT_SHORTCUTS,
      ...stored.shortcuts,
    },
  };
}

export function loadEngines(): SearchEngine[] {
  const stored = readJson<SearchEngine[] | null>(STORAGE_KEYS.engines, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    return DEFAULT_ENGINES;
  }
  return stored;
}

export function loadPresets(): SavedPreset[] {
  return readJson<SavedPreset[]>(STORAGE_KEYS.presets, []);
}

export function loadNotes(): NoteItem[] {
  return readJson<NoteItem[]>(STORAGE_KEYS.notes, []);
}

export function loadBookmarks(): BookmarkItem[] {
  return readJson<BookmarkItem[]>(STORAGE_KEYS.bookmarks, []);
}

export function loadHistory(): HistoryEntry[] {
  return readJson<HistoryEntry[]>(STORAGE_KEYS.history, []);
}

export function createExportBundle(data: {
  settings: AppSettings;
  engines: SearchEngine[];
  presets: SavedPreset[];
  notes: NoteItem[];
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
}): ExportBundle {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    ...data,
  };
}

export function parseImportBundle(raw: string): ExportBundle | null {
  try {
    const parsed = JSON.parse(raw) as Partial<ExportBundle>;
    if (!parsed || typeof parsed !== "object") return null;
    if (!Array.isArray(parsed.engines)) return null;
    return {
      version: 2,
      exportedAt: parsed.exportedAt ?? new Date().toISOString(),
      settings: {
        ...DEFAULT_SETTINGS,
        ...parsed.settings,
        wallpapers: {
          dark: {
            ...DEFAULT_WALLPAPERS.dark,
            ...parsed.settings?.wallpapers?.dark,
          },
          light: {
            ...DEFAULT_WALLPAPERS.light,
            ...parsed.settings?.wallpapers?.light,
          },
          terminal: {
            ...DEFAULT_WALLPAPERS.terminal,
            ...parsed.settings?.wallpapers?.terminal,
          },
        },
        shortcuts: {
          ...DEFAULT_SHORTCUTS,
          ...parsed.settings?.shortcuts,
        },
      },
      engines: parsed.engines,
      presets: Array.isArray(parsed.presets) ? parsed.presets : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return null;
  }
}

export function buildShareUrl(engineIds: string[], query: string): string {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  if (engineIds.length > 0) {
    url.searchParams.set("e", engineIds.join(","));
  }
  if (query.trim()) {
    url.searchParams.set("q", query.trim());
  }
  return url.toString();
}

export function parseShareUrl(): { engineIds: string[]; query: string } | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const e = params.get("e");
  const q = params.get("q");
  if (!e && !q) return null;
  return {
    engineIds: e
      ? e
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [],
    query: q ?? "",
  };
}
