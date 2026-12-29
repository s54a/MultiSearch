import type { BuiltinCommand, CommandAction } from "@/lib/commands";
import type {
  AppSettings,
  BookmarkItem,
  HistoryEntry,
  NoteItem,
  SavedPreset,
  SearchEngine,
} from "@/lib/types";
import type { AsyncUtilityQuery, UtilityResult } from "@/lib/utilities";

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

export type DropdownItem =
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

export type CommandBarMode =
  | { type: "note"; text: string }
  | { type: "bookmark"; text: string }
  | { type: "history"; text: string }
  | { type: "multi-trigger"; engineQuery: string; prefixText: string }
  | { type: "multi-picker"; engineQuery: string }
  | { type: "param-step"; engineQuery: string }
  | { type: "search"; text: string };

export interface PendingStep {
  engine: SearchEngine;
  param: NonNullable<SearchEngine["params"]>[number];
}
