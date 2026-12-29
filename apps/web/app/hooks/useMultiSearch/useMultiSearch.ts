import { useEffect, useState } from "react";

import { DEFAULT_ENGINES } from "@/lib/default-engines";
import { getWallpaperBlob } from "@/lib/idb";
import {
  DEFAULT_SETTINGS,
  loadBookmarks,
  loadEngines,
  loadHistory,
  loadNotes,
  loadPresets,
  loadSettings,
  parseShareUrl,
  STORAGE_KEYS,
  writeJson,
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
import { fetchUnsplashPhoto, getEffectiveUnsplashKey } from "@/lib/unsplash";

import { createAppearanceActions } from "./appearanceActions";
import { createBackupActions } from "./backupActions";
import { THEME_ORDER } from "./constants";
import { createEngineActions } from "./engineActions";
import { applyDocumentAppearance, migrateHydratedEngines } from "./hydration";
import { createWorkspaceActions } from "./workspaceActions";

export function useMultiSearch() {
  const [hydrated, setHydrated] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [engines, setEngines] = useState<SearchEngine[]>(DEFAULT_ENGINES);
  const [presets, setPresets] = useState<SavedPreset[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [uploadUrls, setUploadUrls] = useState<
    Partial<Record<ThemeId, string>>
  >({});
  const [unsplashLoading, setUnsplashLoading] = useState(false);
  const [sharedDraft, setSharedDraft] = useState<{
    engineIds: string[];
    query: string;
  } | null>(null);

  // Hydrate strictly on the client so SSG prerender stays deterministic
  useEffect(() => {
    const nextSettings = loadSettings();
    const nextEngines = migrateHydratedEngines(nextSettings, loadEngines());

    setSettings(nextSettings);
    setEngines(nextEngines);
    setPresets(loadPresets());
    setNotes(loadNotes());
    setBookmarks(loadBookmarks());
    setHistory(loadHistory());
    applyDocumentAppearance(
      nextSettings.theme,
      nextSettings.accentColor,
      nextSettings.borderRadius,
    );

    const activeWp = nextSettings.wallpapers[nextSettings.theme];
    const effectiveKey = getEffectiveUnsplashKey(
      nextSettings.unsplashAccessKey,
    );
    if (
      nextSettings.unsplashAutoRefresh &&
      activeWp.source === "unsplash" &&
      effectiveKey
    ) {
      void fetchUnsplashPhoto(nextSettings.unsplashCategory, effectiveKey)
        .then((photo) => {
          setSettings((prev) => ({
            ...prev,
            wallpapers: {
              ...prev.wallpapers,
              [nextSettings.theme]: {
                ...prev.wallpapers[nextSettings.theme],
                source: "unsplash",
                value: photo.url,
                unsplashCredit: photo.credit,
              },
            },
          }));
        })
        .catch(() => {
          // Keep cached photo silently on background auto-refresh failure
        });
    }

    const share = parseShareUrl();
    if (share) {
      setSharedDraft(share);
    }

    setHydrated(true);

    // Load any uploaded wallpapers from IndexedDB for all 3 themes
    const createdUrls: string[] = [];
    void Promise.all(
      THEME_ORDER.map(async (themeId) => {
        const blob = await getWallpaperBlob(themeId);
        if (blob) {
          const url = URL.createObjectURL(blob);
          createdUrls.push(url);
          return [themeId, url] as const;
        }
        return null;
      }),
    ).then((entries) => {
      const map: Partial<Record<ThemeId, string>> = {};
      for (const entry of entries) {
        if (entry) map[entry[0]] = entry[1];
      }
      setUploadUrls(map);
    });

    return () => {
      for (const u of createdUrls) URL.revokeObjectURL(u);
    };
  }, []);

  // Sync theme attribute, custom accent color, border radius, and live tab favicon to <html>
  useEffect(() => {
    if (!hydrated) return;
    applyDocumentAppearance(
      settings.theme,
      settings.accentColor,
      settings.borderRadius,
    );
  }, [settings.theme, settings.accentColor, settings.borderRadius, hydrated]);

  // Persist slices after hydration
  useEffect(() => {
    if (hydrated) writeJson(STORAGE_KEYS.settings, settings);
  }, [settings, hydrated]);

  useEffect(() => {
    if (hydrated) writeJson(STORAGE_KEYS.engines, engines);
  }, [engines, hydrated]);

  useEffect(() => {
    if (hydrated) writeJson(STORAGE_KEYS.presets, presets);
  }, [presets, hydrated]);

  useEffect(() => {
    if (hydrated) writeJson(STORAGE_KEYS.notes, notes);
  }, [notes, hydrated]);

  useEffect(() => {
    if (hydrated) writeJson(STORAGE_KEYS.bookmarks, bookmarks);
  }, [bookmarks, hydrated]);

  useEffect(() => {
    if (hydrated) writeJson(STORAGE_KEYS.history, history);
  }, [history, hydrated]);

  const appearanceActions = createAppearanceActions({
    settings,
    setSettings,
    setUploadUrls,
    setUnsplashLoading,
  });

  const engineActions = createEngineActions({
    settings,
    engines,
    setEngines,
    setHistory,
    updateSettings: appearanceActions.updateSettings,
  });

  const workspaceActions = createWorkspaceActions({
    setPresets,
    setNotes,
    setBookmarks,
    setHistory,
  });

  const backupActions = createBackupActions({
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
  });

  const defaultEngine =
    engines.find((e) => e.id === settings.defaultEngineId) ?? engines[0];

  return {
    hydrated,
    settings,
    engines,
    defaultEngine,
    presets,
    notes,
    bookmarks,
    history,
    uploadUrls,
    unsplashLoading,
    sharedDraft,
    clearSharedDraft: () => setSharedDraft(null),
    ...appearanceActions,
    ...engineActions,
    ...workspaceActions,
    ...backupActions,
  };
}
