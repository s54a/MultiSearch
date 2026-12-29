import { useEffect, useState } from "react";
import { toast } from "sonner";
import { applyAccentColor } from "@/lib/accent";
import { resolveEffectiveAccent, updateDynamicFavicon } from "@/lib/brand";
import { DEFAULT_ENGINES } from "@/lib/default-engines";
import { applyBorderRadius } from "@/lib/radius";
import {
  clearCachedFavicons,
  deleteWallpaperBlob,
  getWallpaperBlob,
  saveWallpaperBlob,
} from "@/lib/idb";
import {
  DEFAULT_SETTINGS,
  CURRENT_SEED_VERSION,
  STORAGE_KEYS,
  createExportBundle,
  loadBookmarks,
  loadEngines,
  loadHistory,
  loadNotes,
  loadPresets,
  loadSettings,
  parseImportBundle,
  parseShareUrl,
  writeJson,
} from "@/lib/storage";
import type {
  AppSettings,
  BookmarkItem,
  CustomWallpaper,
  HistoryEntry,
  NoteItem,
  SavedPreset,
  SearchEngine,
  ShortcutMap,
  ThemeId,
  ThemeWallpaper,
} from "@/lib/types";
import { fetchUnsplashPhoto, getEffectiveUnsplashKey } from "@/lib/unsplash";
import { createId, ensureAbsoluteUrl } from "@/lib/utils";
import { DEFAULT_WALLPAPERS } from "@/lib/wallpapers";

