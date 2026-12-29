import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";

import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import type { WallpaperBuilderProps } from "./types";

export function WallpaperBuilder({
  wallpaperThemeTab,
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
  onSaveCustomWallpaper,
}: WallpaperBuilderProps) {
  return (
    <div className="mt-4 rounded-inner border border-border bg-muted/40 p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold">Create custom color or gradient</p>
        <div className="inline-flex rounded-chip bg-surface-solid p-0.5 shadow-[0_0_0_1px_var(--border)]">
          {(["solid", "gradient"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onCustomWpKindChange(k)}
              className={cn(
                "ms-btn rounded-md px-2.5 py-0.5 text-[11px] font-medium capitalize",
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
            onChange={(e) => onCustomWpColorAChange(e.target.value)}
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
                onChange={(e) => onCustomWpColorBChange(e.target.value)}
                className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="font-mono">{customWpColorB}</span>
            </label>
            <Select
              value={String(customWpAngle)}
              onValueChange={(v) => onCustomWpAngleChange(Number(v))}
            >
              <SelectTrigger
                aria-label="Gradient angle"
                className="h-7 w-19.5 bg-surface-solid px-2 font-mono text-[11px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[0, 45, 90, 120, 135, 160, 180, 225, 270, 315].map((deg) => (
                  <SelectItem key={deg} value={String(deg)}>
                    {deg}°
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        )}

        <Input
          value={customWpLabel}
          onChange={(e) => onCustomWpLabelChange(e.target.value)}
          placeholder="Name (e.g. Midnight Blue)"
          className="h-7 min-w-35 flex-1 text-xs"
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
            onCustomWpLabelChange("");
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Save &amp; apply
        </Button>
      </div>
    </div>
  );
}
