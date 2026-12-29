import type { RefObject } from "react";
import { toast } from "sonner";

import type { CommandAction, SettingsTab, WorkspaceTab } from "@/lib/commands";
import {
  parseCustomQuotes,
  pickQuoteOnLoad,
  type QuoteItem,
} from "@/lib/quotes";
import type {
  AppSettings,
  SearchEngine,
  ThemeId,
  ThemeWallpaper,
} from "@/lib/types";

export interface RunHomeCommandContext {
  settings: AppSettings;
  activeQuote: QuoteItem | null;
  inputRef: RefObject<HTMLInputElement | null>;
  setTheme: (theme: ThemeId) => void;
  cycleTheme: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateWallpaper: (theme: ThemeId, patch: Partial<ThemeWallpaper>) => void;
  loadUnsplashWallpaper: (
    theme: ThemeId,
    category?: string,
  ) => Promise<unknown>;
  exportDataJson: () => void;
  clearHistory: () => void;
  clearFaviconCache: () => Promise<void>;
  setSettingsTab: (tab: SettingsTab) => void;
  setSettingsOpen: (open: boolean) => void;
  setActiveQuote: (quote: QuoteItem | null) => void;
  setGuideOpen: (open: boolean) => void;
  setAllEnginesInitialQuery: (query: string) => void;
  setAllEnginesOpen: (open: boolean) => void;
  setEditingEngine: (engine: SearchEngine | null) => void;
  setEditorOpen: (open: boolean) => void;
  setWorkspaceTab: (tab: WorkspaceTab) => void;
  setWorkspaceOpen: (open: boolean) => void;
  setZenSearchOpen: (open: boolean) => void;
  setRawInput: (value: string) => void;
  setSelectedIds: (ids: string[]) => void;
}

export function runHomeCommand(
  action: CommandAction,
  ctx: RunHomeCommandContext,
): void {
  switch (action.type) {
    case "open-settings":
      ctx.setSettingsTab(action.tab);
      ctx.setSettingsOpen(true);
      return;
    case "set-theme":
      ctx.setTheme(action.theme);
      toast(`Theme: ${action.theme[0].toUpperCase()}${action.theme.slice(1)}`);
      return;
    case "cycle-theme":
      ctx.cycleTheme();
      return;
    case "set-accent":
      ctx.updateSettings({ accentColor: action.hex });
      toast(`Accent: ${action.label}`);
      return;
    case "set-radius":
      ctx.updateSettings({ borderRadius: action.px });
      toast(`Corner radius: ${action.label} (${action.px}px)`);
      return;
    case "set-quote-source": {
      ctx.updateSettings({ quoteSource: action.source, showQuote: true });
      const next = pickQuoteOnLoad(
        action.source,
        parseCustomQuotes(ctx.settings.zenCustomQuote),
        ctx.activeQuote?.text,
      );
      ctx.setActiveQuote(next);
      toast(
        `Quotes: ${action.source === "naval" ? "Only Naval Ravikant" : action.source === "custom" ? "Custom list" : "Mixed"}`,
      );
      return;
    }
    case "next-quote": {
      if (!ctx.settings.showQuote && !ctx.settings.zenMode) {
        ctx.updateSettings({ showQuote: true });
      }
      const next = pickQuoteOnLoad(
        ctx.settings.quoteSource,
        parseCustomQuotes(ctx.settings.zenCustomQuote),
        ctx.activeQuote?.text,
      );
      ctx.setActiveQuote(next);
      toast("Showing a new quote");
      return;
    }
    case "open-guide":
      ctx.setGuideOpen(true);
      return;
    case "set-wallpaper":
      ctx.updateWallpaper(action.theme, {
        source: "preset",
        value: action.presetId,
        unsplashCredit: undefined,
      });
      toast(`Wallpaper: ${action.label}`);
      return;
    case "set-custom-wallpaper":
      ctx.updateWallpaper(action.theme, {
        source: "custom",
        value: action.customId,
        unsplashCredit: undefined,
      });
      toast(`Wallpaper: ${action.label}`);
      return;
    case "load-unsplash":
      void ctx.loadUnsplashWallpaper(action.theme, action.category);
      return;
    case "open-all-engines":
      ctx.setAllEnginesInitialQuery("");
      ctx.setAllEnginesOpen(true);
      return;
    case "new-engine":
      ctx.setEditingEngine(null);
      ctx.setEditorOpen(true);
      return;
    case "open-workspace":
      ctx.setWorkspaceTab(action.tab);
      ctx.setWorkspaceOpen(true);
      return;
    case "toggle-setting": {
      const nextVal = !ctx.settings[action.key];
      ctx.updateSettings({ [action.key]: nextVal });
      if (action.key === "zenMode") {
        ctx.setZenSearchOpen(false);
        if (nextVal) {
          ctx.setRawInput("");
          ctx.setSelectedIds([]);
          ctx.inputRef.current?.blur();
        }
      }
      toast(`${action.label}: ${nextVal ? "On" : "Off"}`);
      return;
    }
    case "export-json":
      ctx.exportDataJson();
      return;
    case "clear-history":
      ctx.clearHistory();
      return;
    case "clear-favicons":
      void ctx.clearFaviconCache();
      return;
  }
}