const MAX_HISTORY = 250;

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
    let nextEngines = loadEngines();

    // One-time additive seed merge & param upgrades when new default engines ship
    if ((nextSettings.seedVersion ?? 1) < CURRENT_SEED_VERSION) {
      const existingIds = new Set(nextEngines.map((e) => e.id));
      const additions = DEFAULT_ENGINES.filter((e) => !existingIds.has(e.id));
      if (additions.length > 0) {
        const googleIdx = nextEngines.findIndex((e) => e.id === "google");
        if (googleIdx >= 0) {
          nextEngines = [
            ...nextEngines.slice(0, googleIdx + 1),
            ...additions,
            ...nextEngines.slice(googleIdx + 1),
          ];
        } else {
          nextEngines = [...additions, ...nextEngines];
        }
      }
      // Upgrade built-in Google Translate template to interactive {tl} language picker
      const defaultTranslate = DEFAULT_ENGINES.find(
        (e) => e.id === "translate",
      );
      if (defaultTranslate) {
        nextEngines = nextEngines.map((e) =>
          e.id === "translate" && !e.isCustom && !e.params?.length
            ? {
                ...e,
                url: defaultTranslate.url,
                aliases: defaultTranslate.aliases,
                params: defaultTranslate.params,
              }
            : e,
        );
      }
      nextSettings.seedVersion = CURRENT_SEED_VERSION;
    }

    setSettings(nextSettings);
    setEngines(nextEngines);
    setPresets(loadPresets());
    setNotes(loadNotes());
    setBookmarks(loadBookmarks());
    setHistory(loadHistory());
    document.documentElement.dataset.theme = nextSettings.theme;
    applyAccentColor(nextSettings.accentColor, nextSettings.theme);
    applyBorderRadius(nextSettings.borderRadius);
    updateDynamicFavicon(
      resolveEffectiveAccent(nextSettings.theme, nextSettings.accentColor),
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
      (["dark", "light", "terminal"] as ThemeId[]).map(async (themeId) => {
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
    document.documentElement.dataset.theme = settings.theme;
    applyAccentColor(settings.accentColor, settings.theme);
    applyBorderRadius(settings.borderRadius);
    updateDynamicFavicon(
      resolveEffectiveAccent(settings.theme, settings.accentColor),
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

  // ── Settings actions ────────────────────────────────────────────────
  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const setTheme = (theme: ThemeId) => {
    setSettings((prev) => ({ ...prev, theme }));
  };

  const cycleTheme = () => {
    const order: ThemeId[] = ["dark", "light", "terminal"];
    setSettings((prev) => {
      const next = order[(order.indexOf(prev.theme) + 1) % order.length];
      toast(`Theme: ${next[0].toUpperCase()}${next.slice(1)}`);
      return { ...prev, theme: next };
    });
  };

  const updateWallpaper = (theme: ThemeId, patch: Partial<ThemeWallpaper>) => {
    setSettings((prev) => ({
      ...prev,
      wallpapers: {
        ...prev.wallpapers,
        [theme]: { ...prev.wallpapers[theme], ...patch },
      },
    }));
  };

  const uploadWallpaperFile = async (theme: ThemeId, file: File) => {
    try {
      await saveWallpaperBlob(theme, file);
      const nextUrl = URL.createObjectURL(file);
      setUploadUrls((prev) => {
        if (prev[theme]) URL.revokeObjectURL(prev[theme]!);
        return { ...prev, [theme]: nextUrl };
      });
      updateWallpaper(theme, {
        source: "upload",
        value: "",
        uploadName: file.name,
      });
      toast.success(`Saved ${theme} wallpaper locally`);
    } catch {
      toast.error("Could not save wallpaper in browser storage");
    }
  };

  const clearUploadedWallpaper = async (theme: ThemeId) => {
    await deleteWallpaperBlob(theme);
    setUploadUrls((prev) => {
      if (prev[theme]) URL.revokeObjectURL(prev[theme]!);
      const next = { ...prev };
      delete next[theme];
      return next;
    });
    updateWallpaper(theme, DEFAULT_WALLPAPERS[theme]);
    toast("Wallpaper reset to default");
  };

  const saveCustomWallpaper = (
    theme: ThemeId,
    label: string,
    kind: "solid" | "gradient",
    value: string,
  ) => {
    const cleanValue = value.trim();
    if (!cleanValue) return;
    const item: CustomWallpaper = {
      id: createId("wp"),
      label:
        label.trim() || (kind === "solid" ? cleanValue : "Custom gradient"),
      kind,
      value: cleanValue,
    };
    setSettings((prev) => ({
      ...prev,
      customWallpapers: [item, ...(prev.customWallpapers ?? [])],
      wallpapers: {
        ...prev.wallpapers,
        [theme]: {
          ...prev.wallpapers[theme],
          source: "custom",
          value: item.id,
          unsplashCredit: undefined,
        },
      },
    }));
    toast.success(`Saved "${item.label}"`);
  };

  const deleteCustomWallpaper = (id: string) => {
    setSettings((prev) => {
      const nextWallpapers = { ...prev.wallpapers };
      for (const t of ["dark", "light", "terminal"] as ThemeId[]) {
        if (
          nextWallpapers[t].source === "custom" &&
          nextWallpapers[t].value === id
        ) {
          nextWallpapers[t] = {
            ...nextWallpapers[t],
            source: DEFAULT_WALLPAPERS[t].source,
            value: DEFAULT_WALLPAPERS[t].value,
          };
        }
      }
      return {
        ...prev,
        customWallpapers: (prev.customWallpapers ?? []).filter(
          (w) => w.id !== id,
        ),
        wallpapers: nextWallpapers,
      };
    });
    toast("Removed custom wallpaper");
  };

  const loadUnsplashWallpaper = async (
    theme: ThemeId,
    categoryOverride?: string,
    keyOverride?: string,
  ) => {
    const category =
      (categoryOverride ?? settings.unsplashCategory) || "minimal";
    const key = getEffectiveUnsplashKey(
      keyOverride ?? settings.unsplashAccessKey,
    );
    if (!key) {
      toast.error("Paste your Unsplash Access Key in Settings → Appearance");
      return false;
    }
    setUnsplashLoading(true);
    try {
      const photo = await fetchUnsplashPhoto(category, key);
      setSettings((prev) => ({
        ...prev,
        unsplashCategory: category,
        wallpapers: {
          ...prev.wallpapers,
          [theme]: {
            ...prev.wallpapers[theme],
            source: "unsplash",
            value: photo.url,
            unsplashCredit: photo.credit,
          },
        },
      }));
      toast.success(`Loaded ${category} photo from Unsplash`);
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load Unsplash photo",
      );
      return false;
    } finally {
      setUnsplashLoading(false);
    }
  };

  const updateShortcut = <K extends keyof ShortcutMap>(
    key: K,
    value: ShortcutMap[K],
  ) => {
    setSettings((prev) => ({
      ...prev,
      shortcuts: { ...prev.shortcuts, [key]: value },
    }));
  };

  // ── Engine actions ──────────────────────────────────────────────────
  const saveEngine = (engine: SearchEngine) => {
    setEngines((prev) => {
      const exists = prev.some((e) => e.id === engine.id);
      if (exists) {
        return prev.map((e) => (e.id === engine.id ? engine : e));
      }
      return [engine, ...prev];
    });
    toast.success(`Saved "${engine.name}"`);
  };

  const deleteEngine = (id: string) => {
    if (settings.defaultEngineId === id) {
      const fallback = engines.find((e) => e.id !== id && !e.directOnly);
      if (fallback) {
        updateSettings({ defaultEngineId: fallback.id });
      }
    }
    setEngines((prev) => prev.filter((e) => e.id !== id));
    toast("Engine removed");
  };

  const togglePinEngine = (id: string) => {
    setEngines((prev) =>
      prev.map((e) => (e.id === id ? { ...e, pinned: !e.pinned } : e)),
    );
  };

  const resetEngines = () => {
    setEngines(DEFAULT_ENGINES);
    updateSettings({ defaultEngineId: "google" });
    toast.success("Restored default engines");
  };

  const recordSearch = (query: string, engineIds: string[], urls: string[]) => {
    const clean = query.trim();
    if (engineIds.length > 0) {
      const idSet = new Set(engineIds);
      setEngines((prev) =>
        prev.map((e) =>
          idSet.has(e.id) ? { ...e, usageCount: (e.usageCount ?? 0) + 1 } : e,
        ),
      );
    }
    if (!clean && urls.length === 0) return;
    const entry: HistoryEntry = {
      id: createId("hist"),
      query: clean,
      engineIds,
      urls,
      timestamp: Date.now(),
    };
    setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY));
  };

  // ── Presets ─────────────────────────────────────────────────────────
  const savePreset = (
    name: string,
    engineIds: string[],
    query: string,
    paramOverrides?: Record<string, Record<string, string>>,
  ) => {
    const preset: SavedPreset = {
      id: createId("preset"),
      name: name.trim(),
      engineIds,
      query: query.trim(),
      paramOverrides,
      createdAt: Date.now(),
    };
    setPresets((prev) => [preset, ...prev]);
    toast.success(`Saved preset "${preset.name}"`);
  };

  const deletePreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  };

  // ── Notes ───────────────────────────────────────────────────────────
  const addNote = (content: string) => {
    const clean = content.trim();
    if (!clean) return;
    const now = Date.now();
    const note: NoteItem = {
      id: createId("note"),
      content: clean,
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => [note, ...prev]);
    toast.success("Note saved locally");
  };

  const updateNote = (id: string, content: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, content, updatedAt: Date.now() } : n,
      ),
    );
  };

  const togglePinNote = (id: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)),
    );
  };

  const deleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  // ── Bookmarks ───────────────────────────────────────────────────────
  const addBookmark = (title: string, rawUrl: string, tags: string[] = []) => {
    const url = ensureAbsoluteUrl(rawUrl);
    if (!url) return;
    const bookmark: BookmarkItem = {
      id: createId("bm"),
      title: title.trim() || url,
      url,
      tags,
      createdAt: Date.now(),
    };
    setBookmarks((prev) => [bookmark, ...prev]);
    toast.success("Bookmark saved");
  };

  const deleteBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  // ── History ─────────────────────────────────────────────────────────
  const deleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
  };

  const clearHistory = () => {
    setHistory([]);
    toast("Search history cleared");
  };

  // ── Backup / Import / Export ────────────────────────────────────────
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
    for (const t of ["dark", "light", "terminal"] as ThemeId[]) {
      await deleteWallpaperBlob(t);
    }
    setUploadUrls({});
    toast("All local data reset");
  };

  const clearFaviconCache = async () => {
    await clearCachedFavicons();
    toast.success("Favicon cache cleared");
  };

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
    updateSettings,
    setTheme,
    cycleTheme,
    updateWallpaper,
    uploadWallpaperFile,
    clearUploadedWallpaper,
    saveCustomWallpaper,
    deleteCustomWallpaper,
    loadUnsplashWallpaper,
    updateShortcut,
    saveEngine,
    deleteEngine,
    togglePinEngine,
    resetEngines,
    recordSearch,
    savePreset,
    deletePreset,
    addNote,
    updateNote,
    togglePinNote,
    deleteNote,
    addBookmark,
    deleteBookmark,
    deleteHistoryItem,
    clearHistory,
    exportDataJson,
    importDataJson,
    resetAllData,
    clearFaviconCache,
  };
}
