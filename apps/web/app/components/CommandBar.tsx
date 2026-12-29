import {
  ArrowLeftRight,
  ArrowUpRight,
  Binary,
  Bookmark,
  BookmarkPlus,
  BookOpen,
  Calculator,
  Calendar,
  Check,
  Clock,
  CloudSun,
  CornerDownLeft,
  Download,
  ExternalLink,
  Fingerprint,
  Globe,
  Grid2x2,
  Hash,
  Image as ImageIcon,
  Keyboard,
  KeyRound,
  Link2,
  Loader2,
  Monitor,
  Moon,
  Palette,
  PanelBottom,
  Plus,
  Search,
  Settings,
  Share2,
  Sparkles,
  StickyNote,
  Sun,
  Terminal,
  Trash2,
  Type,
  Upload,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type KeyboardEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { evaluateCalc } from "@/lib/calc";
import {
  type BuiltinCommand,
  buildBuiltinCommands,
  type CommandAction,
  type CommandIcon,
  matchCommands,
} from "@/lib/commands";
import { matchEngines, matchText } from "@/lib/fuzzy";
import { launchTargets } from "@/lib/launcher";
import { buildShareUrl } from "@/lib/storage";
import type {
  AppSettings,
  BookmarkItem,
  HistoryEntry,
  NoteItem,
  SavedPreset,
  SearchEngine,
} from "@/lib/types";
import { buildEngineUrl, parseQueryParams } from "@/lib/url-builder";
import {
  type AsyncUtilityQuery,
  evaluateSyncUtility,
  matchAsyncUtility,
  runAsyncUtility,
  type UtilityResult,
} from "@/lib/utilities";
import {
  cn,
  displayShortcut,
  ensureAbsoluteUrl,
  formatRelativeTime,
  isLikelyUrl,
} from "@/lib/utils";
import { EngineIcon } from "./EngineIcon";

export interface CommandBarProps {
  inputRef: React.RefObject<HTMLInputElement | null>;
  selectedIds: string[];
  onSelectedIdsChange: React.Dispatch<React.SetStateAction<string[]>>;
  rawInput: string;
  onRawInputChange: (value: string) => void;
  multiPickerOpen: boolean;
  onMultiPickerOpenChange: React.Dispatch<React.SetStateAction<boolean>>;
  engines: SearchEngine[];
  defaultEngine: SearchEngine;
  settings: AppSettings;
  history: HistoryEntry[];
  bookmarks: BookmarkItem[];
  notes: NoteItem[];
  presets: SavedPreset[];
  onRecordSearch: (query: string, engineIds: string[], urls: string[]) => void;
  onAddNote: (content: string) => void;
  onAddBookmark: (title: string, url: string) => void;
  onSavePreset: (
    name: string,
    engineIds: string[],
    query: string,
    paramOverrides?: Record<string, Record<string, string>>,
  ) => void;
  onOpenAllEngines: (currentQuery: string) => void;
  onRunCommand: (action: CommandAction) => void;
  onPopupBlocked: (blocked: { label: string; url: string }[]) => void;
  onDismissZen?: () => void;
  onDropdownOpenChange?: (open: boolean) => void;
  autoFocus?: boolean;
}

type DropdownItem =
  | { kind: "calc"; id: string; expression: string; formatted: string }
  | { kind: "utility"; id: string; result: UtilityResult }
  | { kind: "utility-loading"; id: string; query: AsyncUtilityQuery }
  | {
      kind: "param-option";
      id: string;
      engineId: string;
      paramKey: string;
      label: string;
      value: string;
    }
  | { kind: "command"; id: string; command: BuiltinCommand }
  | { kind: "engine"; id: string; engine: SearchEngine; indices: number[] }
  | { kind: "history"; id: string; entry: HistoryEntry; label: string }
  | { kind: "bookmark"; id: string; bookmark: BookmarkItem }
  | { kind: "save-bookmark"; id: string; url: string }
  | { kind: "note-action"; id: string; content: string }
  | { kind: "note"; id: string; note: NoteItem }
  | { kind: "preset"; id: string; preset: SavedPreset }
  | { kind: "direct-url"; id: string; url: string }
  | { kind: "search-default"; id: string; query: string };

function UtilityGlyph({ result }: { result: UtilityResult }) {
  if (result.kind === "color") {
    return (
      <span
        className="h-7 w-7 shrink-0 rounded-chip shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]"
        style={{ backgroundColor: result.swatch }}
      />
    );
  }
  const cls = "h-4 w-4";
  const icon = (() => {
    switch (result.kind) {
      case "unit":
      case "currency":
        return <ArrowLeftRight className={cls} />;
      case "clock":
        return <Clock className={cls} />;
      case "weather":
        return <CloudSun className={cls} />;
      case "ip":
        return <Globe className={cls} />;
      case "dictionary":
        return <BookOpen className={cls} />;
      case "uuid":
        return <Fingerprint className={cls} />;
      case "password":
        return <KeyRound className={cls} />;
      case "timestamp":
        return <Clock className={cls} />;
      case "base64":
        return <Binary className={cls} />;
      case "url":
        return <Link2 className={cls} />;
      case "case":
        return <Type className={cls} />;
      case "stats":
        return <Hash className={cls} />;
      case "date":
        return <Calendar className={cls} />;
    }
  })();
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-accent-soft text-accent">
      {icon}
    </span>
  );
}

function CommandGlyph({
  icon,
  swatchColor,
}: {
  icon: CommandIcon;
  swatchColor?: string;
}) {
  if (swatchColor) {
    return (
      <span
        className="h-4 w-4 rounded-full shadow-[0_0_0_1px_rgba(255,255,255,0.22)]"
        style={{ backgroundColor: swatchColor }}
      />
    );
  }
  const cls = "h-4 w-4";
  switch (icon) {
    case "settings":
      return <Settings className={cls} />;
    case "palette":
      return <Palette className={cls} />;
    case "moon":
      return <Moon className={cls} />;
    case "sun":
      return <Sun className={cls} />;
    case "terminal":
      return <Terminal className={cls} />;
    case "image":
      return <ImageIcon className={cls} />;
    case "keyboard":
      return <Keyboard className={cls} />;
    case "download":
      return <Download className={cls} />;
    case "upload":
      return <Upload className={cls} />;
    case "grid":
      return <Grid2x2 className={cls} />;
    case "plus":
      return <Plus className={cls} />;
    case "notes":
      return <StickyNote className={cls} />;
    case "bookmark":
      return <Bookmark className={cls} />;
    case "history":
      return <Clock className={cls} />;
    case "preset":
      return <Link2 className={cls} />;
    case "clock":
      return <Clock className={cls} />;
    case "dock":
      return <PanelBottom className={cls} />;
    case "external":
      return <ExternalLink className={cls} />;
    case "trash":
      return <Trash2 className={cls} />;
    case "sparkles":
      return <Sparkles className={cls} />;
    case "monitor":
      return <Monitor className={cls} />;
  }
}

