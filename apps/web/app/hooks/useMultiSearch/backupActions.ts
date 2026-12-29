import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";

import { DEFAULT_ENGINES } from "@/lib/default-engines";
import { clearCachedFavicons, deleteWallpaperBlob } from "@/lib/idb";
import {
  createExportBundle,
  DEFAULT_SETTINGS,
  parseImportBundle,
} from "@/lib/storage";
import type {
  AppSettings,
  BookmarkItem,
  HistoryEntry,
  NoteItem,
  SavedPreset,
  SearchEngine,
  ThemeId,
} from "@/lib/types";

import { MAX_HISTORY, THEME_ORDER } from "./constants";

interface BackupActionDeps {
  settings: AppSettings;
  engines: SearchEngine[];
  presets: SavedPreset[];
  notes: NoteItem[];
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  setSettings: Dispatch<SetStateAction<AppSettings>>;
  setEngines: Dispatch<SetStateAction<SearchEngine[]>>;
  setPresets: Dispatch<SetStateAction<SavedPreset[]>>;
  setNotes: Dispatch<SetStateAction<NoteItem[]>>;
  setBookmarks: Dispatch<SetStateAction<BookmarkItem[]>>;
  setHistory: Dispatch<SetStateAction<HistoryEntry[]>>;
  setUploadUrls: Dispatch<SetStateAction<Partial<Record<ThemeId, string>>>>;
}

export function createBackupActions({
  settings,
  engines,
  presets,
  notes,
  bookmarks,
  history,
  setSettings,
  setEngines,
  setPresets,
  setNotes,
  setBookmarks,
  setHistory,
  setUploadUrls,
}: BackupActionDeps) {
  const exportDataJson = () => {
    const bundle = createExportBundle({
      settings,
      engines,
      presets,
      notes,
      bookmarks,
      history,
    });
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `multisearch-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported backup JSON");
  };

  const importDataJson = (raw: string, mode: "merge" | "replace"): boolean => {
    const bundle = parseImportBundle(raw);
    if (!bundle) {
      toast.error("Invalid MultiSearch JSON file");
      return false;
    }

    if (mode === "replace") {
      setSettings(bundle.settings);
      setEngines(bundle.engines);
      setPresets(bundle.presets);
      setNotes(bundle.notes);
      setBookmarks(bundle.bookmarks);
      setHistory(bundle.history);
    } else {
      setEngines((prev) => {
        const map = new Map(prev.map((e) => [e.id, e]));
        for (const e of bundle.engines) map.set(e.id, e);
        return Array.from(map.values());
      });
      setPresets((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...bundle.presets.filter((p) => !seen.has(p.id)), ...prev];
      });
      setNotes((prev) => {
        const seen = new Set(prev.map((n) => n.id));
        return [...bundle.notes.filter((n) => !seen.has(n.id)), ...prev];
      });
      setBookmarks((prev) => {
        const seen = new Set(prev.map((b) => b.url));
        return [...bundle.bookmarks.filter((b) => !seen.has(b.url)), ...prev];
      });
      setHistory((prev) => {
        const seen = new Set(prev.map((h) => h.id));
        return [
          ...bundle.history.filter((h) => !seen.has(h.id)),
          ...prev,
        ].slice(0, MAX_HISTORY);
      });
    }

    toast.success(`Imported backup (${mode})`);
    return true;
  };

  const resetAllData = async () => {
    setSettings(DEFAULT_SETTINGS);
    setEngines(DEFAULT_ENGINES);
    setPresets([]);
    setNotes([]);
    setBookmarks([]);
    setHistory([]);
    await clearCachedFavicons();
    for (const t of THEME_ORDER) {
      await deleteWallpaperBlob(t);
    }
    setUploadUrls({});
    toast("All local data reset");
  };

  const clearFaviconCache = async () => {
    await clearCachedFavicons();
    toast.success("Favicon cache cleared");
  };

  return {
    exportDataJson,
    importDataJson,
    resetAllData,
    clearFaviconCache,
  };
}
