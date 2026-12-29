import { BrandMark } from "@/components/BrandMark";
import type { ShortcutMap, ThemeId, ThemeWallpaper } from "@/lib/types";
import { displayShortcut } from "@/lib/utils";

export interface StatusFooterProps {
  theme: ThemeId;
  enginesCount: number;
  defaultEngineShortcut: string;
  shortcuts: ShortcutMap;
  activeWallpaper: ThemeWallpaper;
  effectiveAccent: string;
  borderRadius: number;
}

export function StatusFooter({
  theme,
  enginesCount,
  defaultEngineShortcut,
  shortcuts,
  activeWallpaper,
  effectiveAccent,
  borderRadius,
}: StatusFooterProps) {
  return (
    <footer className="relative z-10 flex items-center justify-between px-4 py-3 text-[11px] text-subtle sm:px-7">
      {theme === "terminal" ? (
        <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-border pt-2 font-mono text-[11px] text-muted-foreground">
          <span>
            [THEME: TERMINAL] [ENGINES: {enginesCount}] [DEFAULT:{" "}
            {defaultEngineShortcut.toUpperCase()}]
          </span>
          <span>
            [{displayShortcut(shortcuts.focusSearch)}] FOCUS · [
            {displayShortcut(shortcuts.toggleMultiPicker)}] MULTI · [
            {displayShortcut(shortcuts.openAllEngines)}] INDEX
          </span>
        </div>
      ) : (
        <>
          <span className="hidden sm:inline">
            {activeWallpaper.source === "unsplash" &&
            activeWallpaper.unsplashCredit ? (
              <>
                Photo by{" "}
                <a
                  href={activeWallpaper.unsplashCredit.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  {activeWallpaper.unsplashCredit.name}
                </a>{" "}
                on{" "}
                <a
                  href={activeWallpaper.unsplashCredit.photoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  Unsplash
                </a>
              </>
            ) : (
              <>
                Press{" "}
                <kbd className="ms-kbd">
                  {displayShortcut(shortcuts.focusSearch)}
                </kbd>{" "}
                or{" "}
                <kbd className="ms-kbd">
                  {displayShortcut(shortcuts.focusSearchAlt)}
                </kbd>{" "}
                to search · <kbd className="ms-kbd">@</kbd> for all engines
              </>
            )}
          </span>
          <span className="ml-auto flex items-center gap-3 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <BrandMark
                accent={effectiveAccent}
                borderRadius={borderRadius}
                size={14}
              />
              {enginesCount} engines · local-first
            </span>
            <a
              href="https://github.com/s54a/MultiSearch"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              GitHub
            </a>
          </span>
        </>
      )}
    </footer>
  );
}