function HighlightedText({
  text,
  indices,
}: {
  text: string;
  indices: number[];
}) {
  if (!indices || indices.length === 0) return <>{text}</>;
  const hit = new Set(indices);
  return (
    <>
      {text.split("").map((ch, idx) =>
        hit.has(idx) ? (
          <mark key={idx} className="bg-transparent font-semibold text-accent">
            {ch}
          </mark>
        ) : (
          <span key={idx}>{ch}</span>
        ),
      )}
    </>
  );
}

export function CommandBar({
  inputRef,
  selectedIds,
  onSelectedIdsChange: setSelectedIds,
  rawInput,
  onRawInputChange: setRawInput,
  multiPickerOpen,
  onMultiPickerOpenChange: setMultiPickerOpen,
  engines,
  defaultEngine,
  settings,
  history,
  bookmarks,
  notes,
  presets,
  onRecordSearch,
  onAddNote,
  onAddBookmark,
  onSavePreset,
  onOpenAllEngines,
  onRunCommand,
  onPopupBlocked,
  onDismissZen,
  onDropdownOpenChange,
  autoFocus = false,
}: CommandBarProps) {
  const [paramOverrides, setParamOverrides] = useState<
    Record<string, Record<string, string>>
  >({});
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [openParamKey, setOpenParamKey] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const selectedEngines = useMemo(
    () =>
      selectedIds
        .map((id) => engines.find((e) => e.id === id))
        .filter((e): e is SearchEngine => Boolean(e)),
    [selectedIds, engines],
  );

  // Detect any required step-by-step param (e.g. Google Translate target language!)
  const pendingStep = useMemo(() => {
    if (selectedEngines.length !== 1) return null;
    const engine = selectedEngines[0];
    const param = (engine.params ?? []).find(
      (p) =>
        p.requiredStep &&
        p.options &&
        p.options.length > 0 &&
        !paramOverrides[engine.id]?.[p.key],
    );
    if (!param) return null;
    return { engine, param };
  }, [selectedEngines, paramOverrides]);

  // Detect active inline mode
  const trigger = settings.multiEngineTrigger || "!";
  const mode = useMemo(() => {
    if (selectedIds.length === 0) {
      if (/^n\s/i.test(rawInput)) {
        return { type: "note" as const, text: rawInput.slice(2) };
      }
      if (/^b\s/i.test(rawInput)) {
        return { type: "bookmark" as const, text: rawInput.slice(2) };
      }
      if (/^h\s/i.test(rawInput)) {
        return { type: "history" as const, text: rawInput.slice(2) };
      }
    }

    // Check trailing trigger for multi-engine chaining (e.g. "!fl", "laptop !amz")
    const escaped = trigger.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const triggerMatch = rawInput.match(
      new RegExp(`(?:^|\\s)${escaped}([^\\s]*)$`),
    );
    if (triggerMatch) {
      return {
        type: "multi-trigger" as const,
        engineQuery: triggerMatch[1],
        prefixText: rawInput.slice(0, triggerMatch.index).trim(),
      };
    }

    if (multiPickerOpen) {
      return { type: "multi-picker" as const, engineQuery: rawInput.trim() };
    }

    if (pendingStep) {
      return { type: "param-step" as const, engineQuery: rawInput.trim() };
    }

    return { type: "search" as const, text: rawInput };
  }, [rawInput, selectedIds.length, trigger, multiPickerOpen, pendingStep]);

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
    const list: DropdownItem[] = [];
    const selectedSet = new Set(selectedIds);

    // 1. Note capture mode ("n ")
    if (mode.type === "note") {
      if (mode.text.trim()) {
        list.push({
          kind: "note-action",
          id: "note-save",
          content: mode.text.trim(),
        });
      }
      const filteredNotes = notes
        .filter((n) =>
          mode.text.trim()
            ? matchText(mode.text.trim(), n.content) !== null
            : true,
        )
        .slice(0, cap - list.length);
      for (const note of filteredNotes) {
        list.push({ kind: "note", id: `note-${note.id}`, note });
      }
      return list;
    }

    // 2. Bookmark mode ("b ")
    if (mode.type === "bookmark") {
      const q = mode.text.trim();
      if (q && isLikelyUrl(q)) {
        list.push({
          kind: "save-bookmark",
          id: "bm-save-url",
          url: ensureAbsoluteUrl(q),
        });
      }
      const matched = bookmarks
        .filter((bm) =>
          q
            ? matchText(q, bm.title) !== null || matchText(q, bm.url) !== null
            : true,
        )
        .slice(0, cap - list.length);
      for (const bm of matched) {
        list.push({ kind: "bookmark", id: `bm-${bm.id}`, bookmark: bm });
      }
      return list;
    }

    // 3. History mode ("h ")
    if (mode.type === "history") {
      const q = mode.text.trim();
      const matched = history
        .filter((h) => (q ? matchText(q, h.query) !== null : true))
        .slice(0, cap);
      for (const entry of matched) {
        list.push({
          kind: "history",
          id: `hist-${entry.id}`,
          entry,
          label: entry.query || entry.urls[0] || "Search",
        });
      }
      return list;
    }

    // 4. Multi-engine trigger mode (`!fl` or Alt+E picker)
    if (mode.type === "multi-trigger" || mode.type === "multi-picker") {
      const hits = matchEngines(engines, mode.engineQuery, cap, selectedSet);
      for (const hit of hits) {
        list.push({
          kind: "engine",
          id: `eng-${hit.item.id}`,
          engine: hit.item,
          indices: hit.indices,
        });
      }
      return list;
    }

    // 4b. Required step-by-step param picker (e.g. pick target language for Google Translate!)
    if (mode.type === "param-step" && pendingStep) {
      const q = mode.engineQuery.toLowerCase();
      const opts = pendingStep.param.options ?? [];
      const scored = opts
        .map((opt) => {
          if (!q) return { opt, score: 1 };
          const labelLower = opt.label.toLowerCase();
          const valLower = opt.value.toLowerCase();
          if (valLower === q || labelLower === q) return { opt, score: 260 };
          if (valLower.startsWith(q)) return { opt, score: 210 };
          if (labelLower.startsWith(q)) return { opt, score: 200 };
          if (opt.aliases?.some((a) => a.toLowerCase() === q)) {
            return { opt, score: 195 };
          }
          if (opt.aliases?.some((a) => a.toLowerCase().startsWith(q))) {
            return { opt, score: 170 };
          }
          const fuzzyScore = matchText(q, labelLower);
          if (fuzzyScore !== null) return { opt, score: fuzzyScore + 40 };
          if (
            opt.aliases?.some((a) => matchText(q, a.toLowerCase()) !== null)
          ) {
            return { opt, score: 60 };
          }
          return null;
        })
        .filter(
          (entry): entry is { opt: (typeof opts)[number]; score: number } =>
            entry !== null,
        )
        .sort((a, b) => b.score - a.score)
        .slice(0, Math.max(cap, 8));

      for (const { opt } of scored) {
        list.push({
          kind: "param-option",
          id: `param-${pendingStep.engine.id}-${pendingStep.param.key}-${opt.value}`,
          engineId: pendingStep.engine.id,
          paramKey: pendingStep.param.key,
          label: opt.label,
          value: opt.value,
        });
      }
      return list;
    }

    // 5. Standard search mode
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

  // Reset active highlight whenever items list changes
  useEffect(() => {
    setActiveIndex(0);
  }, [rawInput, selectedIds.length, multiPickerOpen]);

  const addEngineChip = (
    engine: SearchEngine,
    clearMode: "all" | "trigger",
  ) => {
    setSelectedIds((prev) =>
      prev.includes(engine.id) ? prev : [...prev, engine.id],
    );
    if (clearMode === "trigger" && mode.type === "multi-trigger") {
      setRawInput(mode.prefixText);
    } else {
      setRawInput("");
    }
    setMultiPickerOpen(false);
    inputRef.current?.focus();
  };

  const removeEngineChip = (id: string) => {
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    setParamOverrides((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    inputRef.current?.focus();
  };

  const runSearch = (
    targetEngines: SearchEngine[],
    queryText: string,
    forceNewTab = false,
  ) => {
    if (targetEngines.length === 0) return;

    const allParamKeys = new Set<string>();
    for (const eng of targetEngines) {
      for (const p of eng.params ?? []) allParamKeys.add(p.key.toLowerCase());
    }
    const { cleanQuery, overrides } = parseQueryParams(queryText, allParamKeys);

    const targets = targetEngines.map((eng) => {
      const mergedOverrides = {
        ...(paramOverrides[eng.id] ?? {}),
        ...overrides,
      };
      return {
        label: eng.name,
        url: buildEngineUrl(eng, cleanQuery, mergedOverrides),
      };
    });

    const newTab =
      forceNewTab || settings.openInNewTabByDefault || targetEngines.length > 1;

    onRecordSearch(
      cleanQuery,
      targetEngines.map((e) => e.id),
      targets.map((t) => t.url),
    );

    const result = launchTargets(targets, newTab);
    if (result.blocked.length > 0) {
      onPopupBlocked(result.blocked);
    }
  };

  const executeItem = (item: DropdownItem, forceNewTab = false) => {
    switch (item.kind) {
      case "calc": {
        void navigator.clipboard?.writeText(item.formatted);
        toast.success(`Copied ${item.formatted}`);
        return;
      }
      case "utility": {
        if (item.result.copyValue) {
          void navigator.clipboard?.writeText(item.result.copyValue);
          toast.success(`Copied ${item.result.copyValue}`);
        }
        return;
      }
      case "utility-loading": {
        return;
      }
      case "param-option": {
        setParamOverrides((prev) => ({
          ...prev,
          [item.engineId]: {
            ...(prev[item.engineId] ?? {}),
            [item.paramKey]: item.value,
          },
        }));
        setRawInput("");
        inputRef.current?.focus();
        return;
      }
      case "command": {
        onRunCommand(item.command.action);
        if (!item.command.keepOpen) {
          setRawInput("");
          setFocused(false);
          inputRef.current?.blur();
        } else {
          inputRef.current?.focus();
        }
        return;
      }
      case "engine": {
        if (
          item.engine.directOnly &&
          selectedIds.length === 0 &&
          !multiPickerOpen
        ) {
          onRecordSearch(item.engine.name, [item.engine.id], [item.engine.url]);
          launchTargets(
            [{ label: item.engine.name, url: item.engine.url }],
            forceNewTab || settings.openInNewTabByDefault,
          );
          return;
        }
        addEngineChip(
          item.engine,
          mode.type === "multi-trigger" ? "trigger" : "all",
        );
        return;
      }
      case "history": {
        const targets =
          selectedEngines.length > 0
            ? selectedEngines
            : item.entry.engineIds
                .map((id) => engines.find((e) => e.id === id))
                .filter((e): e is SearchEngine => Boolean(e));
        runSearch(
          targets.length > 0 ? targets : [defaultEngine],
          item.entry.query,
          forceNewTab,
        );
        return;
      }
      case "bookmark": {
        launchTargets(
          [{ label: item.bookmark.title, url: item.bookmark.url }],
          forceNewTab || settings.openInNewTabByDefault,
        );
        return;
      }
      case "save-bookmark": {
        const label = item.url
          .replace(/^https?:\/\/(www\.)?/, "")
          .split("/")[0];
        onAddBookmark(label, item.url);
        setRawInput("");
        return;
      }
      case "note-action": {
        onAddNote(item.content);
        setRawInput("");
        return;
      }
      case "note": {
        void navigator.clipboard?.writeText(item.note.content);
        toast.success("Note copied to clipboard");
        return;
      }
      case "preset": {
        const presetEngines = item.preset.engineIds
          .map((id) => engines.find((e) => e.id === id))
          .filter((e): e is SearchEngine => Boolean(e));
        if (presetEngines.length > 0) {
          runSearch(presetEngines, item.preset.query, true);
        }
        return;
      }
      case "direct-url": {
        onRecordSearch(item.url, [], [item.url]);
        launchTargets(
          [{ label: item.url, url: item.url }],
          forceNewTab || settings.openInNewTabByDefault,
        );
        return;
      }
      case "search-default": {
        const targets =
          selectedEngines.length > 0 ? selectedEngines : [defaultEngine];
        runSearch(targets, item.query, forceNewTab);
        return;
      }
    }
  };

  const tryChainByCommaOrPlus = (text: string): boolean => {
    const tokens = text
      .split(/[,+]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length < 2) return false;
    const matchedIds: string[] = [];
    for (const token of tokens) {
      const hit = matchEngines(engines, token, 1)[0];
      if (!hit || hit.score < 85) return false;
      matchedIds.push(hit.item.id);
    }
    setSelectedIds((prev) => Array.from(new Set([...prev, ...matchedIds])));
    setRawInput("");
    return true;
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const forceNewTab = event.ctrlKey || event.metaKey || event.shiftKey;

    if (event.key === "Escape") {
      if (multiPickerOpen) {
        setMultiPickerOpen(false);
        return;
      }
      if (openParamKey) {
        setOpenParamKey(null);
        return;
      }
      inputRef.current?.blur();
      setFocused(false);
      onDismissZen?.();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (items.length > 0) {
        setActiveIndex((prev) => (prev + 1) % items.length);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length > 0) {
        setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
      }
      return;
    }

    // Backspace on empty input peels off selected step-param first, then the last engine chip
    if (
      event.key === "Backspace" &&
      rawInput === "" &&
      selectedIds.length > 0
    ) {
      event.preventDefault();
      if (selectedEngines.length === 1) {
        const eng = selectedEngines[0];
        const chosenStep = (eng.params ?? []).find(
          (p) => p.requiredStep && paramOverrides[eng.id]?.[p.key],
        );
        if (chosenStep) {
          setParamOverrides((prev) => {
            const nextEng = { ...(prev[eng.id] ?? {}) };
            delete nextEng[chosenStep.key];
            return { ...prev, [eng.id]: nextEng };
          });
          return;
        }
      }
      removeEngineChip(selectedIds[selectedIds.length - 1]);
      return;
    }

    // "@" on empty bar opens visual All Engines browser
    if (event.key === "@" && rawInput === "" && selectedIds.length === 0) {
      event.preventDefault();
      onOpenAllEngines("");
      return;
    }

    // Tab ALWAYS selects the highlighted engine / step option (or opens multi-engine picker when empty)
    if (event.key === "Tab") {
      const highlighted = items[activeIndex];
      if (mode.type === "param-step" && highlighted?.kind === "param-option") {
        event.preventDefault();
        executeItem(highlighted);
        return;
      }
      if (
        (mode.type === "multi-trigger" || mode.type === "multi-picker") &&
        highlighted?.kind === "engine"
      ) {
        event.preventDefault();
        addEngineChip(
          highlighted.engine,
          mode.type === "multi-trigger" ? "trigger" : "all",
        );
        return;
      }
      if (selectedIds.length === 0 && highlighted?.kind === "engine") {
        event.preventDefault();
        addEngineChip(highlighted.engine, "all");
        return;
      }
      if (selectedIds.length > 0 && rawInput.trim() === "") {
        event.preventDefault();
        setMultiPickerOpen((prev) => !prev);
        return;
      }
      // If user has an engine highlighted in advanced 3-char mode, Tab adds it too
      if (highlighted?.kind === "engine") {
        event.preventDefault();
        addEngineChip(highlighted.engine, "all");
        return;
      }
    }

    // Space selects an engine BEFORE query begins (or inside trigger mode / comma-plus chain)
    if (event.key === " ") {
      const trimmed = rawInput.trim();

      if (mode.type === "multi-trigger") {
        const hit = items.find((it) => it.kind === "engine");
        if (hit && hit.kind === "engine") {
          event.preventDefault();
          addEngineChip(hit.engine, "trigger");
          return;
        }
      }

      if (mode.type === "multi-picker") {
        const hit = items[activeIndex];
        if (hit?.kind === "engine") {
          event.preventDefault();
          addEngineChip(hit.engine, "all");
          return;
        }
      }

      if (mode.type === "param-step") {
        const hit = items[activeIndex];
        if (hit?.kind === "param-option") {
          event.preventDefault();
          executeItem(hit);
          return;
        }
      }

      if (selectedIds.length === 0 && trimmed) {
        // Skip engine lock for explicit prefix modes ("n", "b", "h")
        if (/^[nbh]$/i.test(trimmed)) return;

        // Multi-engine shorthand: "a,f " or "a+f "
        if (/[,+]/.test(trimmed) && tryChainByCommaOrPlus(trimmed)) {
          event.preventDefault();
          return;
        }

        // Single engine selection on Space (matches user's brave/yt/yb/v muscle memory!)
        const topItem = items[activeIndex];
        if (
          topItem?.kind === "engine" &&
          !topItem.engine.directOnly &&
          !isLikelyUrl(trimmed)
        ) {
          event.preventDefault();
          addEngineChip(topItem.engine, "all");
          return;
        }
      }
    }

    // ENTER: always executes the search / command!
    // Typing "v" + Enter without Space/Tab searches Google (default engine).
    if (event.key === "Enter") {
      event.preventDefault();

      // Quick note mode
      if (mode.type === "note") {
        if (mode.text.trim()) {
          onAddNote(mode.text.trim());
          setRawInput("");
        }
        return;
      }

      // Bookmark mode
      if (mode.type === "bookmark") {
        const active = items[activeIndex];
        if (active) executeItem(active, forceNewTab);
        return;
      }

      // History mode
      if (mode.type === "history") {
        const active = items[activeIndex];
        if (active) executeItem(active, forceNewTab);
        return;
      }

      // Multi-trigger with engine highlighted -> add chip first
      if (mode.type === "multi-trigger" || mode.type === "multi-picker") {
        const active = items[activeIndex];
        if (active?.kind === "engine") {
          addEngineChip(
            active.engine,
            mode.type === "multi-trigger" ? "trigger" : "all",
          );
          return;
        }
      }

      // Required step-by-step param picker -> confirm highlighted option
      if (mode.type === "param-step") {
        const active = items[activeIndex];
        if (active?.kind === "param-option") {
          executeItem(active);
          return;
        }
        return;
      }

      // Calc result when user hasn't picked engines
      if (calcResult && selectedIds.length === 0) {
        void navigator.clipboard?.writeText(calcResult.formatted);
        toast.success(`Copied ${calcResult.formatted}`);
        return;
      }

      // If user selected a specific history item, utility, or built-in command, run it
      const highlighted = items[activeIndex];
      if (highlighted?.kind === "command" || highlighted?.kind === "utility") {
        executeItem(highlighted, forceNewTab);
        return;
      }
      if (activeIndex > 0 && highlighted && highlighted.kind !== "engine") {
        executeItem(highlighted, forceNewTab);
        return;
      }
      if (
        selectedIds.length > 0 &&
        highlighted?.kind === "history" &&
        rawInput.trim() !== ""
      ) {
        executeItem(highlighted, forceNewTab);
        return;
      }

      // Otherwise ALWAYS search with selected engines OR default engine
      const targets =
        selectedEngines.length > 0 ? selectedEngines : [defaultEngine];
      const queryToRun = rawInput.trim();
      if (!queryToRun && selectedEngines.length === 0) return;
      runSearch(targets, queryToRun, forceNewTab);
    }
  };

  const handleCopyShareLink = () => {
    const shareUrl = buildShareUrl(selectedIds, rawInput);
    void navigator.clipboard?.writeText(shareUrl);
    setCopiedShare(true);
    toast.success("Shareable search link copied");
    setTimeout(() => setCopiedShare(false), 1600);
  };

  const handleSaveCurrentPreset = () => {
    const engineIds = selectedIds.length > 0 ? selectedIds : [defaultEngine.id];
    const query = rawInput.trim();
    if (!query && engineIds.length < 2) return;
    const label = query
      ? `${query.slice(0, 24)} (${engineIds.length})`
      : selectedEngines.map((e) => e.name).join(" + ");
    onSavePreset(label, engineIds, query, paramOverrides);
  };

  const showDropdown =
    focused && (items.length > 0 || multiPickerOpen || mode.type === "note");

  useEffect(() => {
    onDropdownOpenChange?.(showDropdown);
  }, [showDropdown, onDropdownOpenChange]);

  // Engines with configurable multi-params (skip the engine currently awaiting its requiredStep picker)
  const activeParamEngines = selectedEngines.filter(
    (e) =>
      e.params &&
      e.params.length > 0 &&
      !(pendingStep && pendingStep.engine.id === e.id),
  );

  return (
    <div className="relative z-30 mx-auto w-full max-w-[700px]">
      {/* Main Command Bar Shell */}
      <div
        data-focused={focused}
        className="ms-surface ms-command-shell relative px-3.5 py-3"
      >
        {/* Dedicated top chip tray when 2+ engines are selected so action buttons never wrap */}
        <AnimatePresence initial={false}>
          {selectedEngines.length >= 2 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ type: "spring", duration: 0.2, bounce: 0 }}
              className="overflow-hidden"
            >
              <div className="mb-2.5 flex flex-wrap items-center gap-1.5 border-b border-border pb-2.5">
                {selectedEngines.map((engine) => (
                  <motion.span
                    key={engine.id}
                    layout
                    initial={{ opacity: 0, scale: 0.88 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.88 }}
                    transition={{ type: "spring", duration: 0.22, bounce: 0 }}
                    className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-chip bg-accent-soft pl-1.5 pr-1 text-xs font-medium text-foreground shadow-[0_0_0_1px_var(--ring)]"
                  >
                    <EngineIcon
                      name={engine.name}
                      url={engine.url}
                      iconUrl={engine.iconUrl}
                      cacheLocally={settings.cacheFaviconsLocally}
                      size="sm"
                    />
                    <span className="max-w-[120px] truncate">
                      {engine.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeEngineChip(engine.id)}
                      aria-label={`Remove ${engine.name}`}
                      className="ms-btn flex h-5 w-5 items-center justify-center rounded-[5px] text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </motion.span>
                ))}
                <span className="ml-auto hidden pr-1 text-[11px] font-medium tabular-nums text-subtle sm:inline">
                  {selectedEngines.length} engines
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-2">
          {/* Leading icon / active mode badge */}
          {mode.type === "note" ? (
            <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-chip bg-accent-soft px-2.5 text-xs font-semibold text-accent">
              <StickyNote className="h-3.5 w-3.5" />
              NOTE
            </span>
          ) : mode.type === "bookmark" ? (
            <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-chip bg-accent-soft px-2.5 text-xs font-semibold text-accent">
              <Bookmark className="h-3.5 w-3.5" />
              BOOKMARKS
            </span>
          ) : mode.type === "history" ? (
            <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-chip bg-accent-soft px-2.5 text-xs font-semibold text-accent">
              <Clock className="h-3.5 w-3.5" />
              HISTORY
            </span>
          ) : multiPickerOpen || mode.type === "multi-trigger" ? (
            <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-chip bg-accent-soft px-2.5 text-xs font-semibold text-accent">
              <Plus className="h-3.5 w-3.5" />
              ADD ENGINE
            </span>
          ) : selectedEngines.length !== 1 ? (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center text-muted-foreground">
              <Search className="h-4.5 w-4.5" />
            </span>
          ) : null}

          {/* Single inline engine chip when only 1 engine is selected */}
          <AnimatePresence initial={false}>
            {selectedEngines.length === 1 &&
              selectedEngines.map((engine) => (
                <motion.span
                  key={engine.id}
                  layout
                  initial={{ opacity: 0, scale: 0.85, x: -4 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.85, x: -4 }}
                  transition={{ type: "spring", duration: 0.24, bounce: 0 }}
                  className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-chip bg-accent-soft pl-1.5 pr-1 text-xs font-medium text-foreground shadow-[0_0_0_1px_var(--ring)]"
                >
                  <EngineIcon
                    name={engine.name}
                    url={engine.url}
                    iconUrl={engine.iconUrl}
                    cacheLocally={settings.cacheFaviconsLocally}
                    size="sm"
                  />
                  <span className="max-w-[140px] truncate">{engine.name}</span>
                  <button
                    type="button"
                    onClick={() => removeEngineChip(engine.id)}
                    aria-label={`Remove ${engine.name}`}
                    className="ms-btn flex h-5 w-5 items-center justify-center rounded-[5px] text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </motion.span>
              ))}
          </AnimatePresence>

          {/* Main input */}
          <input
            ref={inputRef}
            type="text"
            autoFocus={autoFocus}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              // Small delay so dropdown clicks register cleanly
              setTimeout(() => setFocused(false), 140);
            }}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={
              multiPickerOpen
                ? "Type engine name or shortcut to add..."
                : pendingStep
                  ? `Type ${pendingStep.param.label.toLowerCase()} language (e.g. hi, ja, spanish)...`
                  : selectedEngines.length > 0
                    ? `Search ${selectedEngines.map((e) => e.name).join(" + ")}... (${trigger} to add more)`
                    : `Search ${defaultEngine.name}, or type yt + Space, n for note...`
            }
            aria-label="MultiSearch command bar"
            className="min-w-0 flex-1 bg-transparent py-1 text-[15px] text-foreground placeholder:text-subtle outline-none"
          />

          {/* Compact trailing action buttons */}
          <div className="flex shrink-0 items-center gap-1">
            {!rawInput && selectedIds.length === 0 && !focused && (
              <button
                type="button"
                onClick={() => {
                  inputRef.current?.focus({ preventScroll: true });
                  setFocused(true);
                }}
                className="ms-btn hidden items-center gap-1 rounded-chip px-1.5 py-1 text-[11px] text-subtle hover:text-muted-foreground sm:inline-flex"
              >
                <kbd className="ms-kbd">/</kbd>
              </button>
            )}
            {(rawInput || selectedIds.length > 0) && (
              <>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleCopyShareLink}
                  title="Copy shareable search link"
                  aria-label="Copy shareable search link"
                  className="ms-btn flex h-8 w-8 items-center justify-center rounded-chip text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                >
                  {copiedShare ? (
                    <Check className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setRawInput("");
                    setSelectedIds([]);
                    setMultiPickerOpen(false);
                    inputRef.current?.focus();
                  }}
                  title="Clear"
                  aria-label="Clear input"
                  className="ms-btn flex h-8 w-8 items-center justify-center rounded-chip text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setMultiPickerOpen((prev) => !prev);
                inputRef.current?.focus();
                setFocused(true);
              }}
              title={`Add engine (${displayShortcut(settings.shortcuts.toggleMultiPicker)})`}
              aria-label="Add search engine"
              className={cn(
                "ms-btn flex h-8 w-8 items-center justify-center rounded-chip",
                multiPickerOpen
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-surface-hover hover:text-foreground",
              )}
            >
              <Plus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                const targets =
                  selectedEngines.length > 0
                    ? selectedEngines
                    : [defaultEngine];
                if (rawInput.trim() || selectedEngines.length > 0) {
                  runSearch(
                    targets,
                    rawInput.trim(),
                    e.ctrlKey || e.metaKey || e.shiftKey,
                  );
                } else {
                  onOpenAllEngines("");
                }
              }}
              onAuxClick={(e) => {
                if (e.button !== 1) return;
                const targets =
                  selectedEngines.length > 0
                    ? selectedEngines
                    : [defaultEngine];
                runSearch(targets, rawInput.trim(), true);
              }}
              title="Search (Enter = same tab, Shift+Enter = new tab)"
              aria-label="Execute search"
              className="ms-btn flex h-8 items-center gap-1 rounded-chip bg-accent px-2.5 text-xs font-semibold text-accent-foreground hover:opacity-92"
            >
              <CornerDownLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {selectedEngines.length > 1
                  ? `Open ${selectedEngines.length}`
                  : "Go"}
              </span>
            </button>
          </div>
        </div>

        {/* Inline multi-param controls (e.g., Amazon/Flipkart Sort) */}
        <AnimatePresence initial={false}>
          {activeParamEngines.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ type: "spring", duration: 0.22, bounce: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
                {activeParamEngines.map((eng) =>
                  (eng.params ?? []).map((param) => {
                    const currentVal =
                      paramOverrides[eng.id]?.[param.key] ?? param.defaultValue;
                    const currentOpt = param.options?.find(
                      (o) => o.value === currentVal,
                    );
                    const chipKey = `${eng.id}:${param.key}`;
                    const isOpen = openParamKey === chipKey;

                    return (
                      <div key={chipKey} className="relative">
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            if (param.requiredStep) {
                              setParamOverrides((prev) => {
                                const nextEng = { ...(prev[eng.id] ?? {}) };
                                delete nextEng[param.key];
                                return { ...prev, [eng.id]: nextEng };
                              });
                              setOpenParamKey(null);
                              inputRef.current?.focus();
                              setFocused(true);
                              return;
                            }
                            setOpenParamKey(isOpen ? null : chipKey);
                          }}
                          className="ms-btn inline-flex items-center gap-1.5 rounded-chip bg-muted px-2 py-1 text-[11px] text-muted-foreground shadow-[0_0_0_1px_var(--border)] hover:text-foreground"
                        >
                          <span className="opacity-70">{eng.name}</span>
                          <span>{param.label}:</span>
                          <span className="font-medium text-accent">
                            {currentOpt?.label ?? currentVal}
                          </span>
                        </button>
                        {isOpen && param.options && (
                          <div className="ms-surface-elevated ms-dropdown-shell absolute left-0 top-full z-40 mt-1.5 min-w-[165px] p-1">
                            {param.options.map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  setParamOverrides((prev) => ({
                                    ...prev,
                                    [eng.id]: {
                                      ...(prev[eng.id] ?? {}),
                                      [param.key]: opt.value,
                                    },
                                  }));
                                  setOpenParamKey(null);
                                }}
                                className={cn(
                                  "ms-row flex w-full items-center justify-between rounded-chip px-2.5 py-1.5 text-left text-xs",
                                  opt.value === currentVal
                                    ? "bg-accent-soft text-accent"
                                    : "text-foreground hover:bg-surface-hover",
                                )}
                              >
                                {opt.label}
                                {opt.value === currentVal && (
                                  <Check className="h-3 w-3" />
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }),
                )}

                {(selectedEngines.length >= 2 ||
                  Object.keys(paramOverrides).length > 0) && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleSaveCurrentPreset}
                    className="ms-btn ml-auto inline-flex items-center gap-1 rounded-chip px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                  >
                    <BookmarkPlus className="h-3 w-3" />
                    Save preset
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Floating Suggestions Dropdown */}
      <AnimatePresence initial={false}>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.985 }}
            transition={{ type: "spring", duration: 0.22, bounce: 0 }}
            className="ms-surface-elevated ms-dropdown-shell absolute left-0 right-0 top-full mt-2.5 overflow-hidden p-2"
            role="listbox"
            aria-label="Search suggestions"
          >
            {items.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                {mode.type === "note"
                  ? "Type a note and press Enter to save locally."
                  : "No matches found."}
              </div>
            ) : (
              <div className="flex flex-col gap-0.5">
                {items.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  const rowCls = cn(
                    "ms-row flex w-full items-center gap-3 rounded-inner px-3 py-2 text-left text-sm",
                    isActive
                      ? "bg-surface-active text-foreground shadow-[inset_0_0_0_1px_var(--ring)]"
                      : "text-foreground hover:bg-surface-hover",
                  );

                  if (item.kind === "calc") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeItem(item)}
                        className={rowCls}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-accent-soft text-accent">
                          <Calculator className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-mono text-base font-semibold tabular-nums text-accent">
                            = {item.formatted}
                          </span>
                          <span className="block truncate font-mono text-[11px] text-muted-foreground">
                            {item.expression}
                          </span>
                        </span>
                        <span className="ms-kbd">Copy</span>
                      </button>
                    );
                  }

                  if (item.kind === "utility-loading") {
                    return (
                      <div
                        key={item.id}
                        className={cn(rowCls, "cursor-default")}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-accent-soft text-accent">
                          <Loader2 className="h-4 w-4 animate-spin" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-muted-foreground">
                            {item.query.label}
                          </span>
                        </span>
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase text-subtle">
                          {item.query.kind}
                        </span>
                      </div>
                    );
                  }

                  if (item.kind === "utility") {
                    const r = item.result;
                    return (
                      <div
                        key={item.id}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={cn(rowCls, "items-start py-2.5")}
                      >
                        <UtilityGlyph result={r} />
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => executeItem(item)}
                            className="w-full text-left"
                          >
                            <span className="flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  "font-mono text-sm font-semibold tabular-nums text-accent",
                                  r.kind === "dictionary"
                                    ? "whitespace-normal leading-snug"
                                    : "truncate",
                                )}
                              >
                                {r.title}
                              </span>
                              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                {r.badge}
                              </span>
                            </span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {r.subtitle}
                            </span>
                          </button>
                          {r.meta && r.meta.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {r.meta.map((m) => (
                                <button
                                  key={`${m.label}-${m.value}`}
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    void navigator.clipboard?.writeText(
                                      m.value,
                                    );
                                    toast.success(`Copied ${m.value}`);
                                  }}
                                  title={`Click to copy ${m.label}`}
                                  className="ms-btn inline-flex items-center gap-1 rounded-chip bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground shadow-[0_0_0_1px_var(--border)] hover:text-foreground"
                                >
                                  <span className="opacity-70">{m.label}:</span>
                                  <span className="font-mono font-medium text-foreground">
                                    {m.value}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        {r.copyValue && (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => executeItem(item)}
                            className="ms-kbd shrink-0"
                          >
                            Copy
                          </button>
                        )}
                      </div>
                    );
                  }

                  if (item.kind === "param-option") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeItem(item)}
                        className={rowCls}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-accent-soft font-mono text-[11px] font-semibold uppercase text-accent">
                          {item.value}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {item.label}
                        </span>
                        <span className="hidden rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
                          {item.value}
                        </span>
                        <span className="ms-kbd">↵</span>
                      </button>
                    );
                  }

                  if (item.kind === "command") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeItem(item)}
                        className={rowCls}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-accent-soft text-accent">
                          <CommandGlyph
                            icon={item.command.icon}
                            swatchColor={item.command.swatchColor}
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate font-medium">
                              {item.command.label}
                            </span>
                            {item.command.activeLabel && (
                              <span
                                className={cn(
                                  "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                                  item.command.activeLabel === "Off"
                                    ? "bg-muted text-muted-foreground"
                                    : "bg-accent-soft text-accent",
                                )}
                              >
                                {item.command.activeLabel}
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {item.command.description}
                          </span>
                        </span>
                        <span className="hidden rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline">
                          {item.command.badge}
                        </span>
                        <span className="ms-kbd">↵</span>
                      </button>
                    );
                  }

                  if (item.kind === "engine") {
                    return (
                      <div
                        key={item.id}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={cn(rowCls, "group")}
                      >
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => executeItem(item)}
                          onAuxClick={(e) => {
                            if (e.button === 1) executeItem(item, true);
                          }}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <EngineIcon
                            name={item.engine.name}
                            url={item.engine.url}
                            iconUrl={item.engine.iconUrl}
                            cacheLocally={settings.cacheFaviconsLocally}
                            size="md"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate font-medium">
                                <HighlightedText
                                  text={item.engine.name}
                                  indices={item.indices}
                                />
                              </span>
                              <span className="ms-kbd">
                                {item.engine.shortcut}
                              </span>
                              {item.engine.directOnly && (
                                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                  link
                                </span>
                              )}
                            </span>
                          </span>
                          <span className="hidden text-[11px] text-subtle sm:inline">
                            {item.engine.category}
                          </span>
                        </button>
                        {!item.engine.directOnly && (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() =>
                              addEngineChip(
                                item.engine,
                                mode.type === "multi-trigger"
                                  ? "trigger"
                                  : "all",
                              )
                            }
                            title={`Add ${item.engine.name} to multi-search`}
                            aria-label={`Add ${item.engine.name}`}
                            className="ms-btn flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] text-muted-foreground opacity-60 hover:bg-muted hover:text-accent hover:opacity-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  }

                  if (item.kind === "history") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={(e) =>
                          executeItem(
                            item,
                            e.ctrlKey || e.metaKey || e.shiftKey,
                          )
                        }
                        onAuxClick={(e) => {
                          if (e.button === 1) executeItem(item, true);
                        }}
                        className={rowCls}
                      >
                        <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate">
                          {item.label}
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums text-subtle">
                          {formatRelativeTime(item.entry.timestamp)}
                        </span>
                      </button>
                    );
                  }

                  if (item.kind === "bookmark") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={(e) =>
                          executeItem(
                            item,
                            e.ctrlKey || e.metaKey || e.shiftKey,
                          )
                        }
                        onAuxClick={(e) => {
                          if (e.button === 1) executeItem(item, true);
                        }}
                        className={rowCls}
                      >
                        <EngineIcon
                          name={item.bookmark.title}
                          url={item.bookmark.url}
                          cacheLocally={settings.cacheFaviconsLocally}
                          size="sm"
                        />
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {item.bookmark.title}
                        </span>
                        <span className="max-w-[200px] truncate font-mono text-[11px] text-subtle">
                          {item.bookmark.url.replace(/^https?:\/\//, "")}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-subtle" />
                      </button>
                    );
                  }

                  if (item.kind === "save-bookmark") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeItem(item)}
                        className={rowCls}
                      >
                        <BookmarkPlus className="h-4 w-4 shrink-0 text-accent" />
                        <span className="min-w-0 flex-1 truncate">
                          Save bookmark:{" "}
                          <span className="font-mono text-xs text-accent">
                            {item.url}
                          </span>
                        </span>
                        <span className="ms-kbd">↵</span>
                      </button>
                    );
                  }

                  if (item.kind === "note-action") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeItem(item)}
                        className={rowCls}
                      >
                        <StickyNote className="h-4 w-4 shrink-0 text-accent" />
                        <span className="min-w-0 flex-1 truncate">
                          Save note:{" "}
                          <span className="text-muted-foreground">
                            "{item.content}"
                          </span>
                        </span>
                        <span className="ms-kbd">↵</span>
                      </button>
                    );
                  }

                  if (item.kind === "note") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeItem(item)}
                        className={rowCls}
                      >
                        <StickyNote className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate">
                          {item.note.content}
                        </span>
                        <span className="text-[11px] text-subtle">Copy</span>
                      </button>
                    );
                  }

                  if (item.kind === "preset") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeItem(item, true)}
                        className={rowCls}
                      >
                        <Link2 className="h-4 w-4 shrink-0 text-accent" />
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {item.preset.name}
                        </span>
                        <span className="text-[11px] text-subtle">
                          {item.preset.engineIds.length} engines
                        </span>
                      </button>
                    );
                  }

                  if (item.kind === "direct-url") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={(e) =>
                          executeItem(
                            item,
                            e.ctrlKey || e.metaKey || e.shiftKey,
                          )
                        }
                        className={rowCls}
                      >
                        <Globe className="h-4 w-4 shrink-0 text-accent" />
                        <span className="min-w-0 flex-1 truncate">
                          Open{" "}
                          <span className="font-mono text-xs text-accent">
                            {item.url}
                          </span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-subtle" />
                      </button>
                    );
                  }

                  const stepLabel = (() => {
                    if (selectedEngines.length !== 1) return null;
                    const eng = selectedEngines[0];
                    const chosenParam = (eng.params ?? []).find(
                      (p) => p.requiredStep && paramOverrides[eng.id]?.[p.key],
                    );
                    if (!chosenParam) return null;
                    const val = paramOverrides[eng.id][chosenParam.key];
                    const opt = chosenParam.options?.find(
                      (o) => o.value === val,
                    );
                    return {
                      engineId: eng.id,
                      paramLabel: chosenParam.label,
                      optionLabel: opt?.label ?? val,
                    };
                  })();

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={(e) =>
                        executeItem(item, e.ctrlKey || e.metaKey || e.shiftKey)
                      }
                      className={rowCls}
                    >
                      <Search className="h-4 w-4 shrink-0 text-accent" />
                      <span className="min-w-0 flex-1 truncate">
                        {stepLabel?.engineId === "translate" ? (
                          <>
                            Translate{" "}
                            <span className="font-medium text-foreground">
                              "{item.query}"
                            </span>{" "}
                            to{" "}
                            <span className="font-medium text-accent">
                              {stepLabel.optionLabel}
                            </span>{" "}
                            on{" "}
                            <span className="text-muted-foreground">
                              Google Translate
                            </span>
                          </>
                        ) : (
                          <>
                            Search{" "}
                            <span className="font-medium text-foreground">
                              "{item.query}"
                            </span>{" "}
                            on{" "}
                            <span className="text-accent">
                              {selectedEngines.length > 0
                                ? selectedEngines.map((e) => e.name).join(" + ")
                                : defaultEngine.name}
                            </span>
                            {stepLabel && (
                              <span className="text-muted-foreground">
                                {" "}
                                ({stepLabel.paramLabel}: {stepLabel.optionLabel}
                                )
                              </span>
                            )}
                          </>
                        )}
                      </span>
                      <span className="ms-kbd">↵</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Quiet footer keyboard legend */}
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-border px-2 pt-2 text-[11px] text-subtle">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="ms-kbd">Tab</span> select
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="ms-kbd">↵</span> search
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="ms-kbd">⇧↵</span> new tab
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="ms-kbd">{trigger}</span> add engine
                </span>
                <span className="hidden items-center gap-1 sm:inline-flex">
                  <span className="ms-kbd">n</span> note
                  <span className="ms-kbd">b</span> bookmarks
                  <span className="ms-kbd">h</span> history
                </span>
              </div>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onOpenAllEngines(rawInput)}
                className="ms-btn inline-flex items-center gap-1 rounded-[5px] px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground"
              >
                <Grid2x2 className="h-3 w-3" />
                All engines
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
