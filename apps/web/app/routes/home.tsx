import {
  BookOpen,
  CloudSun,
  Grid2x2,
  Moon,
  NotebookPen,
  Settings,
  Sun,
  Terminal,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AllEnginesDialog } from "@/components/AllEnginesDialog";
import { BrandMark } from "@/components/BrandMark";
import { CommandBar } from "@/components/CommandBar";
import { EngineEditorDialog } from "@/components/EngineEditorDialog";
import { EngineIcon } from "@/components/EngineIcon";
import { GuideDialog } from "@/components/GuideDialog";
import { SettingsDialog } from "@/components/SettingsDialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { WallpaperBackdrop } from "@/components/WallpaperBackdrop";
import { WorkspaceDrawer } from "@/components/WorkspaceDrawer";
import { useMultiSearch } from "@/hooks/useMultiSearch";
import { resolveEffectiveAccent } from "@/lib/brand";
import type { CommandAction, SettingsTab, WorkspaceTab } from "@/lib/commands";
import {
  fetchAndCacheQuote,
  parseCustomQuotes,
  pickQuoteOnLoad,
  type QuoteItem,
} from "@/lib/quotes";
import type { SearchEngine } from "@/lib/types";
import { displayShortcut, matchesShortcut } from "@/lib/utils";
import {
  buildWeatherClickUrl,
  fetchWidgetWeather,
  type WeatherSnapshot,
} from "@/lib/weather";
import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "MultiSearch" },
    {
      name: "description",
      content:
        "Fast, keyboard-first multi-engine search launcher with custom URL templates, fuzzy matching, quick notes, bookmarks, and history.",
    },
  ];
}

function useClock(enabled: boolean, showSeconds: boolean) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    if (!enabled) return;
    setNow(new Date());
    const intervalMs = showSeconds ? 1000 : 15000;
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [enabled, showSeconds]);

  return now;
}

