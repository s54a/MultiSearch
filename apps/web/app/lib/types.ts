export type ThemeId = "dark" | "light" | "terminal";

export type EngineCategory =
  | "Search"
  | "AI"
  | "Shopping"
  | "Dev"
  | "Video"
  | "Social"
  | "Knowledge"
  | "Finance"
  | "Design"
  | "News"
  | "Music"
  | "Productivity"
  | "Travel"
  | "Education"
  | "Health"
  | "Custom";

export interface EngineParam {
  /** Placeholder name used inside URL template as {key} */
  key: string;
  label: string;
  defaultValue: string;
  options?: { label: string; value: string }[];
}

export interface SearchEngine {
  id: string;
  name: string;
  /** Preferred shortcut token (fuzzy match still works on full name) */
  shortcut: string;
  /**
   * URL template supporting %s, {query}, and any custom {paramKey}.
   * For non-searchable direct links, omit %s/{query} and set directOnly: true.
   */
  url: string;
  category: EngineCategory;
  /** If true, opens URL directly without query substitution */
  directOnly?: boolean;
  /** Optional extra query params for e-commerce sorting, brand filters, etc. */
  params?: EngineParam[];
  /** Show in the compact pinned dock below the command bar */
  pinned?: boolean;
  /** User-created custom engine */
  isCustom?: boolean;
  /** Extra keywords to improve fuzzy matching */
  aliases?: string[];
  /** Optional favicon URL override */
  iconUrl?: string;
  /** Usage counter for adaptive ranking */
  usageCount?: number;
}

export interface SavedPreset {
  id: string;
  name: string;
  engineIds: string[];
  query: string;
  paramOverrides?: Record<string, Record<string, string>>;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  query: string;
  engineIds: string[];
  /** Final resolved URLs launched */
  urls: string[];
  timestamp: number;
}

export interface NoteItem {
  id: string;
  content: string;
  pinned?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  tags: string[];
  createdAt: number;
}

export interface ThemeWallpaper {
  source: "preset" | "url" | "upload";
  /** Preset ID or URL when source is preset/url */
  value: string;
  /** Filename for uploaded local image stored in IndexedDB */
  uploadName?: string;
  /** Dim overlay strength 0..85 */
  dim: number;
  /** Backdrop blur px 0..24 */
  blur: number;
}

export interface ShortcutMap {
  focusSearch: string;
  focusSearchAlt: string;
  toggleMultiPicker: string;
  openAllEngines: string;
  openWorkspace: string;
  openSettings: string;
  cycleTheme: string;
}

export interface AppSettings {
  theme: ThemeId;
  /** Optional custom accent color override (hex, e.g. "#38bdf8") */
  accentColor?: string;
  /** Tracks seed engine migrations for existing browsers */
  seedVersion?: number;
  defaultEngineId: string;
  /** Default behavior on plain Enter (false = same tab, true = new tab) */
  openInNewTabByDefault: boolean;
  /** Character used inside the bar to trigger multi-engine picker (default "!") */
  multiEngineTrigger: string;
  /**
   * Advanced mode: when typing after selecting an engine, tokens of <= 3 chars
   * can still show matching engines to chain quickly before typing longer words.
   */
  advancedShortTokenMode: boolean;
  /** Show subtle clock above the command bar */
  showClock: boolean;
  /** Show compact pinned engine dock below the command bar */
  showPinnedDock: boolean;
  /** Cache favicons locally in IndexedDB */
  cacheFaviconsLocally: boolean;
  /** Max rows shown in the floating command dropdown */
  maxDropdownResults: number;
  /** Separate wallpaper settings per theme */
  wallpapers: Record<ThemeId, ThemeWallpaper>;
  shortcuts: ShortcutMap;
  /** Dismissed popup blocker tip */
  dismissedPopupHint: boolean;
}

export interface ExportBundle {
  version: 2;
  exportedAt: string;
  settings: AppSettings;
  engines: SearchEngine[];
  presets: SavedPreset[];
  notes: NoteItem[];
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
}
