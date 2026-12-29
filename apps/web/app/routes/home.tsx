import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

import { BrandMark } from "@/components/BrandMark";
import { CommandBar } from "@/components/CommandBar";
import {
  BlockedTabsBanner,
  type BlockedTarget,
  formatClockTime,
  formatFullDate,
  formatShortDate,
  getGreeting,
  HomeDialogs,
  PinnedDock,
  runHomeCommand,
  StatusFooter,
  TopChrome,
  useClock,
  useHomeShortcuts,
  useHomeWidgets,
  ZenView,
} from "@/components/home";
import { WallpaperBackdrop } from "@/components/WallpaperBackdrop";
import { useMultiSearch } from "@/hooks/useMultiSearch";
import { resolveEffectiveAccent } from "@/lib/brand";
import type { CommandAction, SettingsTab, WorkspaceTab } from "@/lib/commands";
import type { SearchEngine } from "@/lib/types";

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
  const [blockedTargets, setBlockedTargets] = useState<BlockedTarget[]>([]);

  const { activeQuote, setActiveQuote, weather, handleNextQuote } =
    useHomeWidgets({
      hydrated: ms.hydrated,
      quoteSource: ms.settings.quoteSource,
      zenCustomQuote: ms.settings.zenCustomQuote,
      showWeatherWidget: ms.settings.showWeatherWidget,
      weatherLocation: ms.settings.weatherLocation,
    });

  const handleRunCommand = (action: CommandAction) =>
    runHomeCommand(action, {
      settings: ms.settings,
      activeQuote,
      inputRef,
      setTheme: ms.setTheme,
      cycleTheme: ms.cycleTheme,
      updateSettings: ms.updateSettings,
      updateWallpaper: ms.updateWallpaper,
      loadUnsplashWallpaper: ms.loadUnsplashWallpaper,
      exportDataJson: ms.exportDataJson,
      clearHistory: ms.clearHistory,
      clearFaviconCache: ms.clearFaviconCache,
      setSettingsTab,
      setSettingsOpen,
      setActiveQuote,
      setGuideOpen,
      setAllEnginesInitialQuery,
      setAllEnginesOpen,
      setEditingEngine,
      setEditorOpen,
      setWorkspaceTab,
      setWorkspaceOpen,
      setZenSearchOpen,
      setRawInput,
      setSelectedIds,
    });

  const clockNeeded =
    ms.settings.showClock ||
    (ms.settings.zenMode &&
      (ms.settings.zenShowClock || ms.settings.zenShowDate));
  const now = useClock(clockNeeded, ms.settings.showSeconds);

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

  useHomeShortcuts({
    inputRef,
    shortcuts: settings.shortcuts,
    zenMode: settings.zenMode,
    zenSearchOpen,
    allEnginesOpen,
    editorOpen,
    workspaceOpen,
    settingsOpen,
    guideOpen,
    cycleTheme,
    setZenSearchOpen,
    setRawInput,
    setMultiPickerOpen,
    setAllEnginesInitialQuery,
    setAllEnginesOpen,
    setWorkspaceOpen,
    setSettingsOpen,
  });

  const theme = ms.settings.theme;
  const effectiveAccent = resolveEffectiveAccent(
    theme,
    ms.settings.accentColor,
  );
  const activeWallpaper = ms.settings.wallpapers[theme];
  const zenResting = ms.settings.zenMode && !zenSearchOpen;

  const formattedTime = formatClockTime(now, ms.settings.showSeconds);
  const formattedDate = formatShortDate(now);
  const zenFullDate = formatFullDate(now);
  const zenGreeting = getGreeting(now);

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip text-foreground">
      <WallpaperBackdrop
        theme={theme}
        wallpaper={activeWallpaper}
        customWallpapers={ms.settings.customWallpapers}
        uploadUrl={ms.uploadUrls[theme]}
      />

      <TopChrome
        zenResting={zenResting}
        theme={theme}
        showClock={ms.settings.showClock}
        now={now}
        formattedTime={formattedTime}
        formattedDate={formattedDate}
        showWeatherWidget={ms.settings.showWeatherWidget}
        weather={weather}
        weatherClickTarget={ms.settings.weatherClickTarget}
        weatherLocation={ms.settings.weatherLocation}
        weatherCustomUrl={ms.settings.weatherCustomUrl}
        notesCount={ms.notes.length}
        shortcuts={ms.settings.shortcuts}
        onOpenGuide={() => setGuideOpen(true)}
        onOpenAllEngines={() => {
          setAllEnginesInitialQuery("");
          setAllEnginesOpen(true);
        }}
        onOpenWorkspace={() => setWorkspaceOpen(true)}
        onCycleTheme={ms.cycleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Center Stage: Zen resting view OR MultiSearch Hero + Command Bar */}
      <main
        className={
          zenResting
            ? "relative z-10 flex flex-1 flex-col items-center justify-between px-6 pt-[8vh] pb-14 text-center sm:pt-[11vh] sm:pb-16"
            : "relative z-10 flex flex-1 flex-col items-center px-4 pt-[14vh] pb-20 sm:pt-[18vh]"
        }
      >
        <AnimatePresence initial={false}>
          {zenResting ? (
            <ZenView
              theme={theme}
              now={now}
              formattedTime={formattedTime}
              zenFullDate={zenFullDate}
              zenGreeting={zenGreeting}
              zenShowClock={ms.settings.zenShowClock}
              zenShowDate={ms.settings.zenShowDate}
              zenShowGreeting={ms.settings.zenShowGreeting}
              zenShowQuote={ms.settings.zenShowQuote}
              showWeatherWidget={ms.settings.showWeatherWidget}
              weather={weather}
              weatherClickTarget={ms.settings.weatherClickTarget}
              weatherLocation={ms.settings.weatherLocation}
              weatherCustomUrl={ms.settings.weatherCustomUrl}
              activeQuote={activeQuote}
              onNextQuote={handleNextQuote}
            />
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
                      ? "mb-7 text-center font-mono text-4xl font-semibold tracking-tight text-accent select-none sm:text-6xl"
                      : "mb-7 flex items-center justify-center gap-3.5 text-center text-5xl font-bold tracking-[-0.04em] text-foreground select-none sm:gap-4 sm:text-7xl"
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

              <PinnedDock
                zenMode={ms.settings.zenMode}
                showPinnedDock={ms.settings.showPinnedDock}
                pinnedEngines={pinnedEngines}
                cacheFaviconsLocally={ms.settings.cacheFaviconsLocally}
                dropdownOpen={dropdownOpen}
                onSelectEngine={(engineId) => applyDraft([engineId], "")}
                showQuote={ms.settings.showQuote}
                activeQuote={activeQuote}
                onNextQuote={handleNextQuote}
              />

              <BlockedTabsBanner
                blockedTargets={blockedTargets}
                onDismiss={() => setBlockedTargets([])}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {!zenResting && (
        <StatusFooter
          theme={theme}
          enginesCount={ms.engines.length}
          defaultEngineShortcut={ms.defaultEngine.shortcut}
          shortcuts={ms.settings.shortcuts}
          activeWallpaper={activeWallpaper}
          effectiveAccent={effectiveAccent}
          borderRadius={ms.settings.borderRadius}
        />
      )}

      <HomeDialogs
        ms={ms}
        effectiveAccent={effectiveAccent}
        inputRef={inputRef}
        allEnginesOpen={allEnginesOpen}
        setAllEnginesOpen={setAllEnginesOpen}
        allEnginesInitialQuery={allEnginesInitialQuery}
        editorOpen={editorOpen}
        setEditorOpen={setEditorOpen}
        editingEngine={editingEngine}
        setEditingEngine={setEditingEngine}
        workspaceOpen={workspaceOpen}
        setWorkspaceOpen={setWorkspaceOpen}
        workspaceTab={workspaceTab}
        settingsOpen={settingsOpen}
        setSettingsOpen={setSettingsOpen}
        settingsTab={settingsTab}
        guideOpen={guideOpen}
        setGuideOpen={setGuideOpen}
        setSelectedIds={setSelectedIds}
        setRawInput={setRawInput}
        setZenSearchOpen={setZenSearchOpen}
        setBlockedTargets={setBlockedTargets}
        applyDraft={applyDraft}
      />
    </div>
  );
}
