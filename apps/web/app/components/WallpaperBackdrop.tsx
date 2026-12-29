import { useState } from "react";

import type { CustomWallpaper, ThemeId, ThemeWallpaper } from "@/lib/types";
import { cn } from "@/lib/utils";
import { findWallpaperPreset } from "@/lib/wallpapers";

interface WallpaperBackdropProps {
  theme: ThemeId;
  wallpaper: ThemeWallpaper;
  customWallpapers?: CustomWallpaper[];
  uploadUrl?: string;
}

export function WallpaperBackdrop({
  theme,
  wallpaper,
  customWallpapers = [],
  uploadUrl,
}: WallpaperBackdropProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  let backgroundImage: string | null = null;
  let backgroundCss: string | null = null;

  if (wallpaper.source === "upload" && uploadUrl) {
    backgroundImage = uploadUrl;
  } else if (
    (wallpaper.source === "url" || wallpaper.source === "unsplash") &&
    wallpaper.value.trim()
  ) {
    backgroundImage = wallpaper.value.trim();
  } else if (wallpaper.source === "custom") {
    const saved = customWallpapers.find((c) => c.id === wallpaper.value);
    backgroundCss = saved?.value ?? (wallpaper.value.trim() || null);
  } else {
    const preset = findWallpaperPreset(theme, wallpaper.value);
    if (preset?.kind === "image") {
      backgroundImage = preset.value;
    } else if (preset?.kind === "gradient" || preset?.kind === "solid") {
      backgroundCss = preset.value;
    }
  }

  // Fallback gradient keeps atmosphere crisp if no preset/upload found
  const fallbackGradient =
    theme === "light"
      ? "radial-gradient(ellipse 75% 55% at 15% 10%, rgba(15, 118, 110, 0.12), transparent 60%), linear-gradient(180deg, #f6f2ea 0%, #ebe5d8 100%)"
      : theme === "terminal"
        ? "radial-gradient(ellipse 65% 45% at 50% 42%, rgba(74, 222, 128, 0.12), transparent 65%), #040705"
        : "radial-gradient(ellipse 80% 55% at 50% -10%, rgba(56, 189, 248, 0.16), transparent 60%), linear-gradient(180deg, #0b0d11 0%, #090a0d 100%)";

  const dimAlpha = Math.max(0, Math.min(85, wallpaper.dim)) / 100;
  const blurPx = Math.max(0, Math.min(24, wallpaper.blur));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Base gradient layer */}
      <div
        className="absolute inset-0 transition-[background] duration-500"
        style={{ background: backgroundCss ?? fallbackGradient }}
      />

      {/* Image wallpaper layer (when selected or uploaded) */}
      {backgroundImage && failedSrc !== backgroundImage && (
        <img
          key={backgroundImage}
          src={backgroundImage}
          alt=""
          onError={() => setFailedSrc(backgroundImage)}
          className="absolute inset-0 h-full w-full scale-[1.03] object-cover transition-[opacity,filter] duration-500"
          style={{
            filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
          }}
        />
      )}

      {/* Dim overlay tuned per theme */}
      <div
        className="absolute inset-0 transition-[background-color] duration-300"
        style={{
          backgroundColor:
            theme === "light"
              ? `rgba(248, 245, 238, ${dimAlpha * 0.92})`
              : theme === "terminal"
                ? `rgba(3, 8, 5, ${Math.max(0.35, dimAlpha)})`
                : `rgba(8, 10, 14, ${dimAlpha})`,
        }}
      />

      {/* Subtle radial vignette for command-bar focus */}
      <div
        className="absolute inset-0"
        style={{
          background:
            theme === "light"
              ? "radial-gradient(circle at 50% 35%, transparent 25%, rgba(24,26,31,0.08) 100%)"
              : "radial-gradient(circle at 50% 35%, transparent 20%, rgba(0,0,0,0.45) 100%)",
        }}
      />

      {/* Texture overlay: grain on dark/light, phosphor dot matrix/scanlines on terminal */}
      <div
        className={cn(
          "absolute inset-0",
          theme === "terminal" ? "ms-terminal-overlay" : "ms-grain",
        )}
      />
    </div>
  );
}
