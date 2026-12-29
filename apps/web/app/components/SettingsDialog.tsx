import {
  Download,
  Keyboard,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Terminal,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ACCENT_SWATCHES, normalizeHex } from "@/lib/accent";
import { resolveEffectiveAccent } from "@/lib/brand";
import type { SettingsTab } from "@/lib/commands";
import type {
  AppSettings,
  SearchEngine,
  ShortcutMap,
  ThemeId,
  ThemeWallpaper,
} from "@/lib/types";
import { cn, displayShortcut, normalizeShortcutKey } from "@/lib/utils";
import { WALLPAPER_PRESETS } from "@/lib/wallpapers";
import { BrandMark } from "./BrandMark";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Slider } from "./ui/slider";
import { Switch } from "./ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

interface SettingsDialogProps {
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
  onUpdateShortcut: <K extends keyof ShortcutMap>(
    key: K,
    value: ShortcutMap[K],
  ) => void;
  onExportJson: () => void;
  onImportJson: (raw: string, mode: "merge" | "replace") => boolean;
  onClearFaviconCache: () => void;
  onResetAllData: () => void;
}

const SHORTCUT_LABELS: { key: keyof ShortcutMap; label: string }[] = [
  { key: "focusSearch", label: "Focus search bar" },
  { key: "focusSearchAlt", label: "Focus search bar (alt)" },
  { key: "toggleMultiPicker", label: "Toggle add-engine picker" },
  { key: "openAllEngines", label: "Browse all engines" },
  { key: "openWorkspace", label: "Open notes & workspace" },
  { key: "openSettings", label: "Open settings" },
  { key: "cycleTheme", label: "Cycle theme" },
];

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
  const [recordingKey, setRecordingKey] = useState<keyof ShortcutMap | null>(
    null,
  );
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const wpFileRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  // Sync theme tab, settings tab, and input drafts when Settings opens
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setActiveTab(initialTab);
      setWallpaperThemeTab(settings.theme);
      const wp = settings.wallpapers[settings.theme];
      setUrlDraft(wp.source === "url" ? wp.value : "");
      setHexDraft(settings.accentColor ?? "");
    }
    wasOpenRef.current = open;
  }, [
    open,
    initialTab,
    settings.theme,
    settings.wallpapers,
    settings.accentColor,
  ]);

  const searchableEngines = engines.filter((e) => !e.directOnly);
  const activeWp = settings.wallpapers[wallpaperThemeTab];
  const effectiveAccent = resolveEffectiveAccent(
    settings.theme,
    settings.accentColor,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[min(84vh,680px)] w-[min(94vw,700px)]">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <BrandMark accent={effectiveAccent} size={26} />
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
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="border-b border-border px-6 py-3">
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="appearance">Appearance</TabsTrigger>
              <TabsTrigger value="shortcuts">Shortcuts</TabsTrigger>
              <TabsTrigger value="data">Data & Backup</TabsTrigger>
            </TabsList>
          </div>

          {/* General */}
          <TabsContent
            value="general"
            className="ms-scroll flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5"
          >
            <label className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Default search engine</p>
                <p className="text-xs text-muted-foreground">
                  Used when you press Enter without selecting a site chip.
                </p>
              </div>
              <select
                value={settings.defaultEngineId}
                onChange={(e) =>
                  onUpdateSettings({ defaultEngineId: e.target.value })
                }
                className="h-9 rounded-chip bg-muted px-3 text-sm text-foreground shadow-[0_0_0_1px_var(--border)] outline-none"
              >
                {searchableEngines.map((eng) => (
                  <option
                    key={eng.id}
                    value={eng.id}
                    className="bg-surface-solid text-foreground"
                  >
                    {eng.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-medium">
                  Open in new tab by default
                </p>
                <p className="text-xs text-muted-foreground">
                  Multi-engine searches always open in new tabs.
                </p>
              </div>
              <Switch
                checked={settings.openInNewTabByDefault}
                onCheckedChange={(checked) =>
                  onUpdateSettings({ openInNewTabByDefault: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-medium">
                  Advanced short-token chaining
                </p>
                <p className="text-xs text-muted-foreground">
                  After selecting an engine, tokens of 3 chars or less also
                  suggest additional engines to chain.
                </p>
              </div>
              <Switch
                checked={settings.advancedShortTokenMode}
                onCheckedChange={(checked) =>
                  onUpdateSettings({ advancedShortTokenMode: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-medium">Multi-engine trigger char</p>
                <p className="text-xs text-muted-foreground">
                  Type this inside the bar to pick another engine (default{" "}
                  <code className="font-mono text-accent">!</code>).
                </p>
              </div>
              <Input
                value={settings.multiEngineTrigger}
                maxLength={2}
                onChange={(e) =>
                  onUpdateSettings({
                    multiEngineTrigger: e.target.value || "!",
                  })
                }
                className="w-16 text-center font-mono"
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-medium">
                  Show clock above search bar
                </p>
              </div>
              <Switch
                checked={settings.showClock}
                onCheckedChange={(checked) =>
                  onUpdateSettings({ showClock: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-medium">Show pinned quick dock</p>
                <p className="text-xs text-muted-foreground">
                  Compact row of favorite sites below the bar for mouse users.
                </p>
              </div>
              <Switch
                checked={settings.showPinnedDock}
                onCheckedChange={(checked) =>
                  onUpdateSettings({ showPinnedDock: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-medium">Cache favicons locally</p>
                <p className="text-xs text-muted-foreground">
                  Stores fetched site icons in IndexedDB for instant offline
                  load.
                </p>
              </div>
              <Switch
                checked={settings.cacheFaviconsLocally}
                onCheckedChange={(checked) =>
                  onUpdateSettings({ cacheFaviconsLocally: checked })
                }
              />
            </div>
          </TabsContent>

          {/* Appearance & per-theme wallpapers */}
          <TabsContent
            value="appearance"
            className="ms-scroll flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5"
          >
            <div>
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Active Theme
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: "dark", label: "Dark", icon: Moon, hint: "Obsidian" },
                    {
                      id: "light",
                      label: "Light",
                      icon: Sun,
                      hint: "Porcelain",
                    },
                    {
                      id: "terminal",
                      label: "Terminal",
                      icon: Terminal,
                      hint: "Phosphor",
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = settings.theme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSetTheme(item.id);
                        setWallpaperThemeTab(item.id);
                      }}
                      className={cn(
                        "ms-btn flex flex-col items-center gap-1.5 rounded-inner bg-muted px-3 py-3 text-center shadow-[0_0_0_1px_var(--border)]",
                        active &&
                          "bg-accent-soft shadow-[0_0_0_1.5px_var(--accent)]",
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4.5 w-4.5",
                          active ? "text-accent" : "text-muted-foreground",
                        )}
                      />
                      <span className="text-xs font-semibold">
                        {item.label}
                      </span>
                      <span className="text-[10px] text-subtle">
                        {item.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Accent Color Picker */}
            <div className="border-t border-border pt-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Accent Color
                </p>
                {settings.accentColor && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ accentColor: undefined });
                      setHexDraft("");
                    }}
                    className="ms-btn text-[11px] font-medium text-muted-foreground hover:text-foreground"
                  >
                    Reset to theme default
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_SWATCHES.map((swatch) => {
                  const selected =
                    settings.accentColor?.toLowerCase() ===
                    swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={`${swatch.label} (${swatch.hex})`}
                      aria-label={`Set accent color to ${swatch.label}`}
                      onClick={() => {
                        onUpdateSettings({ accentColor: swatch.hex });
                        setHexDraft(swatch.hex);
                      }}
                      className={cn(
                        "ms-btn h-7 w-7 rounded-full shadow-[0_0_0_1px_rgba(255,255,255,0.2)]",
                        selected &&
                          "scale-110 shadow-[0_0_0_2px_var(--bg),0_0_0_4px_var(--fg)]",
                      )}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}

                <div className="ml-auto flex items-center gap-2">
                  <label className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-chip shadow-[0_0_0_1px_var(--border-strong)]">
                    <input
                      type="color"
                      aria-label="Pick custom accent color"
                      value={settings.accentColor ?? "#38bdf8"}
                      onChange={(e) => {
                        const hex = e.target.value;
                        onUpdateSettings({ accentColor: hex });
                        setHexDraft(hex);
                      }}
                      className="h-12 w-12 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <Input
                    value={hexDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      setHexDraft(val);
                      const valid = normalizeHex(val);
                      if (valid) {
                        onUpdateSettings({ accentColor: valid });
                      }
                    }}
                    placeholder="#38bdf8"
                    aria-label="Accent color hex code"
                    className="h-8 w-24 font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Wallpaper per theme
                </p>
                <div className="inline-flex rounded-chip bg-muted p-0.5 shadow-[0_0_0_1px_var(--border)]">
                  {(["dark", "light", "terminal"] as ThemeId[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setWallpaperThemeTab(t);
                        setUrlDraft(
                          settings.wallpapers[t].source === "url"
                            ? settings.wallpapers[t].value
                            : "",
                        );
                      }}
                      className={cn(
                        "ms-btn rounded-[6px] px-2.5 py-1 text-[11px] font-medium capitalize",
                        wallpaperThemeTab === t
                          ? "bg-surface-solid text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Presets grid */}
              {wallpaperThemeTab !== settings.theme && (
                <div className="mb-3 flex items-center justify-between gap-2 rounded-inner bg-muted px-3 py-2 text-[11px] text-muted-foreground shadow-[0_0_0_1px_var(--border)]">
                  <span>
                    Editing the{" "}
                    <strong className="font-semibold capitalize text-foreground">
                      {wallpaperThemeTab}
                    </strong>{" "}
                    theme wallpaper (active:{" "}
                    <span className="capitalize">{settings.theme}</span>).
                  </span>
                  <button
                    type="button"
                    onClick={() => onSetTheme(wallpaperThemeTab)}
                    className="ms-btn shrink-0 font-semibold text-accent hover:underline"
                  >
                    Switch theme
                  </button>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {WALLPAPER_PRESETS[wallpaperThemeTab].map((preset) => {
                  const isSelected =
                    activeWp.source === "preset" &&
                    activeWp.value === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onUpdateWallpaper(wallpaperThemeTab, {
                          source: "preset",
                          value: preset.id,
                        });
                        setUrlDraft("");
                      }}
                      className={cn(
                        "group relative overflow-hidden rounded-inner text-left shadow-[0_0_0_1px_var(--border)]",
                        isSelected && "shadow-[0_0_0_2px_var(--accent)]",
                      )}
                    >
                      <div
                        className="h-16 w-full bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
                        style={
                          preset.kind === "image"
                            ? { backgroundImage: `url(${preset.preview})` }
                            : { background: preset.preview }
                        }
                      />
                      <span className="block bg-surface-solid px-2 py-1 text-[10px] font-medium">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Custom URL + local file upload */}
              <div className="mt-4 flex flex-col gap-2.5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!urlDraft.trim()) return;
                    onUpdateWallpaper(wallpaperThemeTab, {
                      source: "url",
                      value: urlDraft.trim(),
                    });
                  }}
                  className="flex gap-2"
                >
                  <Input
                    value={urlDraft}
                    onChange={(e) => setUrlDraft(e.target.value)}
                    placeholder="Paste Unsplash or image URL..."
                    className="text-xs"
                  />
                  <Button type="submit" variant="secondary" size="sm">
                    Apply
                  </Button>
                </form>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={wpFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        onUploadWallpaper(wallpaperThemeTab, file);
                      }
                      e.target.value = "";
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => wpFileRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload local image
                  </Button>
                  {activeWp.source === "upload" && (
                    <>
                      <span className="truncate text-xs text-muted-foreground">
                        {activeWp.uploadName || "Saved in IndexedDB"}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          onClearUploadedWallpaper(wallpaperThemeTab)
                        }
                      >
                        Remove
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {/* Dim & Blur Sliders */}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-muted-foreground">Dim overlay</span>
                    <span className="font-mono tabular-nums">
                      {activeWp.dim}%
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={80}
                    step={2}
                    value={[activeWp.dim]}
                    onValueChange={([dim]) =>
                      onUpdateWallpaper(wallpaperThemeTab, { dim })
                    }
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-muted-foreground">Blur</span>
                    <span className="font-mono tabular-nums">
                      {activeWp.blur}px
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={20}
                    step={1}
                    value={[activeWp.blur]}
                    onValueChange={([blur]) =>
                      onUpdateWallpaper(wallpaperThemeTab, { blur })
                    }
                  />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Shortcuts */}
          <TabsContent
            value="shortcuts"
            className="ms-scroll flex flex-1 flex-col gap-2.5 overflow-y-auto px-6 py-5"
          >
            <p className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
              <Keyboard className="h-3.5 w-3.5" />
              Click any binding, then press your preferred key combination.
            </p>
            {SHORTCUT_LABELS.map(({ key, label }) => {
              const isRecording = recordingKey === key;
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-4 rounded-inner bg-muted px-4 py-2.5 shadow-[0_0_0_1px_var(--border)]"
                >
                  <span className="text-sm">{label}</span>
                  <button
                    type="button"
                    onClick={() => setRecordingKey(isRecording ? null : key)}
                    onKeyDown={(e) => {
                      if (!isRecording) return;
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.key === "Escape") {
                        setRecordingKey(null);
                        return;
                      }
                      const next = normalizeShortcutKey(e.nativeEvent);
                      if (
                        next &&
                        !["Ctrl", "Meta", "Alt", "Shift"].includes(next)
                      ) {
                        onUpdateShortcut(key, next);
                        setRecordingKey(null);
                      }
                    }}
                    className={cn(
                      "ms-btn min-w-[96px] rounded-chip px-3 py-1 font-mono text-xs font-medium",
                      isRecording
                        ? "bg-accent text-accent-foreground"
                        : "bg-surface-solid text-foreground shadow-[0_0_0_1px_var(--border-strong)]",
                    )}
                  >
                    {isRecording
                      ? "Press key..."
                      : displayShortcut(settings.shortcuts[key])}
                  </button>
                </div>
              );
            })}
          </TabsContent>

          {/* Data & Backup */}
          <TabsContent
            value="data"
            className="ms-scroll flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5"
          >
            <div className="rounded-inner bg-muted p-4 shadow-[0_0_0_1px_var(--border)]">
              <p className="text-sm font-medium">Export backup JSON</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Includes settings, engines, presets, notes, bookmarks, and
                history.
              </p>
              <Button size="sm" className="mt-3" onClick={onExportJson}>
                <Download className="h-3.5 w-3.5" />
                Download JSON backup
              </Button>
            </div>

            <div className="rounded-inner bg-muted p-4 shadow-[0_0_0_1px_var(--border)]">
              <p className="text-sm font-medium">Import backup JSON</p>
              <div className="mt-2 flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setImportMode("merge")}
                  className={cn(
                    "ms-btn rounded-chip px-2.5 py-1",
                    importMode === "merge"
                      ? "bg-accent text-accent-foreground"
                      : "bg-surface-solid text-muted-foreground",
                  )}
                >
                  Merge
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode("replace")}
                  className={cn(
                    "ms-btn rounded-chip px-2.5 py-1",
                    importMode === "replace"
                      ? "bg-accent text-accent-foreground"
                      : "bg-surface-solid text-muted-foreground",
                  )}
                >
                  Replace all
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  file.text().then((raw) => {
                    onImportJson(raw, importMode);
                  });
                  e.target.value = "";
                }}
              />
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                Choose JSON file
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <Button
                variant="secondary"
                size="sm"
                onClick={onClearFaviconCache}
              >
                <Monitor className="h-3.5 w-3.5" />
                Clear favicon cache
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  if (
                    window.confirm(
                      "Reset all MultiSearch data, notes, bookmarks, and wallpapers?",
                    )
                  ) {
                    onResetAllData();
                  }
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset all local data
              </Button>
              <span className="ml-auto flex items-center gap-1 text-[11px] text-subtle">
                <RotateCcw className="h-3 w-3" /> Local-first v2
              </span>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
