import type { KeyboardEvent } from "react";
import { toast } from "sonner";

import type { CalcResult } from "@/lib/calc";
import { matchEngines } from "@/lib/fuzzy";
import type { SearchEngine } from "@/lib/types";
import { isLikelyUrl } from "@/lib/utils";

import type { CommandBarMode, DropdownItem } from "./types";

interface HandleCommandBarKeyDownArgs {
  inputRef: React.RefObject<HTMLInputElement | null>;
  rawInput: string;
  selectedIds: string[];
  selectedEngines: SearchEngine[];
  engines: SearchEngine[];
  defaultEngine: SearchEngine;
  paramOverrides: Record<string, Record<string, string>>;
  multiPickerOpen: boolean;
  openParamKey: string | null;
  mode: CommandBarMode;
  items: DropdownItem[];
  activeIndex: number;
  calcResult: CalcResult | null;
  setActiveIndex: React.Dispatch<React.SetStateAction<number>>;
  setMultiPickerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setOpenParamKey: (key: string | null) => void;
  setFocused: (focused: boolean) => void;
  setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
  setRawInput: (value: string) => void;
  setParamOverrides: React.Dispatch<
    React.SetStateAction<Record<string, Record<string, string>>>
  >;
  onDismissZen?: () => void;
  onOpenAllEngines: (currentQuery: string) => void;
  onAddNote: (content: string) => void;
  addEngineChip: (engine: SearchEngine, clearMode: "all" | "trigger") => void;
  removeEngineChip: (id: string) => void;
  executeItem: (item: DropdownItem, forceNewTab?: boolean) => void;
  runSearch: (
    targetEngines: SearchEngine[],
    queryText: string,
    forceNewTab?: boolean,
  ) => void;
}

export function handleCommandBarKeyDown(
  event: KeyboardEvent<HTMLInputElement>,
  args: HandleCommandBarKeyDownArgs,
) {
  const {
    inputRef,
    rawInput,
    selectedIds,
    selectedEngines,
    engines,
    defaultEngine,
    paramOverrides,
    multiPickerOpen,
    openParamKey,
    mode,
    items,
    activeIndex,
    calcResult,
    setActiveIndex,
    setMultiPickerOpen,
    setOpenParamKey,
    setFocused,
    setSelectedIds,
    setRawInput,
    setParamOverrides,
    onDismissZen,
    onOpenAllEngines,
    onAddNote,
    addEngineChip,
    removeEngineChip,
    executeItem,
    runSearch,
  } = args;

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
  if (event.key === "Backspace" && rawInput === "" && selectedIds.length > 0) {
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
}
