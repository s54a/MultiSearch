import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";

import { deleteWallpaperBlob, saveWallpaperBlob } from "@/lib/idb";
import type {
  AppSettings,
  CustomWallpaper,
  ShortcutMap,
  ThemeId,
  ThemeWallpaper,
} from "@/lib/types";
import { fetchUnsplashPhoto, getEffectiveUnsplashKey } from "@/lib/unsplash";
import { createId } from "@/lib/utils";
import { DEFAULT_WALLPAPERS } from "@/lib/wallpapers";

import { THEME_ORDER } from "./constants";

interface AppearanceActionDeps {
  settings: AppSettings;
  setSettings: Dispatch<SetStateAction<AppSettings>>;
  setUploadUrls: Dispatch<SetStateAction<Partial<Record<ThemeId, string>>>>;
  setUnsplashLoading: Dispatch<SetStateAction<boolean>>;
}

export function createAppearanceActions({
  settings,
  setSettings,
  setUploadUrls,
  setUnsplashLoading,
}: AppearanceActionDeps) {
  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const setTheme = (theme: ThemeId) => {
    setSettings((prev) => ({ ...prev, theme }));
  };

  const cycleTheme = () => {
    setSettings((prev) => {
      const next =
        THEME_ORDER[(THEME_ORDER.indexOf(prev.theme) + 1) % THEME_ORDER.length];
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
      for (const t of THEME_ORDER) {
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

  return {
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
  };
}
