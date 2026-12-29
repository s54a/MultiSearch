import { toast } from "sonner";

import type { CommandAction } from "@/lib/commands";
import { launchTargets } from "@/lib/launcher";
import type { AppSettings, SearchEngine } from "@/lib/types";

import type { CommandBarMode, DropdownItem } from "./types";

export interface ExecuteDropdownItemContext {
  inputRef: React.RefObject<HTMLInputElement | null>;
  selectedIds: string[];
  selectedEngines: SearchEngine[];
  engines: SearchEngine[];
  defaultEngine: SearchEngine;
  settings: AppSettings;
  multiPickerOpen: boolean;
  mode: CommandBarMode;
  setParamOverrides: React.Dispatch<
    React.SetStateAction<Record<string, Record<string, string>>>
  >;
  setRawInput: (value: string) => void;
  setFocused: (focused: boolean) => void;
  onRunCommand: (action: CommandAction) => void;
  onRecordSearch: (query: string, engineIds: string[], urls: string[]) => void;
  onAddBookmark: (title: string, url: string) => void;
  onAddNote: (content: string) => void;
  addEngineChip: (engine: SearchEngine, clearMode: "all" | "trigger") => void;
  runSearch: (
    targetEngines: SearchEngine[],
    queryText: string,
    forceNewTab?: boolean,
  ) => void;
}

export function executeDropdownItem(
  item: DropdownItem,
  forceNewTab: boolean,
  ctx: ExecuteDropdownItemContext,
) {
  const {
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
  } = ctx;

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
      const label = item.url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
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
}
