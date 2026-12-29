import type { SettingsTab } from "@/lib/commands";
import type {
  AppSettings,
  SearchEngine,
  ShortcutMap,
  ThemeId,
  ThemeWallpaper,
} from "@/lib/types";

export interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTab?: SettingsTab;
  settings: AppSettings;
  engines: SearchEngine[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSetTheme: (theme: ThemeId) => void;
  onUpdateWallpaper: (theme: ThemeId, patch: Partial<ThemeWallpaper>) => void;
  onUploadWallpaper: (theme: ThemeId, file: File) => void;
  onClearUploadedWallpaper: (theme: ThemeId) => void;
  onSaveCustomWallpaper: (
    theme: ThemeId,
    label: string,
    kind: "solid" | "gradient",
    value: string,
  ) => void;
  onDeleteCustomWallpaper: (id: string) => void;
  onLoadUnsplash: (
    theme: ThemeId,
    categoryOverride?: string,
    keyOverride?: string,
  ) => Promise<boolean>;
  unsplashLoading: boolean;
  onUpdateShortcut: <K extends keyof ShortcutMap>(
    key: K,
    value: ShortcutMap[K],
  ) => void;
  onExportJson: () => void;
  onImportJson: (raw: string, mode: "merge" | "replace") => boolean;
  onClearFaviconCache: () => void;
  onResetAllData: () => void;
}

export const SHORTCUT_LABELS: { key: keyof ShortcutMap; label: string }[] = [
  { key: "focusSearch", label: "Focus search bar" },
  { key: "focusSearchAlt", label: "Focus search bar (alt)" },
  { key: "toggleMultiPicker", label: "Toggle add-engine picker" },
  { key: "openAllEngines", label: "Browse all engines" },
  { key: "openWorkspace", label: "Open notes & workspace" },
  { key: "openSettings", label: "Open settings" },
  { key: "cycleTheme", label: "Cycle theme" },
];

export interface GeneralTabProps {
  settings: AppSettings;
  searchableEngines: SearchEngine[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export interface WallpaperBuilderProps {
  wallpaperThemeTab: ThemeId;
  customWpKind: "solid" | "gradient";
  onCustomWpKindChange: (kind: "solid" | "gradient") => void;
  customWpLabel: string;
  onCustomWpLabelChange: (label: string) => void;
  customWpColorA: string;
  onCustomWpColorAChange: (color: string) => void;
  customWpColorB: string;
  onCustomWpColorBChange: (color: string) => void;
  customWpAngle: number;
  onCustomWpAngleChange: (angle: number) => void;
  onSaveCustomWallpaper: (
    theme: ThemeId,
    label: string,
    kind: "solid" | "gradient",
    value: string,
  ) => void;
}

export interface WallpaperSectionProps extends WallpaperBuilderProps {
  settings: AppSettings;
  activeWp: ThemeWallpaper;
  onWallpaperThemeTabChange: (theme: ThemeId) => void;
  urlDraft: string;
  onUrlDraftChange: (url: string) => void;
  unsplashCatDraft: string;
  onUnsplashCatDraftChange: (cat: string) => void;
  unsplashKeyDraft: string;
  onUnsplashKeyDraftChange: (key: string) => void;
  showUnsplashKey: boolean;
  onToggleShowUnsplashKey: () => void;
  unsplashLoading: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSetTheme: (theme: ThemeId) => void;
  onUpdateWallpaper: (theme: ThemeId, patch: Partial<ThemeWallpaper>) => void;
  onUploadWallpaper: (theme: ThemeId, file: File) => void;
  onClearUploadedWallpaper: (theme: ThemeId) => void;
  onDeleteCustomWallpaper: (id: string) => void;
  onLoadUnsplash: (
    theme: ThemeId,
    categoryOverride?: string,
    keyOverride?: string,
  ) => Promise<boolean>;
}

export interface AppearanceTabProps extends WallpaperSectionProps {
  hexDraft: string;
  onHexDraftChange: (hex: string) => void;
}

export interface ShortcutsTabProps {
  settings: AppSettings;
  recordingKey: keyof ShortcutMap | null;
  onRecordingKeyChange: (key: keyof ShortcutMap | null) => void;
  onUpdateShortcut: <K extends keyof ShortcutMap>(
    key: K,
    value: ShortcutMap[K],
  ) => void;
}

export interface DataTabProps {
  importMode: "merge" | "replace";
  onImportModeChange: (mode: "merge" | "replace") => void;
  onExportJson: () => void;
  onImportJson: (raw: string, mode: "merge" | "replace") => boolean;
  onClearFaviconCache: () => void;
  onResetAllData: () => void;
}
