import { useEffect, useMemo, useState } from "react";

import { evaluateCalc } from "@/lib/calc";
import { buildBuiltinCommands, matchCommands } from "@/lib/commands";
import { matchEngines, matchText } from "@/lib/fuzzy";
import type {
  AppSettings,
  BookmarkItem,
  HistoryEntry,
  NoteItem,
  SavedPreset,
  SearchEngine,
} from "@/lib/types";
import {
  evaluateSyncUtility,
  matchAsyncUtility,
  runAsyncUtility,
  type UtilityResult,
} from "@/lib/utilities";
import { ensureAbsoluteUrl, isLikelyUrl } from "@/lib/utils";

import { buildModeDropdownItems } from "./dropdownItemBuilders";
import type { CommandBarMode, DropdownItem, PendingStep } from "./types";

interface UseDropdownItemsArgs {
  mode: CommandBarMode;
  pendingStep: PendingStep | null;
  selectedIds: string[];
  engines: SearchEngine[];
  rawInput: string;
  history: HistoryEntry[];
  bookmarks: BookmarkItem[];
  notes: NoteItem[];
  presets: SavedPreset[];
  settings: AppSettings;
}

export function useDropdownItems({
  mode,
  pendingStep,
  selectedIds,
  engines,
  rawInput,
  history,
  bookmarks,
  notes,
  presets,
  settings,
}: UseDropdownItemsArgs) {
  // Inline calculator result
  const calcResult = useMemo(() => {
    if (mode.type !== "search" || selectedIds.length > 0) return null;
    return evaluateCalc(rawInput);
  }, [mode.type, selectedIds.length, rawInput]);

  // Synchronous offline Raycast-style utilities (unit, clock, color, uuid, pass, unix, base64, case, date)
  const syncUtility = useMemo(() => {
    if (mode.type !== "search" || selectedIds.length > 0 || calcResult) {
      return null;
    }
    return evaluateSyncUtility(rawInput);
  }, [mode.type, selectedIds.length, calcResult, rawInput]);

  // Async live utilities (IP, currency, weather, dictionary) with clean debounce & abort
  const asyncQuery = useMemo(() => {
    if (
      mode.type !== "search" ||
      selectedIds.length > 0 ||
      calcResult ||
      syncUtility
    ) {
      return null;
    }
    return matchAsyncUtility(rawInput);
  }, [mode.type, selectedIds.length, calcResult, syncUtility, rawInput]);

  const [asyncState, setAsyncState] = useState<{
    cacheKey: string;
    result: UtilityResult | null;
    loading: boolean;
  } | null>(null);

  useEffect(() => {
    if (!asyncQuery) return;
    const controller = new AbortController();
    const { cacheKey } = asyncQuery;
    setAsyncState({ cacheKey, result: null, loading: true });

    const timer = window.setTimeout(() => {
      void runAsyncUtility(asyncQuery, controller.signal)
        .then((res) => {
          if (controller.signal.aborted) return;
          setAsyncState({ cacheKey, result: res, loading: false });
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setAsyncState({ cacheKey, result: null, loading: false });
        });
    }, 240);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [asyncQuery]);

  // Built-in quick actions (settings, themes, wallpapers, accents, toggles, etc.)
  const builtinCommands = useMemo(
    () => buildBuiltinCommands(settings),
    [settings],
  );

  // Build clean, tightly capped dropdown items
  const items = useMemo<DropdownItem[]>(() => {
    const cap = Math.max(4, Math.min(10, settings.maxDropdownResults || 6));
    const selectedSet = new Set(selectedIds);

    const modeItems = buildModeDropdownItems({
      mode,
      cap,
      selectedSet,
      engines,
      history,
      bookmarks,
      notes,
      pendingStep,
    });
    if (modeItems !== null) return modeItems;

    // 5. Standard search mode
    const list: DropdownItem[] = [];
    const trimmed = rawInput.trim();

    if (calcResult) {
      list.push({
        kind: "calc",
        id: "calc-result",
        expression: calcResult.expression,
        formatted: calcResult.formatted,
      });
    }

    if (syncUtility) {
      list.push({
        kind: "utility",
        id: `util-${syncUtility.kind}`,
        result: syncUtility,
      });
    } else if (asyncQuery) {
      const currentAsync =
        asyncState?.cacheKey === asyncQuery.cacheKey ? asyncState : null;
      if (currentAsync?.result) {
        list.push({
          kind: "utility",
          id: `async-${asyncQuery.cacheKey}`,
          result: currentAsync.result,
        });
      } else if (!currentAsync || currentAsync.loading) {
        list.push({
          kind: "utility-loading",
          id: `async-load-${asyncQuery.cacheKey}`,
          query: asyncQuery,
        });
      }
    }

    // If engines ARE already selected -> show scoped engine history FIRST!
    if (selectedIds.length > 0) {
      const scopedHistory = history
        .filter((h) => {
          if (!h.query) return false;
          const overlaps = h.engineIds.some((id) => selectedSet.has(id));
          if (!overlaps) return false;
          return trimmed ? matchText(trimmed, h.query) !== null : true;
        })
        .reduce<HistoryEntry[]>((acc, curr) => {
          if (
            !acc.some((a) => a.query.toLowerCase() === curr.query.toLowerCase())
          ) {
            acc.push(curr);
          }
          return acc;
        }, [])
        .slice(0, 4);

      for (const entry of scopedHistory) {
        list.push({
          kind: "history",
          id: `scoped-${entry.id}`,
          entry,
          label: entry.query,
        });
      }

      // Advanced 3-char mode: let short tokens suggest chaining another engine
      if (
        settings.advancedShortTokenMode &&
        trimmed.length > 0 &&
        trimmed.length <= 3 &&
        !/\s/.test(trimmed)
      ) {
        const chainHits = matchEngines(engines, trimmed, 3, selectedSet);
        for (const hit of chainHits) {
          list.push({
            kind: "engine",
            id: `chain-${hit.item.id}`,
            engine: hit.item,
            indices: hit.indices,
          });
        }
      }

      // Always offer quick "Search on selected engines" when query exists
      if (trimmed) {
        list.push({
          kind: "search-default",
          id: "exec-selected",
          query: trimmed,
        });
      }

      return list.slice(0, cap);
    }

    // No engines selected yet
    if (!trimmed) {
      // Show compact recent history + top fuzzy/pinned engines
      const recentPresets = presets.slice(0, 2);
      for (const preset of recentPresets) {
        list.push({ kind: "preset", id: `preset-${preset.id}`, preset });
      }
      const topEngines = matchEngines(
        engines,
        "",
        Math.max(3, cap - list.length - 1),
      );
      for (const hit of topEngines) {
        list.push({
          kind: "engine",
          id: `top-${hit.item.id}`,
          engine: hit.item,
          indices: [],
        });
      }
      return list.slice(0, cap);
    }

    // Direct URL detection
    if (isLikelyUrl(trimmed)) {
      list.push({
        kind: "direct-url",
        id: "direct-url",
        url: ensureAbsoluteUrl(trimmed),
      });
    }

    // Engine & built-in command matching (exact engine shortcuts always win!)
    const engineHits = matchEngines(engines, trimmed, Math.min(4, cap));
    const commandHits = matchCommands(
      builtinCommands,
      trimmed,
      Math.max(3, cap - 1),
    );
    const hasExactEngineShortcut =
      engineHits.length > 0 &&
      engineHits[0].item.shortcut.toLowerCase() === trimmed.toLowerCase();

    if (commandHits.length > 0 && !hasExactEngineShortcut) {
      // Reserve 1 slot for "Search ... on Google" so web search is always accessible
      const cmdLimit = Math.min(commandHits.length, Math.max(1, cap - 1));
      for (const hit of commandHits.slice(0, cmdLimit)) {
        list.push({
          kind: "command",
          id: hit.command.id,
          command: hit.command,
        });
      }
      if (list.length < cap - 1) {
        for (const hit of engineHits.slice(0, cap - 1 - list.length)) {
          list.push({
            kind: "engine",
            id: `eng-${hit.item.id}`,
            engine: hit.item,
            indices: hit.indices,
          });
        }
      }
      list.push({
        kind: "search-default",
        id: "search-default",
        query: trimmed,
      });
      return list.slice(0, cap);
    }

    // Engine fuzzy matches (e.g., "yb" -> YouTube, "v" -> YouTube Channel!)
    for (const hit of engineHits) {
      list.push({
        kind: "engine",
        id: `eng-${hit.item.id}`,
        engine: hit.item,
        indices: hit.indices,
      });
    }

    // Any secondary command hits
    for (const hit of commandHits) {
      if (list.length >= cap - 1) break;
      list.push({
        kind: "command",
        id: hit.command.id,
        command: hit.command,
      });
    }

    // Matching saved presets
    for (const preset of presets) {
      if (list.length >= cap) break;
      if (matchText(trimmed, preset.name) !== null) {
        list.push({ kind: "preset", id: `preset-${preset.id}`, preset });
      }
    }

    // Matching bookmarks (compact)
    for (const bm of bookmarks) {
      if (list.length >= cap) break;
      if (matchText(trimmed, bm.title) !== null) {
        list.push({ kind: "bookmark", id: `bm-${bm.id}`, bookmark: bm });
      }
    }

    // Matching recent history
    for (const h of history) {
      if (list.length >= cap) break;
      if (
        h.query &&
        matchText(trimmed, h.query) !== null &&
        !list.some((it) => it.kind === "history" && it.label === h.query)
      ) {
        list.push({
          kind: "history",
          id: `hist-${h.id}`,
          entry: h,
          label: h.query,
        });
      }
    }

    // Fallback default search action always available
    if (list.length < cap) {
      list.push({
        kind: "search-default",
        id: "search-default",
        query: trimmed,
      });
    }

    return list.slice(0, cap);
  }, [
    mode,
    pendingStep,
    selectedIds,
    engines,
    builtinCommands,
    rawInput,
    calcResult,
    syncUtility,
    asyncQuery,
    asyncState,
    history,
    bookmarks,
    notes,
    presets,
    settings.maxDropdownResults,
    settings.advancedShortTokenMode,
  ]);

  return { items, calcResult };
}