export default function Home() {
  const ms = useMultiSearch();
  const inputRef = useRef<HTMLInputElement>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [rawInput, setRawInput] = useState("");
  const [multiPickerOpen, setMultiPickerOpen] = useState(false);

  const [allEnginesOpen, setAllEnginesOpen] = useState(false);
  const [allEnginesInitialQuery, setAllEnginesInitialQuery] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEngine, setEditingEngine] = useState<SearchEngine | null>(null);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>("notes");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("appearance");
  const [guideOpen, setGuideOpen] = useState(false);
  const [zenSearchOpen, setZenSearchOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeQuote, setActiveQuote] = useState<QuoteItem | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [blockedTargets, setBlockedTargets] = useState<
    { label: string; url: string }[]
  >([]);

  const handleRunCommand = (action: CommandAction) => {
    switch (action.type) {
      case "open-settings":
        setSettingsTab(action.tab);
        setSettingsOpen(true);
        return;
      case "set-theme":
        ms.setTheme(action.theme);
        toast(
          `Theme: ${action.theme[0].toUpperCase()}${action.theme.slice(1)}`,
        );
        return;
      case "cycle-theme":
        ms.cycleTheme();
        return;
      case "set-accent":
        ms.updateSettings({ accentColor: action.hex });
        toast(`Accent: ${action.label}`);
        return;
      case "set-radius":
        ms.updateSettings({ borderRadius: action.px });
        toast(`Corner radius: ${action.label} (${action.px}px)`);
        return;
      case "set-quote-source": {
        ms.updateSettings({ quoteSource: action.source, showQuote: true });
        const next = pickQuoteOnLoad(
          action.source,
          parseCustomQuotes(ms.settings.zenCustomQuote),
          activeQuote?.text,
        );
        setActiveQuote(next);
        toast(
          `Quotes: ${action.source === "naval" ? "Only Naval Ravikant" : action.source === "custom" ? "Custom list" : "Mixed"}`,
        );
        return;
      }
      case "next-quote": {
        if (!ms.settings.showQuote && !ms.settings.zenMode) {
          ms.updateSettings({ showQuote: true });
        }
        const next = pickQuoteOnLoad(
          ms.settings.quoteSource,
          parseCustomQuotes(ms.settings.zenCustomQuote),
          activeQuote?.text,
        );
        setActiveQuote(next);
        toast("Showing a new quote");
        return;
      }
      case "open-guide":
        setGuideOpen(true);
        return;
      case "set-wallpaper":
        ms.updateWallpaper(action.theme, {
          source: "preset",
          value: action.presetId,
          unsplashCredit: undefined,
        });
        toast(`Wallpaper: ${action.label}`);
        return;
      case "set-custom-wallpaper":
        ms.updateWallpaper(action.theme, {
          source: "custom",
          value: action.customId,
          unsplashCredit: undefined,
        });
        toast(`Wallpaper: ${action.label}`);
        return;
      case "load-unsplash":
        void ms.loadUnsplashWallpaper(action.theme, action.category);
        return;
      case "open-all-engines":
        setAllEnginesInitialQuery("");
        setAllEnginesOpen(true);
        return;
      case "new-engine":
        setEditingEngine(null);
        setEditorOpen(true);
        return;
      case "open-workspace":
        setWorkspaceTab(action.tab);
        setWorkspaceOpen(true);
        return;
      case "toggle-setting": {
        const nextVal = !ms.settings[action.key];
        ms.updateSettings({ [action.key]: nextVal });
        if (action.key === "zenMode") {
          setZenSearchOpen(false);
          if (nextVal) {
            setRawInput("");
            setSelectedIds([]);
            inputRef.current?.blur();
          }
        }
        toast(`${action.label}: ${nextVal ? "On" : "Off"}`);
        return;
      }
      case "export-json":
        ms.exportDataJson();
        return;
      case "clear-history":
        ms.clearHistory();
        return;
      case "clear-favicons":
        void ms.clearFaviconCache();
        return;
    }
  };

  const clockNeeded =
    ms.settings.showClock ||
    (ms.settings.zenMode &&
      (ms.settings.zenShowClock || ms.settings.zenShowDate));
  const now = useClock(clockNeeded, ms.settings.showSeconds);

  // Pick a fresh quote on every client load (and fetch/cache a new API quote for 7 days in mixed mode)
  useEffect(() => {
    if (!ms.hydrated) return;
    const customList = parseCustomQuotes(ms.settings.zenCustomQuote);
    setActiveQuote((prev) =>
      pickQuoteOnLoad(ms.settings.quoteSource, customList, prev?.text),
    );
    if (ms.settings.quoteSource === "mixed") {
      void fetchAndCacheQuote();
    }
  }, [ms.hydrated, ms.settings.quoteSource, ms.settings.zenCustomQuote]);

  // Minimal configurable Weather Widget (city name or lat, lon)
  useEffect(() => {
    if (!ms.hydrated || !ms.settings.showWeatherWidget) {
      setWeather(null);
      return;
    }
    const loc = ms.settings.weatherLocation?.trim();
    if (!loc) return;
    const controller = new AbortController();
    void fetchWidgetWeather(loc, controller.signal)
      .then((snap) => {
        if (!controller.signal.aborted && snap) setWeather(snap);
      })
      .catch(() => {
        // Silently keep last weather snapshot if offline
      });
    return () => controller.abort();
  }, [ms.hydrated, ms.settings.showWeatherWidget, ms.settings.weatherLocation]);

  const pinnedEngines = useMemo(
    () => ms.engines.filter((e) => e.pinned).slice(0, 8),
    [ms.engines],
  );

  const focusCommandBar = () => {
    const el = inputRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.select();
  };

  const applyDraft = (engineIds: string[], query: string) => {
    setSelectedIds(Array.from(new Set(engineIds)));
    setRawInput(query);
    setMultiPickerOpen(false);
    window.setTimeout(() => focusCommandBar(), 20);
  };

  // Focus the command bar reliably as soon as Zen search overlay mounts
  useEffect(() => {
    if (!zenSearchOpen) return;
    const raf = window.requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      const end = el.value.length;
      el.setSelectionRange(end, end);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [zenSearchOpen]);

  const { sharedDraft, engines, clearSharedDraft, settings, cycleTheme } = ms;

  // Hydrate command bar from shareable URL query (?e=...&q=...)
  useEffect(() => {
    if (!sharedDraft) return;
    const resolvedIds = sharedDraft.engineIds
      .map(
        (id) =>
          engines.find(
            (e) => e.id === id || e.shortcut.toLowerCase() === id.toLowerCase(),
          )?.id,
      )
      .filter((id): id is string => Boolean(id));
    setSelectedIds(Array.from(new Set(resolvedIds)));
    setRawInput(sharedDraft.query);
    clearSharedDraft();
    window.setTimeout(() => focusCommandBar(), 60);
  }, [sharedDraft, engines, clearSharedDraft]);

  // Capture-phase global shortcuts so "/" and Ctrl+K / Cmd+K always focus the bar
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      const anyDialogOpen =
        allEnginesOpen ||
        editorOpen ||
        workspaceOpen ||
        settingsOpen ||
        guideOpen;

      const sc = settings.shortcuts;

      // Always intercept Ctrl+K / Cmd+K in capture phase (prevents browser omnibox hijack)
      const isCtrlOrCmdK =
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === "k";

      if (isCtrlOrCmdK || matchesShortcut(event, sc.focusSearchAlt)) {
        event.preventDefault();
        event.stopPropagation();
        if (!anyDialogOpen) {
          if (settings.zenMode && !zenSearchOpen) {
            setZenSearchOpen(true);
            window.setTimeout(() => focusCommandBar(), 20);
          } else {
            focusCommandBar();
          }
        }
        return;
      }

      // "/" focuses search bar whenever not typing inside another text input
      if (
        (event.key === "/" &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.altKey) ||
        matchesShortcut(event, sc.focusSearch)
      ) {
        if (!inInput && !anyDialogOpen) {
          event.preventDefault();
          if (settings.zenMode && !zenSearchOpen) {
            setZenSearchOpen(true);
            window.setTimeout(() => focusCommandBar(), 20);
          } else {
            focusCommandBar();
          }
        }
        return;
      }

      // Zen Mode: typing ANY printable key wakes the search bar AND never drops rapid follow-up keys!
      if (
        settings.zenMode &&
        !inInput &&
        !anyDialogOpen &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        event.key.length === 1 &&
        (zenSearchOpen || event.key !== " ")
      ) {
        event.preventDefault();
        const ch = event.key;
        if (!zenSearchOpen) {
          setZenSearchOpen(true);
          setRawInput(ch);
        } else {
          setRawInput((prev) => prev + ch);
        }
        window.requestAnimationFrame(() => {
          const el = inputRef.current;
          if (!el) return;
          el.focus({ preventScroll: true });
          const end = el.value.length;
          el.setSelectionRange(end, end);
        });
        return;
      }

      if (matchesShortcut(event, sc.toggleMultiPicker) && !anyDialogOpen) {
        event.preventDefault();
        setMultiPickerOpen((prev) => !prev);
        focusCommandBar();
        return;
      }

      if (matchesShortcut(event, sc.openAllEngines)) {
        event.preventDefault();
        setAllEnginesInitialQuery("");
        setAllEnginesOpen((prev) => !prev);
        return;
      }

      if (matchesShortcut(event, sc.openWorkspace)) {
        event.preventDefault();
        setWorkspaceOpen((prev) => !prev);
        return;
      }

      if (matchesShortcut(event, sc.openSettings)) {
        event.preventDefault();
        setSettingsOpen((prev) => !prev);
        return;
      }

      if (matchesShortcut(event, sc.cycleTheme)) {
        event.preventDefault();
        cycleTheme();
      }
    };

    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [
    settings.shortcuts,
    cycleTheme,
    allEnginesOpen,
    editorOpen,
    workspaceOpen,
    settingsOpen,
    guideOpen,
    settings.zenMode,
    zenSearchOpen,
  ]);

  const theme = ms.settings.theme;
  const effectiveAccent = resolveEffectiveAccent(
    theme,
    ms.settings.accentColor,
  );
  const activeWallpaper = ms.settings.wallpapers[theme];
  const zenResting = ms.settings.zenMode && !zenSearchOpen;
  const ThemeIcon =
    theme === "light" ? Sun : theme === "terminal" ? Terminal : Moon;

  const formattedTime = now
    ? now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        ...(ms.settings.showSeconds ? { second: "2-digit" } : {}),
      })
    : "";
  const formattedDate = now
    ? now.toLocaleDateString([], {
        weekday: "short",
        month: "short",
        day: "numeric",
      })
    : "";
  const zenFullDate = now
    ? now.toLocaleDateString([], {
        weekday: "long",
        month: "long",
        day: "numeric",
      })
    : "";
  const zenGreeting = (() => {
    const h = now ? now.getHours() : new Date().getHours();
    if (h < 5) return "Good night";
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    if (h < 22) return "Good evening";
    return "Good night";
  })();

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip text-foreground">
      <WallpaperBackdrop
        theme={theme}
        wallpaper={activeWallpaper}
        customWallpapers={ms.settings.customWallpapers}
        uploadUrl={ms.uploadUrls[theme]}
      />

      {/* Ultra-quiet top chrome: subtle clock left, icon tools right */}
      <header
        className={
          zenResting
            ? "relative z-20 flex items-center justify-between px-4 py-3.5 opacity-0 transition-opacity duration-300 hover:opacity-100 focus-within:opacity-100 sm:px-7"
            : "relative z-20 flex items-center justify-between px-4 py-3.5 transition-opacity duration-300 sm:px-7"
        }
      >
        <div className="flex min-h-[20px] items-center gap-3">
          {!zenResting && ms.settings.showClock && now && (
            <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground tabular-nums select-none">
              <span className={theme === "terminal" ? "text-accent" : ""}>
                {formattedTime}
              </span>
              <span className="opacity-40">·</span>
              <span className="hidden sm:inline">{formattedDate}</span>
            </span>
          )}
          {!zenResting && ms.settings.showWeatherWidget && weather && (
            <a
              href={buildWeatherClickUrl(
                ms.settings.weatherClickTarget,
                weather.location || ms.settings.weatherLocation,
                ms.settings.weatherCustomUrl,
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
                onClick={() => setGuideOpen(true)}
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
                onClick={() => {
                  setAllEnginesInitialQuery("");
                  setAllEnginesOpen(true);
                }}
                aria-label="Browse all engines"
                className="ms-btn flex h-10 items-center gap-2 rounded-inner px-3 text-xs font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground"
              >
                <Grid2x2 className="h-4 w-4" />
                <span className="hidden sm:inline">Engines</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>
              All engines (
              {displayShortcut(ms.settings.shortcuts.openAllEngines)})
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setWorkspaceOpen(true)}
                aria-label="Open notes, bookmarks, and history"
                className="ms-btn relative flex h-10 w-10 items-center justify-center rounded-inner text-muted-foreground hover:bg-surface-hover hover:text-foreground"
              >
                <NotebookPen className="h-4 w-4" />
                {ms.notes.length > 0 && (
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent>
              Notes &amp; saved (
              {displayShortcut(ms.settings.shortcuts.openWorkspace)})
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={ms.cycleTheme}
                aria-label={`Switch theme (current: ${theme})`}
                className="ms-btn flex h-10 w-10 items-center justify-center rounded-inner text-muted-foreground hover:bg-surface-hover hover:text-foreground"
              >
                <ThemeIcon className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent>
              Theme: {theme} (
              {displayShortcut(ms.settings.shortcuts.cycleTheme)})
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings"
                className="ms-btn flex h-10 w-10 items-center justify-center rounded-inner text-muted-foreground hover:bg-surface-hover hover:text-foreground"
              >
                <Settings className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent>
              Settings ({displayShortcut(ms.settings.shortcuts.openSettings)})
            </TooltipContent>
          </Tooltip>
        </nav>
      </header>

      {/* Center Stage: Zen resting view OR MultiSearch Hero + Command Bar */}
      <main
        className={
          zenResting
            ? "relative z-10 flex flex-1 flex-col items-center justify-between px-6 pb-14 pt-[8vh] text-center sm:pb-16 sm:pt-[11vh]"
            : "relative z-10 flex flex-1 flex-col items-center px-4 pb-20 pt-[14vh] sm:pt-[18vh]"
        }
      >
        <AnimatePresence initial={false}>
          {zenResting ? (
            <motion.div
              key="zen-stage"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
              className="flex w-full max-w-4xl flex-1 flex-col items-center justify-between gap-12 select-none"
            >
              {/* Top calm group: monumental airy time + full date */}
              <div className="flex flex-col items-center gap-3">
                {ms.settings.zenShowClock && now && (
                  <div
                    className={
                      theme === "terminal"
                        ? "font-mono text-6xl font-light tracking-tight text-accent tabular-nums sm:text-[clamp(4.5rem,11vw,8.5rem)] sm:leading-none"
                        : "text-6xl font-light tracking-[-0.04em] text-foreground tabular-nums sm:text-[clamp(4.75rem,12vw,9rem)] sm:leading-none"
                    }
                    style={{
                      textShadow:
                        theme === "light"
                          ? "0 2px 24px rgba(255,255,255,0.45)"
                          : "0 6px 34px rgba(0,0,0,0.42)",
                    }}
                  >
                    {formattedTime}
                  </div>
                )}
                {ms.settings.zenShowDate && now && (
                  <p
                    className="text-sm font-normal tracking-[0.06em] text-foreground/80 sm:text-base"
                    style={{
                      textShadow:
                        theme === "light"
                          ? "0 1px 12px rgba(255,255,255,0.5)"
                          : "0 2px 14px rgba(0,0,0,0.5)",
                    }}
                  >
                    {zenFullDate}
                  </p>
                )}
              </div>

              {/* Bottom editorial group: greeting, compact weather summary, and quiet quote */}
              <div className="flex max-w-xl flex-col items-center gap-2.5">
                {ms.settings.zenShowGreeting && (
                  <p
                    className={
                      theme === "terminal"
                        ? "font-mono text-2xl font-normal tracking-tight text-accent sm:text-4xl"
                        : "text-2xl font-medium tracking-[-0.02em] text-foreground sm:text-4xl"
                    }
                    style={{
                      textShadow:
                        theme === "light"
                          ? "0 1px 16px rgba(255,255,255,0.45)"
                          : "0 4px 22px rgba(0,0,0,0.45)",
                    }}
                  >
                    {zenGreeting}
                  </p>
                )}
                {ms.settings.showWeatherWidget && weather && (
                  <a
                    href={buildWeatherClickUrl(
                      ms.settings.weatherClickTarget,
                      weather.location || ms.settings.weatherLocation,
                      ms.settings.weatherCustomUrl,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Click for full forecast"
                    className="group flex flex-col items-center gap-2 transition-opacity hover:opacity-100"
                    style={{
                      textShadow:
                        theme === "light"
                          ? "0 1px 12px rgba(255,255,255,0.5)"
                          : "0 2px 16px rgba(0,0,0,0.5)",
                    }}
                  >
                    <span className="text-xs font-normal tracking-wide text-foreground/85 sm:text-sm">
                      {weather.condition} in {weather.location}. Currently{" "}
                      {weather.temperatureC}°.
                    </span>
                    <span className="inline-flex items-center gap-2 text-lg font-medium text-foreground tabular-nums sm:text-xl">
                      <CloudSun className="h-5 w-5 text-accent" />
                      <span>{weather.temperatureC}°</span>
                    </span>
                  </a>
                )}
                {ms.settings.zenShowQuote && activeQuote && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveQuote(
                        pickQuoteOnLoad(
                          ms.settings.quoteSource,
                          parseCustomQuotes(ms.settings.zenCustomQuote),
                          activeQuote.text,
                        ),
                      );
                    }}
                    title="Click for another quote"
                    className="mt-3 max-w-lg text-center opacity-80 transition-opacity hover:opacity-100"
                    style={{
                      textShadow:
                        theme === "light"
                          ? "0 1px 12px rgba(255,255,255,0.5)"
                          : "0 2px 14px rgba(0,0,0,0.5)",
                    }}
                  >
                    <p className="text-xs italic text-foreground/85 sm:text-sm">
                      “{activeQuote.text}”
                    </p>
                    {activeQuote.author && (
                      <span className="mt-0.5 block text-[11px] font-medium tracking-wide text-foreground/60">
                        - {activeQuote.author}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="search-stage"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
              className="flex w-full flex-col items-center"
            >
              {!ms.settings.zenMode && (
                <h1
                  className={
                    theme === "terminal"
                      ? "mb-7 select-none text-center font-mono text-4xl font-semibold tracking-tight text-accent sm:text-6xl"
                      : "mb-7 flex select-none items-center justify-center gap-3.5 text-center text-5xl font-bold tracking-[-0.04em] text-foreground sm:gap-4 sm:text-7xl"
                  }
                >
                  {theme === "terminal" ? (
                    <>
                      &gt; MULTISEARCH
                      <span className="ms-cursor" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <BrandMark
                        accent={effectiveAccent}
                        borderRadius={ms.settings.borderRadius}
                        size={46}
                        className="h-10 w-10 sm:h-13 sm:w-13"
                      />
                      <span>MultiSearch</span>
                    </>
                  )}
                </h1>
              )}

              <div className={ms.settings.zenMode ? "mt-8 w-full" : "w-full"}>
                <CommandBar
                  inputRef={inputRef}
                  selectedIds={selectedIds}
                  onSelectedIdsChange={setSelectedIds}
                  rawInput={rawInput}
                  onRawInputChange={setRawInput}
                  multiPickerOpen={multiPickerOpen}
                  onMultiPickerOpenChange={setMultiPickerOpen}
                  engines={ms.engines}
                  defaultEngine={ms.defaultEngine}
                  settings={ms.settings}
                  history={ms.history}
                  bookmarks={ms.bookmarks}
                  notes={ms.notes}
                  presets={ms.presets}
                  onRecordSearch={ms.recordSearch}
                  onAddNote={ms.addNote}
                  onAddBookmark={ms.addBookmark}
                  onSavePreset={ms.savePreset}
                  onOpenAllEngines={(q) => {
                    setAllEnginesInitialQuery(q);
                    setAllEnginesOpen(true);
                  }}
                  onRunCommand={handleRunCommand}
                  onPopupBlocked={setBlockedTargets}
                  onDropdownOpenChange={setDropdownOpen}
                  autoFocus={ms.settings.zenMode && zenSearchOpen}
                  onDismissZen={() => {
                    if (ms.settings.zenMode) setZenSearchOpen(false);
                  }}
                />
              </div>

              {/* Pinned Quick Dock (smoothly hides behind dropdown when options are open) */}
              {!ms.settings.zenMode &&
                ms.settings.showPinnedDock &&
                pinnedEngines.length > 0 && (
                  <div
                    aria-hidden={dropdownOpen}
                    className={
                      dropdownOpen
                        ? "pointer-events-none mt-7 flex max-w-[700px] flex-wrap items-center justify-center gap-2 opacity-0 transition-opacity duration-150"
                        : "mt-7 flex max-w-[700px] flex-wrap items-center justify-center gap-2 opacity-100 transition-opacity duration-150"
                    }
                  >
                    {pinnedEngines.map((engine) => (
                      <button
                        key={engine.id}
                        type="button"
                        onClick={() => applyDraft([engine.id], "")}
                        title={`Search on ${engine.name} (${engine.shortcut})`}
                        className="ms-surface ms-btn inline-flex h-9 items-center gap-2 rounded-inner px-3 text-xs font-medium text-foreground shadow-[0_6px_18px_-8px_rgba(0,0,0,0.45),0_0_0_1px_var(--border)] hover:shadow-[0_8px_22px_-8px_rgba(0,0,0,0.5),0_0_0_1px_var(--border-strong)]"
                      >
                        <EngineIcon
                          name={engine.name}
                          url={engine.url}
                          iconUrl={engine.iconUrl}
                          cacheLocally={ms.settings.cacheFaviconsLocally}
                          size="sm"
                        />
                        <span>{engine.name}</span>
                        <span className="font-mono text-[10px] text-subtle">
                          {engine.shortcut}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

              {/* Quiet quote in normal mode (click to cycle; hides cleanly behind dropdown) */}
              {!ms.settings.zenMode && ms.settings.showQuote && activeQuote && (
                <button
                  type="button"
                  aria-hidden={dropdownOpen}
                  onClick={() => {
                    setActiveQuote(
                      pickQuoteOnLoad(
                        ms.settings.quoteSource,
                        parseCustomQuotes(ms.settings.zenCustomQuote),
                        activeQuote.text,
                      ),
                    );
                  }}
                  title="Click for another quote"
                  className={
                    dropdownOpen
                      ? "pointer-events-none mt-8 max-w-lg text-center opacity-0 transition-opacity duration-150"
                      : "mt-8 max-w-lg text-center opacity-100 transition-opacity duration-150 hover:opacity-90"
                  }
                >
                  <p className="text-xs italic text-muted-foreground/85 sm:text-sm">
                    “{activeQuote.text}”
                  </p>
                  {activeQuote.author && (
                    <span className="mt-1 block text-[11px] font-medium tracking-wide text-subtle">
                      - {activeQuote.author}
                    </span>
                  )}
                </button>
              )}

              {/* Popup-blocker fallback banner */}
              <AnimatePresence>
                {blockedTargets.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="ms-surface-elevated ms-dropdown-shell mt-6 w-full max-w-[540px] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-accent">
                          Browser blocked {blockedTargets.length} extra tab
                          {blockedTargets.length === 1 ? "" : "s"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Allow pop-ups once for this site to open multi-engine
                          searches together, or click below:
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setBlockedTargets([])}
                        aria-label="Dismiss popup notice"
                        className="ms-btn flex h-7 w-7 items-center justify-center rounded-chip text-muted-foreground hover:bg-surface-hover"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {blockedTargets.map((target) => (
                        <a
                          key={target.url}
                          href={target.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ms-btn inline-flex items-center gap-1.5 rounded-chip bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent hover:opacity-85"
                        >
                          Open {target.label}
                        </a>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom quiet shortcut hint / Terminal status line */}
      {!zenResting && (
        <footer className="relative z-10 flex items-center justify-between px-4 py-3 text-[11px] text-subtle sm:px-7">
          {theme === "terminal" ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-border pt-2 font-mono text-[11px] text-muted-foreground">
              <span>
                [THEME: TERMINAL] [ENGINES: {ms.engines.length}] [DEFAULT:{" "}
                {ms.defaultEngine.shortcut.toUpperCase()}]
              </span>
              <span>
                [{displayShortcut(ms.settings.shortcuts.focusSearch)}] FOCUS · [
                {displayShortcut(ms.settings.shortcuts.toggleMultiPicker)}]{" "}
                MULTI · [{displayShortcut(ms.settings.shortcuts.openAllEngines)}
                ] INDEX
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
                      {displayShortcut(ms.settings.shortcuts.focusSearch)}
                    </kbd>{" "}
                    or{" "}
                    <kbd className="ms-kbd">
                      {displayShortcut(ms.settings.shortcuts.focusSearchAlt)}
                    </kbd>{" "}
                    to search · <kbd className="ms-kbd">@</kbd> for all engines
                  </>
                )}
              </span>
              <span className="ml-auto flex items-center gap-3 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <BrandMark
                    accent={effectiveAccent}
                    borderRadius={ms.settings.borderRadius}
                    size={14}
                  />
                  {ms.engines.length} engines · local-first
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
      )}

      {/* Dialogs & Panels */}
      <AllEnginesDialog
        open={allEnginesOpen}
        onOpenChange={setAllEnginesOpen}
        engines={ms.engines}
        defaultEngineId={ms.settings.defaultEngineId}
        accentColor={effectiveAccent}
        borderRadius={ms.settings.borderRadius}
        cacheFaviconsLocally={ms.settings.cacheFaviconsLocally}
        initialQuery={allEnginesInitialQuery}
        onSetDefault={(id) => ms.updateSettings({ defaultEngineId: id })}
        onTogglePin={ms.togglePinEngine}
        onAddNew={() => {
          setEditingEngine(null);
          setEditorOpen(true);
        }}
        onEdit={(engine) => {
          setEditingEngine(engine);
          setEditorOpen(true);
        }}
        onDelete={ms.deleteEngine}
        onResetDefaults={ms.resetEngines}
        onApplyToBar={applyDraft}
        onRecordSearch={ms.recordSearch}
        onPopupBlocked={setBlockedTargets}
      />

      <EngineEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        editingEngine={editingEngine}
        onSave={ms.saveEngine}
      />

      <WorkspaceDrawer
        open={workspaceOpen}
        onOpenChange={setWorkspaceOpen}
        initialTab={workspaceTab}
        engines={ms.engines}
        notes={ms.notes}
        bookmarks={ms.bookmarks}
        history={ms.history}
        presets={ms.presets}
        cacheFaviconsLocally={ms.settings.cacheFaviconsLocally}
        onAddNote={ms.addNote}
        onTogglePinNote={ms.togglePinNote}
        onDeleteNote={ms.deleteNote}
        onAddBookmark={ms.addBookmark}
        onDeleteBookmark={ms.deleteBookmark}
        onDeleteHistory={ms.deleteHistoryItem}
        onClearHistory={ms.clearHistory}
        onDeletePreset={ms.deletePreset}
        onRunInBar={applyDraft}
      />

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        initialTab={settingsTab}
        settings={ms.settings}
        engines={ms.engines}
        onUpdateSettings={ms.updateSettings}
        onSetTheme={ms.setTheme}
        onUpdateWallpaper={ms.updateWallpaper}
        onUploadWallpaper={ms.uploadWallpaperFile}
        onClearUploadedWallpaper={ms.clearUploadedWallpaper}
        onSaveCustomWallpaper={ms.saveCustomWallpaper}
        onDeleteCustomWallpaper={ms.deleteCustomWallpaper}
        onLoadUnsplash={ms.loadUnsplashWallpaper}
        unsplashLoading={ms.unsplashLoading}
        onUpdateShortcut={ms.updateShortcut}
        onExportJson={ms.exportDataJson}
        onImportJson={ms.importDataJson}
        onClearFaviconCache={ms.clearFaviconCache}
        onResetAllData={ms.resetAllData}
      />

      <GuideDialog
        open={guideOpen}
        onOpenChange={setGuideOpen}
        accentColor={effectiveAccent}
        borderRadius={ms.settings.borderRadius}
        onTryExample={(example) => {
          setSelectedIds([]);
          setRawInput(example);
          if (ms.settings.zenMode) setZenSearchOpen(true);
          window.setTimeout(() => {
            const el = inputRef.current;
            if (!el) return;
            el.focus({ preventScroll: true });
            const end = el.value.length;
            el.setSelectionRange(end, end);
          }, 30);
        }}
      />
    </div>
  );
}
