import { useEffect, useRef, useState } from "react";

import { resolveEffectiveAccent } from "@/lib/brand";
import type { SettingsTab } from "@/lib/commands";
import type { ShortcutMap, ThemeId } from "@/lib/types";

import { BrandMark } from "../BrandMark";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import { AppearanceTab } from "./AppearanceTab";
import { DataTab } from "./DataTab";
import { GeneralTab } from "./GeneralTab";
import { ShortcutsTab } from "./ShortcutsTab";
import type { SettingsDialogProps } from "./types";

export function SettingsDialog({
  open,
  onOpenChange,
  initialTab = "appearance",
  settings,
  engines,
  onUpdateSettings,
  onSetTheme,
  onUpdateWallpaper,
  onUploadWallpaper,
  onClearUploadedWallpaper,
  onSaveCustomWallpaper,
  onDeleteCustomWallpaper,
  onLoadUnsplash,
  unsplashLoading,
  onUpdateShortcut,
  onExportJson,
  onImportJson,
  onClearFaviconCache,
  onResetAllData,
}: SettingsDialogProps) {
  const [wallpaperThemeTab, setWallpaperThemeTab] = useState<ThemeId>(
    settings.theme,
  );
  const [urlDraft, setUrlDraft] = useState("");
  const [hexDraft, setHexDraft] = useState(settings.accentColor ?? "");
  const [customWpKind, setCustomWpKind] = useState<"solid" | "gradient">(
    "gradient",
  );
  const [customWpLabel, setCustomWpLabel] = useState("");
  const [customWpColorA, setCustomWpColorA] = useState("#0f172a");
  const [customWpColorB, setCustomWpColorB] = useState("#0ea5e9");
  const [customWpAngle, setCustomWpAngle] = useState(135);
  const [unsplashCatDraft, setUnsplashCatDraft] = useState(
    settings.unsplashCategory || "minimal",
  );
  const [unsplashKeyDraft, setUnsplashKeyDraft] = useState(
    settings.unsplashAccessKey || "",
  );
  const [showUnsplashKey, setShowUnsplashKey] = useState(false);
  const [recordingKey, setRecordingKey] = useState<keyof ShortcutMap | null>(
    null,
  );
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const wasOpenRef = useRef(false);

  // Sync theme tab, settings tab, and input drafts when Settings opens
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setActiveTab(initialTab);
      setWallpaperThemeTab(settings.theme);
      const wp = settings.wallpapers[settings.theme];
      setUrlDraft(wp.source === "url" ? wp.value : "");
      setHexDraft(settings.accentColor ?? "");
      setUnsplashCatDraft(settings.unsplashCategory || "minimal");
      setUnsplashKeyDraft(settings.unsplashAccessKey || "");
    }
    wasOpenRef.current = open;
  }, [
    open,
    initialTab,
    settings.theme,
    settings.wallpapers,
    settings.accentColor,
    settings.unsplashCategory,
    settings.unsplashAccessKey,
  ]);

  const searchableEngines = engines.filter((e) => !e.directOnly);
  const activeWp = settings.wallpapers[wallpaperThemeTab];
  const effectiveAccent = resolveEffectiveAccent(
    settings.theme,
    settings.accentColor,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[min(92vh,880px)] w-[min(96vw,1060px)]">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <BrandMark
              accent={effectiveAccent}
              borderRadius={settings.borderRadius}
              size={26}
            />
            <DialogTitle>Settings</DialogTitle>
          </div>
          <DialogDescription>
            Customize themes, per-theme wallpapers, keyboard shortcuts, and
            local backups.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as SettingsTab)}
          className="flex min-h-0 flex-1 flex-col md:flex-row"
        >
          <div className="shrink-0 border-b border-border px-6 py-3 md:w-52.5 md:border-r md:border-b-0 md:px-4 md:py-5">
            <TabsList className="w-full justify-start overflow-x-auto bg-transparent p-0 shadow-none md:flex-col md:items-stretch md:gap-1">
              <TabsTrigger
                value="general"
                className="justify-start px-3 py-2 text-sm data-[state=active]:bg-accent-soft data-[state=active]:text-accent data-[state=active]:shadow-none"
              >
                General
              </TabsTrigger>
              <TabsTrigger
                value="appearance"
                className="justify-start px-3 py-2 text-sm data-[state=active]:bg-accent-soft data-[state=active]:text-accent data-[state=active]:shadow-none"
              >
                Appearance
              </TabsTrigger>
              <TabsTrigger
                value="shortcuts"
                className="justify-start px-3 py-2 text-sm data-[state=active]:bg-accent-soft data-[state=active]:text-accent data-[state=active]:shadow-none"
              >
                Shortcuts
              </TabsTrigger>
              <TabsTrigger
                value="data"
                className="justify-start px-3 py-2 text-sm data-[state=active]:bg-accent-soft data-[state=active]:text-accent data-[state=active]:shadow-none"
              >
                Data &amp; Backup
              </TabsTrigger>
            </TabsList>
          </div>

          <GeneralTab
            settings={settings}
            searchableEngines={searchableEngines}
            onUpdateSettings={onUpdateSettings}
          />

          <AppearanceTab
            settings={settings}
            activeWp={activeWp}
            wallpaperThemeTab={wallpaperThemeTab}
            onWallpaperThemeTabChange={setWallpaperThemeTab}
            urlDraft={urlDraft}
            onUrlDraftChange={setUrlDraft}
            hexDraft={hexDraft}
            onHexDraftChange={setHexDraft}
            customWpKind={customWpKind}
            onCustomWpKindChange={setCustomWpKind}
            customWpLabel={customWpLabel}
            onCustomWpLabelChange={setCustomWpLabel}
            customWpColorA={customWpColorA}
            onCustomWpColorAChange={setCustomWpColorA}
            customWpColorB={customWpColorB}
            onCustomWpColorBChange={setCustomWpColorB}
            customWpAngle={customWpAngle}
            onCustomWpAngleChange={setCustomWpAngle}
            unsplashCatDraft={unsplashCatDraft}
            onUnsplashCatDraftChange={setUnsplashCatDraft}
            unsplashKeyDraft={unsplashKeyDraft}
            onUnsplashKeyDraftChange={setUnsplashKeyDraft}
            showUnsplashKey={showUnsplashKey}
            onToggleShowUnsplashKey={() => setShowUnsplashKey((v) => !v)}
            unsplashLoading={unsplashLoading}
            onUpdateSettings={onUpdateSettings}
            onSetTheme={onSetTheme}
            onUpdateWallpaper={onUpdateWallpaper}
            onUploadWallpaper={onUploadWallpaper}
            onClearUploadedWallpaper={onClearUploadedWallpaper}
            onSaveCustomWallpaper={onSaveCustomWallpaper}
            onDeleteCustomWallpaper={onDeleteCustomWallpaper}
            onLoadUnsplash={onLoadUnsplash}
          />

          <ShortcutsTab
            settings={settings}
            recordingKey={recordingKey}
            onRecordingKeyChange={setRecordingKey}
            onUpdateShortcut={onUpdateShortcut}
          />

          <DataTab
            importMode={importMode}
            onImportModeChange={setImportMode}
            onExportJson={onExportJson}
            onImportJson={onImportJson}
            onClearFaviconCache={onClearFaviconCache}
            onResetAllData={onResetAllData}
          />
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
