import { Moon, Sun, Terminal } from "lucide-react";

import { ACCENT_SWATCHES, normalizeHex } from "@/lib/accent";
import { clampBorderRadius, RADIUS_PRESETS } from "@/lib/radius";
import { cn } from "@/lib/utils";

import { Input } from "../ui/input";
import { Slider } from "../ui/slider";
import { TabsContent } from "../ui/tabs";
import type { AppearanceTabProps } from "./types";
import { WallpaperSection } from "./WallpaperSection";

export function AppearanceTab({
  hexDraft,
  onHexDraftChange,
  ...wallpaperProps
}: AppearanceTabProps) {
  const { settings, onUpdateSettings, onSetTheme, onWallpaperThemeTabChange } =
    wallpaperProps;

  return (
    <TabsContent
      value="appearance"
      className="ms-scroll flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5"
    >
      <div>
        <p className="mb-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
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
                  onWallpaperThemeTabChange(item.id);
                }}
                className={cn(
                  "ms-btn flex flex-col items-center gap-1.5 rounded-inner bg-muted px-3 py-3 text-center shadow-[0_0_0_1px_var(--border)]",
                  active && "bg-accent-soft shadow-[0_0_0_1.5px_var(--accent)]",
                )}
              >
                <Icon
                  className={cn(
                    "h-4.5 w-4.5",
                    active ? "text-accent" : "text-muted-foreground",
                  )}
                />
                <span className="text-xs font-semibold">{item.label}</span>
                <span className="text-[10px] text-subtle">{item.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Accent Color Picker */}
      <div className="border-t border-border pt-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Accent Color
          </p>
          {settings.accentColor && (
            <button
              type="button"
              onClick={() => {
                onUpdateSettings({ accentColor: undefined });
                onHexDraftChange("");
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
              settings.accentColor?.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                title={`${swatch.label} (${swatch.hex})`}
                aria-label={`Set accent color to ${swatch.label}`}
                onClick={() => {
                  onUpdateSettings({ accentColor: swatch.hex });
                  onHexDraftChange(swatch.hex);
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
                  onHexDraftChange(hex);
                }}
                className="h-12 w-12 cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
            <Input
              value={hexDraft}
              onChange={(e) => {
                const val = e.target.value;
                onHexDraftChange(val);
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
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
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
                onClick={() => onUpdateSettings({ borderRadius: preset.px })}
                className={cn(
                  "ms-btn flex flex-col items-center gap-1.5 bg-muted px-2 py-2.5 text-center shadow-[0_0_0_1px_var(--border)]",
                  active && "bg-accent-soft shadow-[0_0_0_1.5px_var(--accent)]",
                )}
                style={{ borderRadius: `${preset.px}px` }}
              >
                <span
                  className="h-5 w-8 bg-foreground/15 shadow-[inset_0_0_0_1.5px_var(--border-strong)]"
                  style={{
                    borderRadius: `${Math.round(preset.px * 0.55)}px`,
                  }}
                />
                <span className="text-[11px] font-medium">{preset.label}</span>
              </button>
            );
          })}
        </div>

        <Slider
          min={0}
          max={20}
          step={1}
          value={[settings.borderRadius]}
          onValueChange={([borderRadius]) => onUpdateSettings({ borderRadius })}
        />
      </div>

      <WallpaperSection {...wallpaperProps} />
    </TabsContent>
  );
}
