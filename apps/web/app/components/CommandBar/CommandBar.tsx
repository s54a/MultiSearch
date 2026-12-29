import { type KeyboardEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { launchTargets } from "@/lib/launcher";
import { buildShareUrl } from "@/lib/storage";
import type { SearchEngine } from "@/lib/types";
import { buildEngineUrl, parseQueryParams } from "@/lib/url-builder";

import { CommandBarInputRow } from "./CommandBarInputRow";
import { MultiEngineChipTray } from "./EngineChipTray";
import { executeDropdownItem } from "./executeDropdownItem";
import { handleCommandBarKeyDown } from "./handleCommandBarKeyDown";
import { ParamControls } from "./ParamControls";
import { SuggestionsDropdown } from "./SuggestionsDropdown";
import type { CommandBarProps, DropdownItem } from "./types";
import { useDropdownItems } from "./useDropdownItems";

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

  const { items, calcResult } = useDropdownItems({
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
  });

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
    executeDropdownItem(item, forceNewTab, {
      inputRef,
      selectedIds,
      selectedEngines,
      engines,
      defaultEngine,
      settings,
      multiPickerOpen,
      mode,
      setParamOverrides,
      setRawInput,
      setFocused,
      onRunCommand,
      onRecordSearch,
      onAddBookmark,
      onAddNote,
      addEngineChip,
      runSearch,
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    handleCommandBarKeyDown(event, {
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
    });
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
    <div className="relative z-30 mx-auto w-full max-w-175">
      {/* Main Command Bar Shell */}
      <div
        data-focused={focused}
        className="ms-surface ms-command-shell relative px-3.5 py-3"
      >
        {/* Dedicated top chip tray when 2+ engines are selected so action buttons never wrap */}
        <MultiEngineChipTray
          selectedEngines={selectedEngines}
          cacheFaviconsLocally={settings.cacheFaviconsLocally}
          onRemoveEngine={removeEngineChip}
        />

        <CommandBarInputRow
          inputRef={inputRef}
          autoFocus={autoFocus}
          mode={mode}
          pendingStep={pendingStep}
          trigger={trigger}
          rawInput={rawInput}
          selectedIds={selectedIds}
          selectedEngines={selectedEngines}
          defaultEngine={defaultEngine}
          settings={settings}
          focused={focused}
          multiPickerOpen={multiPickerOpen}
          copiedShare={copiedShare}
          onRawInputChange={setRawInput}
          onFocusedChange={setFocused}
          onKeyDown={handleKeyDown}
          onRemoveEngine={removeEngineChip}
          onCopyShareLink={handleCopyShareLink}
          onClearAll={() => {
            setRawInput("");
            setSelectedIds([]);
            setMultiPickerOpen(false);
            inputRef.current?.focus();
          }}
          onToggleMultiPicker={() => {
            setMultiPickerOpen((prev) => !prev);
            inputRef.current?.focus();
            setFocused(true);
          }}
          onExecuteSearch={runSearch}
          onOpenAllEngines={onOpenAllEngines}
        />

        {/* Inline multi-param controls (e.g., Amazon/Flipkart Sort) */}
        <ParamControls
          activeParamEngines={activeParamEngines}
          selectedEnginesCount={selectedEngines.length}
          paramOverrides={paramOverrides}
          openParamKey={openParamKey}
          onOpenParamKeyChange={setOpenParamKey}
          onParamOverridesChange={setParamOverrides}
          onFocusInput={() => {
            inputRef.current?.focus();
            setFocused(true);
          }}
          onSavePreset={handleSaveCurrentPreset}
        />
      </div>

      {/* Floating Suggestions Dropdown */}
      <SuggestionsDropdown
        showDropdown={showDropdown}
        items={items}
        activeIndex={activeIndex}
        mode={mode}
        trigger={trigger}
        rawInput={rawInput}
        selectedEngines={selectedEngines}
        defaultEngine={defaultEngine}
        paramOverrides={paramOverrides}
        settings={settings}
        onActiveIndexChange={setActiveIndex}
        onExecuteItem={executeItem}
        onAddEngineChip={addEngineChip}
        onOpenAllEngines={onOpenAllEngines}
      />
    </div>
  );
}
