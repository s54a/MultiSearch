import {
  BookOpen,
  CloudSun,
  Grid2x2,
  Moon,
  NotebookPen,
  Settings,
  Sun,
  Terminal,
} from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { AppSettings, ShortcutMap, ThemeId } from "@/lib/types";
import { displayShortcut } from "@/lib/utils";
import { buildWeatherClickUrl, type WeatherSnapshot } from "@/lib/weather";

export interface TopChromeProps {
  zenResting: boolean;
  theme: ThemeId;
  showClock: boolean;
  now: Date | null;
  formattedTime: string;
  formattedDate: string;
  showWeatherWidget: boolean;
  weather: WeatherSnapshot | null;
  weatherClickTarget: AppSettings["weatherClickTarget"];
  weatherLocation: string;
  weatherCustomUrl: string;
  notesCount: number;
  shortcuts: ShortcutMap;
  onOpenGuide: () => void;
  onOpenAllEngines: () => void;
  onOpenWorkspace: () => void;
  onCycleTheme: () => void;
  onOpenSettings: () => void;
}

export function TopChrome({
  zenResting,
  theme,
  showClock,
  now,
  formattedTime,
  formattedDate,
  showWeatherWidget,
  weather,
  weatherClickTarget,
  weatherLocation,
  weatherCustomUrl,
  notesCount,
  shortcuts,
  onOpenGuide,
  onOpenAllEngines,
  onOpenWorkspace,
  onCycleTheme,
  onOpenSettings,
}: TopChromeProps) {
  const ThemeIcon =
    theme === "light" ? Sun : theme === "terminal" ? Terminal : Moon;

  return (
    <header
      className={
        zenResting
          ? "relative z-20 flex items-center justify-between px-4 py-3.5 opacity-0 transition-opacity duration-300 focus-within:opacity-100 hover:opacity-100 sm:px-7"
          : "relative z-20 flex items-center justify-between px-4 py-3.5 transition-opacity duration-300 sm:px-7"
      }
    >
      <div className="flex min-h-5 items-center gap-3">
        {!zenResting && showClock && now && (
          <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground tabular-nums select-none">
            <span className={theme === "terminal" ? "text-accent" : ""}>
              {formattedTime}
            </span>
            <span className="opacity-40">·</span>
            <span className="hidden sm:inline">{formattedDate}</span>
          </span>
        )}
        {!zenResting && showWeatherWidget && weather && (
          <a
            href={buildWeatherClickUrl(
              weatherClickTarget,
              weather.location || weatherLocation,
              weatherCustomUrl,
            )}
            target="_blank"
            rel="noopener noreferrer"
            title={`${weather.location}: ${weather.condition}, feels like ${weather.feelsLikeC}°C, humidity ${weather.humidity}%, wind ${weather.windKmh} km/h. Click for forecast.`}
            className="ms-btn inline-flex items-center gap-1.5 rounded-chip bg-surface px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums shadow-[0_0_0_1px_var(--border)] select-none hover:bg-surface-hover hover:text-foreground"
          >
            <CloudSun className="h-3.5 w-3.5 text-accent" />
            <span className="text-foreground">{weather.temperatureC}°C</span>
            <span className="hidden sm:inline">{weather.location}</span>
          </a>
        )}
      </div>

      <nav className="flex items-center gap-1" aria-label="Primary actions">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onOpenGuide}
              aria-label="Open guide and glossary"
              className="ms-btn flex h-10 items-center gap-1.5 rounded-inner px-2.5 text-xs font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">Guide</span>
            </button>
          </TooltipTrigger>
          <TooltipContent>Guide &amp; glossary</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onOpenAllEngines}
              aria-label="Browse all engines"
              className="ms-btn flex h-10 items-center gap-2 rounded-inner px-3 text-xs font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <Grid2x2 className="h-4 w-4" />
              <span className="hidden sm:inline">Engines</span>
            </button>
          </TooltipTrigger>
          <TooltipContent>
            All engines ({displayShortcut(shortcuts.openAllEngines)})
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onOpenWorkspace}
              aria-label="Open notes, bookmarks, and history"
              className="ms-btn relative flex h-10 w-10 items-center justify-center rounded-inner text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <NotebookPen className="h-4 w-4" />
              {notesCount > 0 && (
                <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-accent" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent>
            Notes &amp; saved ({displayShortcut(shortcuts.openWorkspace)})
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onCycleTheme}
              aria-label={`Switch theme (current: ${theme})`}
              className="ms-btn flex h-10 w-10 items-center justify-center rounded-inner text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <ThemeIcon className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent>
            Theme: {theme} ({displayShortcut(shortcuts.cycleTheme)})
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open settings"
              className="ms-btn flex h-10 w-10 items-center justify-center rounded-inner text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <Settings className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent>
            Settings ({displayShortcut(shortcuts.openSettings)})
          </TooltipContent>
        </Tooltip>
      </nav>
    </header>
  );
}
