import type { QuoteSource } from "../quotes";
import type { ThemeId } from "../types";

export type SettingsTab = "general" | "appearance" | "shortcuts" | "data";
export type WorkspaceTab = "notes" | "bookmarks" | "history" | "presets";

export type CommandIcon =
  | "settings"
  | "palette"
  | "moon"
  | "sun"
  | "terminal"
  | "image"
  | "keyboard"
  | "download"
  | "upload"
  | "grid"
  | "plus"
  | "notes"
  | "bookmark"
  | "history"
  | "preset"
  | "clock"
  | "dock"
  | "external"
  | "trash"
  | "sparkles"
  | "monitor";

export type CommandAction =
  | { type: "open-settings"; tab: SettingsTab }
  | { type: "set-theme"; theme: ThemeId }
  | { type: "cycle-theme" }
  | { type: "set-accent"; hex: string; label: string }
  | { type: "set-radius"; px: number; label: string }
  | { type: "set-quote-source"; source: QuoteSource }
  | { type: "next-quote" }
  | { type: "open-guide" }
  | { type: "set-wallpaper"; theme: ThemeId; presetId: string; label: string }
  | {
      type: "set-custom-wallpaper";
      theme: ThemeId;
      customId: string;
      label: string;
    }
  | { type: "load-unsplash"; theme: ThemeId; category?: string }
  | { type: "open-all-engines" }
  | { type: "new-engine" }
  | { type: "open-workspace"; tab: WorkspaceTab }
  | {
      type: "toggle-setting";
      key:
        | "showClock"
        | "showQuote"
        | "showSeconds"
        | "zenMode"
        | "zenShowClock"
        | "zenShowDate"
        | "zenShowGreeting"
        | "zenShowQuote"
        | "showWeatherWidget"
        | "showPinnedDock"
        | "openInNewTabByDefault"
        | "advancedShortTokenMode"
        | "cacheFaviconsLocally";
      label: string;
    }
  | { type: "export-json" }
  | { type: "clear-history" }
  | { type: "clear-favicons" };

export interface BuiltinCommand {
  id: string;
  label: string;
  description: string;
  keywords: string[];
  badge: string;
  icon: CommandIcon;
  swatchColor?: string;
  activeLabel?: string;
  keepOpen?: boolean;
  action: CommandAction;
}

export interface MatchedCommand {
  command: BuiltinCommand;
  score: number;
}
