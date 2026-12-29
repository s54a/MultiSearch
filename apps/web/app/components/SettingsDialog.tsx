import {
  Download,
  Keyboard,
  Loader2,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Sun,
  Terminal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ACCENT_SWATCHES, normalizeHex } from "@/lib/accent";
import { resolveEffectiveAccent } from "@/lib/brand";
import type { SettingsTab } from "@/lib/commands";
import { RADIUS_PRESETS } from "@/lib/radius";
import { clampBorderRadius } from "@/lib/radius";
import type { QuoteSource } from "@/lib/quotes";
import type {
  AppSettings,
  SearchEngine,
  ShortcutMap,
  ThemeId,
  ThemeWallpaper,
} from "@/lib/types";
import { getEffectiveUnsplashKey } from "@/lib/unsplash";
import type { WeatherClickTarget } from "@/lib/weather";
import { cn, displayShortcut, normalizeShortcutKey } from "@/lib/utils";
import { UNSPLASH_CATEGORIES, WALLPAPER_PRESETS } from "@/lib/wallpapers";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Slider } from "./ui/slider";
import { Switch } from "./ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Textarea } from "./ui/textarea";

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
          <div className="shrink-0 border-b border-border px-6 py-3 md:w-[210px] md:border-b-0 md:border-r md:px-4 md:py-5">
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

          {/* General */}
          <TabsContent
            value="general"
            className="ms-scroll flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Default search engine</p>
                <p className="text-xs text-muted-foreground">
                  Used when you press Enter without selecting a site chip.
                </p>
              </div>
              <Select
                value={settings.defaultEngineId}
                onValueChange={(value) =>
                  onUpdateSettings({ defaultEngineId: value })
                }
              >
                <SelectTrigger
                  aria-label="Default search engine"
                  className="w-[180px]"
                >
                  <SelectValue placeholder="Choose engine" />
                </SelectTrigger>
                <SelectContent>
                  {searchableEngines.map((eng) => (
                    <SelectItem key={eng.id} value={eng.id}>
                      {eng.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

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
                <p className="text-sm font-medium">Show quote in normal mode</p>
                <p className="text-xs text-muted-foreground">
                  Quiet quote below the dock (click to cycle).
                </p>
              </div>
              <Switch
                checked={settings.showQuote}
                onCheckedChange={(checked) =>
                  onUpdateSettings({ showQuote: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-medium">Show time in seconds</p>
                <p className="text-xs text-muted-foreground">
                  Applies to both the top-bar clock and Zen mode clock.
                </p>
              </div>
              <Switch
                checked={settings.showSeconds}
                onCheckedChange={(checked) =>
                  onUpdateSettings({ showSeconds: checked })
                }
              />
            </div>

            <div className="rounded-inner border border-border bg-muted/40 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Zen Mode</p>
                  <p className="text-xs text-muted-foreground">
                    Hides MultiSearch text and the search bar until you type any
                    key, <code className="font-mono text-accent">/</code>, or{" "}
                    <code className="font-mono text-accent">Ctrl+K</code>.
                  </p>
                </div>
                <Switch
                  checked={settings.zenMode}
                  onCheckedChange={(checked) =>
                    onUpdateSettings({ zenMode: checked })
                  }
                />
              </div>

              <div className="mt-4 flex flex-col gap-3 border-t border-border pt-3">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-medium text-muted-foreground">
                    Show clock in Zen mode
                  </span>
                  <Switch
                    checked={settings.zenShowClock}
                    onCheckedChange={(checked) =>
                      onUpdateSettings({ zenShowClock: checked })
                    }
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-medium text-muted-foreground">
                    Show date in Zen mode
                  </span>
                  <Switch
                    checked={settings.zenShowDate}
                    onCheckedChange={(checked) =>
                      onUpdateSettings({ zenShowDate: checked })
                    }
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-medium text-muted-foreground">
                    Show greeting in Zen mode
                  </span>
                  <Switch
                    checked={settings.zenShowGreeting}
                    onCheckedChange={(checked) =>
                      onUpdateSettings({ zenShowGreeting: checked })
                    }
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-medium text-muted-foreground">
                    Show quote in Zen mode
                  </span>
                  <Switch
                    checked={settings.zenShowQuote}
                    onCheckedChange={(checked) =>
                      onUpdateSettings({ zenShowQuote: checked })
                    }
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-medium text-muted-foreground">
                    Quote source
                  </span>
                  <Select
                    value={settings.quoteSource}
                    onValueChange={(value) =>
                      onUpdateSettings({ quoteSource: value as QuoteSource })
                    }
                  >
                    <SelectTrigger
                      aria-label="Quote source"
                      className="h-8 w-[190px] text-xs"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mixed">
                        Mixed (API + Curated)
                      </SelectItem>
                      <SelectItem value="naval">Only Naval Ravikant</SelectItem>
                      <SelectItem value="custom">Custom quote list</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Textarea
                  rows={3}
                  value={settings.zenCustomQuote}
                  onChange={(e) =>
                    onUpdateSettings({ zenCustomQuote: e.target.value })
                  }
                  placeholder={
                    settings.quoteSource === "custom"
                      ? 'One quote per line, or JSON array: ["Quote 1", "Quote 2"]'
                      : "Optional custom quotes (switch source to Custom list to cycle)..."
                  }
                  className="text-xs"
                />
                <p className="text-[10px] text-subtle">
                  Live API quotes rotate on each page load and cache locally for
                  7 days before expiring.
                </p>
              </div>
            </div>

            {/* Weather Widget */}
            <div className="rounded-inner border border-border bg-muted/40 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">Weather Widget</p>
                  <p className="text-xs text-muted-foreground">
                    Shows current temperature quietly beside the clock (city
                    name or lat, lon).
                  </p>
                </div>
                <Switch
                  checked={settings.showWeatherWidget}
                  onCheckedChange={(checked) =>
                    onUpdateSettings({ showWeatherWidget: checked })
                  }
                />
              </div>
              {settings.showWeatherWidget && (
                <div className="mt-3 flex flex-col gap-2.5 border-t border-border pt-3">
                  <Input
                    value={settings.weatherLocation}
                    onChange={(e) =>
                      onUpdateSettings({ weatherLocation: e.target.value })
                    }
                    placeholder="City name or coordinates (e.g. Bengaluru or 12.97, 77.59)"
                    className="h-8 text-xs"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      On click, open
                    </span>
                    <Select
                      value={settings.weatherClickTarget}
                      onValueChange={(value) =>
                        onUpdateSettings({
                          weatherClickTarget: value as WeatherClickTarget,
                        })
                      }
                    >
                      <SelectTrigger
                        aria-label="Weather click destination"
                        className="h-8 w-[190px] text-xs"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="google">Google Weather</SelectItem>
                        <SelectItem value="accuweather">AccuWeather</SelectItem>
                        <SelectItem value="weather.com">Weather.com</SelectItem>
                        <SelectItem value="open-meteo">Open-Meteo</SelectItem>
                        <SelectItem value="custom">Custom URL</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {settings.weatherClickTarget === "custom" && (
                    <Input
                      value={settings.weatherCustomUrl}
                      onChange={(e) =>
                        onUpdateSettings({ weatherCustomUrl: e.target.value })
                      }
                      placeholder="https://wttr.in/%s or {location} template"
                      className="h-8 font-mono text-xs"
                    />
                  )}
                </div>
              )}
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
                      value={settings.accentColor ?? "#e6e2d8"}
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

            {/* Corner Radius (scales entire app + logo + favicon) */}
            <div className="border-t border-border pt-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Corner Radius
                  </p>
                  <p className="text-[11px] text-subtle">
                    Adjusts cards, search bar, logo mark, and tab favicon.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Input
                    type="number"
                    min={0}
                    max={20}
                    value={settings.borderRadius}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        onUpdateSettings({
                          borderRadius: clampBorderRadius(val),
                        });
                      }
                    }}
                    aria-label="Custom border radius in pixels"
                    className="h-8 w-16 text-center font-mono text-xs tabular-nums"
                  />
                  <span className="font-mono text-xs text-subtle">px</span>
                </div>
              </div>

              <div className="mb-3 grid grid-cols-4 gap-2">
                {RADIUS_PRESETS.map((preset) => {
                  const active = settings.borderRadius === preset.px;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ borderRadius: preset.px })
                      }
                      className={cn(
                        "ms-btn flex flex-col items-center gap-1.5 bg-muted px-2 py-2.5 text-center shadow-[0_0_0_1px_var(--border)]",
                        active &&
                          "bg-accent-soft shadow-[0_0_0_1.5px_var(--accent)]",
                      )}
                      style={{ borderRadius: `${preset.px}px` }}
                    >
                      <span
                        className="h-5 w-8 bg-foreground/15 shadow-[inset_0_0_0_1.5px_var(--border-strong)]"
                        style={{
                          borderRadius: `${Math.round(preset.px * 0.55)}px`,
                        }}
                      />
                      <span className="text-[11px] font-medium">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <Slider
                min={0}
                max={20}
                step={1}
                value={[settings.borderRadius]}
                onValueChange={([borderRadius]) =>
                  onUpdateSettings({ borderRadius })
                }
              />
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
              {/* Curated solid colors & gradients */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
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
                          unsplashCredit: undefined,
                        });
                        setUrlDraft("");
                      }}
                      className={cn(
                        "group relative overflow-hidden rounded-inner text-left shadow-[0_0_0_1px_var(--border)]",
                        isSelected && "shadow-[0_0_0_2px_var(--accent)]",
                      )}
                    >
                      <div
                        className="h-14 w-full bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
                        style={
                          preset.kind === "image"
                            ? { backgroundImage: `url(${preset.preview})` }
                            : { background: preset.preview }
                        }
                      />
                      <span className="flex items-center justify-between bg-surface-solid px-2 py-1 text-[10px] font-medium">
                        <span>{preset.label}</span>
                        <span className="text-[9px] uppercase text-subtle">
                          {preset.kind}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Saved custom colors & gradients */}
              {(settings.customWallpapers ?? []).length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Your custom colors &amp; gradients
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {settings.customWallpapers.map((cw) => {
                      const isSelected =
                        activeWp.source === "custom" &&
                        activeWp.value === cw.id;
                      return (
                        <div
                          key={cw.id}
                          className={cn(
                            "group relative overflow-hidden rounded-inner text-left shadow-[0_0_0_1px_var(--border)]",
                            isSelected && "shadow-[0_0_0_2px_var(--accent)]",
                          )}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateWallpaper(wallpaperThemeTab, {
                                source: "custom",
                                value: cw.id,
                                unsplashCredit: undefined,
                              })
                            }
                            className="block w-full text-left"
                          >
                            <div
                              className="h-12 w-full"
                              style={{ background: cw.value }}
                            />
                            <span className="block truncate bg-surface-solid px-2 py-1 text-[10px] font-medium">
                              {cw.label}
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${cw.label}`}
                            onClick={() => onDeleteCustomWallpaper(cw.id)}
                            className="ms-btn absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity hover:bg-black/80 group-hover:opacity-100"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Custom Solid / Gradient Builder */}
              <div className="mt-4 rounded-inner border border-border bg-muted/40 p-3.5">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold">
                    Create custom color or gradient
                  </p>
                  <div className="inline-flex rounded-chip bg-surface-solid p-0.5 shadow-[0_0_0_1px_var(--border)]">
                    {(["solid", "gradient"] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setCustomWpKind(k)}
                        className={cn(
                          "ms-btn rounded-[6px] px-2.5 py-0.5 text-[11px] font-medium capitalize",
                          customWpKind === k
                            ? "bg-accent text-accent-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  className="mb-3 h-10 w-full rounded-chip shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]"
                  style={{
                    background:
                      customWpKind === "solid"
                        ? customWpColorA
                        : `linear-gradient(${customWpAngle}deg, ${customWpColorA}, ${customWpColorB})`,
                  }}
                />

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-chip bg-surface-solid px-2 py-1 text-[11px] shadow-[0_0_0_1px_var(--border)]">
                    <input
                      type="color"
                      value={customWpColorA}
                      onChange={(e) => setCustomWpColorA(e.target.value)}
                      className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                    />
                    <span className="font-mono">{customWpColorA}</span>
                  </label>

                  {customWpKind === "gradient" && (
                    <>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-chip bg-surface-solid px-2 py-1 text-[11px] shadow-[0_0_0_1px_var(--border)]">
                        <input
                          type="color"
                          value={customWpColorB}
                          onChange={(e) => setCustomWpColorB(e.target.value)}
                          className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                        />
                        <span className="font-mono">{customWpColorB}</span>
                      </label>
                      <Select
                        value={String(customWpAngle)}
                        onValueChange={(v) => setCustomWpAngle(Number(v))}
                      >
                        <SelectTrigger
                          aria-label="Gradient angle"
                          className="h-7 w-[78px] bg-surface-solid px-2 font-mono text-[11px]"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[0, 45, 90, 120, 135, 160, 180, 225, 270, 315].map(
                            (deg) => (
                              <SelectItem key={deg} value={String(deg)}>
                                {deg}°
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                    </>
                  )}

                  <Input
                    value={customWpLabel}
                    onChange={(e) => setCustomWpLabel(e.target.value)}
                    placeholder="Name (e.g. Midnight Blue)"
                    className="h-7 min-w-[140px] flex-1 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const cssVal =
                        customWpKind === "solid"
                          ? customWpColorA
                          : `linear-gradient(${customWpAngle}deg, ${customWpColorA}, ${customWpColorB})`;
                      onSaveCustomWallpaper(
                        wallpaperThemeTab,
                        customWpLabel,
                        customWpKind,
                        cssVal,
                      );
                      setCustomWpLabel("");
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Save &amp; apply
                  </Button>
                </div>
              </div>

              {/* Unsplash API photo loader */}
              <div className="mt-4 rounded-inner border border-border bg-muted/40 p-3.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold">Unsplash Photos</p>
                  <label className="inline-flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span>Auto-refresh on reload</span>
                    <Switch
                      checked={settings.unsplashAutoRefresh}
                      onCheckedChange={(checked) =>
                        onUpdateSettings({ unsplashAutoRefresh: checked })
                      }
                    />
                  </label>
                </div>

                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {UNSPLASH_CATEGORIES.map((cat) => {
                    const active = unsplashCatDraft.toLowerCase() === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setUnsplashCatDraft(cat);
                          onUpdateSettings({ unsplashCategory: cat });
                        }}
                        className={cn(
                          "ms-btn rounded-chip px-2.5 py-1 text-[11px] font-medium capitalize shadow-[0_0_0_1px_var(--border)]",
                          active
                            ? "bg-accent text-accent-foreground"
                            : "bg-surface-solid text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <Input
                      value={unsplashCatDraft}
                      onChange={(e) => {
                        setUnsplashCatDraft(e.target.value);
                        onUpdateSettings({ unsplashCategory: e.target.value });
                      }}
                      placeholder="Category or keyword (e.g. cars, porsche, tokyo)..."
                      className="h-8 text-xs"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={unsplashLoading}
                      onClick={() =>
                        void onLoadUnsplash(
                          wallpaperThemeTab,
                          unsplashCatDraft,
                          unsplashKeyDraft,
                        )
                      }
                    >
                      {unsplashLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      Load photo
                    </Button>
                  </div>

                  <div className="flex gap-2">
                    <Input
                      type={showUnsplashKey ? "text" : "password"}
                      value={unsplashKeyDraft}
                      onChange={(e) => {
                        setUnsplashKeyDraft(e.target.value);
                        onUpdateSettings({ unsplashAccessKey: e.target.value });
                      }}
                      placeholder="Unsplash Access Key (stored locally in your browser)"
                      className="h-8 font-mono text-xs"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowUnsplashKey((v) => !v)}
                    >
                      {showUnsplashKey ? "Hide" : "Show"}
                    </Button>
                  </div>
                  {!getEffectiveUnsplashKey(unsplashKeyDraft) && (
                    <p className="text-[11px] text-subtle">
                      Paste your free Unsplash Access Key above to auto-load
                      photos by category.
                    </p>
                  )}
                </div>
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
