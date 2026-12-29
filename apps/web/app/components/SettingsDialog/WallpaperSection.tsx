import { Loader2, RefreshCw, Upload, X } from "lucide-react";
import { useRef } from "react";

import type { ThemeId } from "@/lib/types";
import { getEffectiveUnsplashKey } from "@/lib/unsplash";
import { cn } from "@/lib/utils";
import { UNSPLASH_CATEGORIES, WALLPAPER_PRESETS } from "@/lib/wallpapers";

import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Slider } from "../ui/slider";
import { Switch } from "../ui/switch";
import type { WallpaperSectionProps } from "./types";
import { WallpaperBuilder } from "./WallpaperBuilder";

export function WallpaperSection({
  settings,
  activeWp,
  wallpaperThemeTab,
  onWallpaperThemeTabChange,
  urlDraft,
  onUrlDraftChange,
  customWpKind,
  onCustomWpKindChange,
  customWpLabel,
  onCustomWpLabelChange,
  customWpColorA,
  onCustomWpColorAChange,
  customWpColorB,
  onCustomWpColorBChange,
  customWpAngle,
  onCustomWpAngleChange,
  unsplashCatDraft,
  onUnsplashCatDraftChange,
  unsplashKeyDraft,
  onUnsplashKeyDraftChange,
  showUnsplashKey,
  onToggleShowUnsplashKey,
  unsplashLoading,
  onUpdateSettings,
  onSetTheme,
  onUpdateWallpaper,
  onUploadWallpaper,
  onClearUploadedWallpaper,
  onSaveCustomWallpaper,
  onDeleteCustomWallpaper,
  onLoadUnsplash,
}: WallpaperSectionProps) {
  const wpFileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="border-t border-border pt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Wallpaper per theme
        </p>
        <div className="inline-flex rounded-chip bg-muted p-0.5 shadow-[0_0_0_1px_var(--border)]">
          {(["dark", "light", "terminal"] as ThemeId[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                onWallpaperThemeTabChange(t);
                onUrlDraftChange(
                  settings.wallpapers[t].source === "url"
                    ? settings.wallpapers[t].value
                    : "",
                );
              }}
              className={cn(
                "ms-btn rounded-md px-2.5 py-1 text-[11px] font-medium capitalize",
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
            <strong className="font-semibold text-foreground capitalize">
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
            activeWp.source === "preset" && activeWp.value === preset.id;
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
                onUrlDraftChange("");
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
                <span className="text-[9px] text-subtle uppercase">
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
          <p className="mb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Your custom colors &amp; gradients
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {settings.customWallpapers.map((cw) => {
              const isSelected =
                activeWp.source === "custom" && activeWp.value === cw.id;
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
                    className="ms-btn absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/80"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <WallpaperBuilder
        wallpaperThemeTab={wallpaperThemeTab}
        customWpKind={customWpKind}
        onCustomWpKindChange={onCustomWpKindChange}
        customWpLabel={customWpLabel}
        onCustomWpLabelChange={onCustomWpLabelChange}
        customWpColorA={customWpColorA}
        onCustomWpColorAChange={onCustomWpColorAChange}
        customWpColorB={customWpColorB}
        onCustomWpColorBChange={onCustomWpColorBChange}
        customWpAngle={customWpAngle}
        onCustomWpAngleChange={onCustomWpAngleChange}
        onSaveCustomWallpaper={onSaveCustomWallpaper}
      />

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
                  onUnsplashCatDraftChange(cat);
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
                onUnsplashCatDraftChange(e.target.value);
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
                onUnsplashKeyDraftChange(e.target.value);
                onUpdateSettings({ unsplashAccessKey: e.target.value });
              }}
              placeholder="Unsplash Access Key (stored locally in your browser)"
              className="h-8 font-mono text-xs"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onToggleShowUnsplashKey}
            >
              {showUnsplashKey ? "Hide" : "Show"}
            </Button>
          </div>
          {!getEffectiveUnsplashKey(unsplashKeyDraft) && (
            <p className="text-[11px] text-subtle">
              Paste your free Unsplash Access Key above to auto-load photos by
              category.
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
            onChange={(e) => onUrlDraftChange(e.target.value)}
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
                onClick={() => onClearUploadedWallpaper(wallpaperThemeTab)}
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
            <span className="font-mono tabular-nums">{activeWp.dim}%</span>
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
            <span className="font-mono tabular-nums">{activeWp.blur}px</span>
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
  );
}
