import {
  Bookmark,
  Check,
  Clock,
  CornerDownLeft,
  Plus,
  Search,
  Share2,
  StickyNote,
  X,
} from "lucide-react";
import type { KeyboardEvent } from "react";

import type { AppSettings, SearchEngine } from "@/lib/types";
import { cn, displayShortcut } from "@/lib/utils";

import { SingleEngineChip } from "./EngineChipTray";
import type { CommandBarMode, PendingStep } from "./types";

interface CommandBarInputRowProps {
  inputRef: React.RefObject<HTMLInputElement | null>;
  autoFocus: boolean;
  mode: CommandBarMode;
  pendingStep: PendingStep | null;
  trigger: string;
  rawInput: string;
  selectedIds: string[];
  selectedEngines: SearchEngine[];
  defaultEngine: SearchEngine;
  settings: AppSettings;
  focused: boolean;
  multiPickerOpen: boolean;
  copiedShare: boolean;
  onRawInputChange: (value: string) => void;
  onFocusedChange: (focused: boolean) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onRemoveEngine: (id: string) => void;
  onCopyShareLink: () => void;
  onClearAll: () => void;
  onToggleMultiPicker: () => void;
  onExecuteSearch: (
    targetEngines: SearchEngine[],
    queryText: string,
    forceNewTab?: boolean,
  ) => void;
  onOpenAllEngines: (currentQuery: string) => void;
}

export function CommandBarInputRow({
  inputRef,
  autoFocus,
  mode,
  pendingStep,
  trigger,
  rawInput,
  selectedIds,
  selectedEngines,
  defaultEngine,
  settings,
  focused,
  multiPickerOpen,
  copiedShare,
  onRawInputChange,
  onFocusedChange,
  onKeyDown,
  onRemoveEngine,
  onCopyShareLink,
  onClearAll,
  onToggleMultiPicker,
  onExecuteSearch,
  onOpenAllEngines,
}: CommandBarInputRowProps) {
  return (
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
      <SingleEngineChip
        selectedEngines={selectedEngines}
        cacheFaviconsLocally={settings.cacheFaviconsLocally}
        onRemoveEngine={onRemoveEngine}
      />

      {/* Main input */}
      <input
        ref={inputRef}
        type="text"
        autoFocus={autoFocus}
        value={rawInput}
        onChange={(e) => onRawInputChange(e.target.value)}
        onFocus={() => onFocusedChange(true)}
        onBlur={() => {
          // Small delay so dropdown clicks register cleanly
          setTimeout(() => onFocusedChange(false), 140);
        }}
        onKeyDown={onKeyDown}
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
        className="min-w-0 flex-1 bg-transparent py-1 text-[15px] text-foreground outline-none placeholder:text-subtle"
      />

      {/* Compact trailing action buttons */}
      <div className="flex shrink-0 items-center gap-1">
        {!rawInput && selectedIds.length === 0 && !focused && (
          <button
            type="button"
            onClick={() => {
              inputRef.current?.focus({ preventScroll: true });
              onFocusedChange(true);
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
              onClick={onCopyShareLink}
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
              onClick={onClearAll}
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
          onClick={onToggleMultiPicker}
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
              selectedEngines.length > 0 ? selectedEngines : [defaultEngine];
            if (rawInput.trim() || selectedEngines.length > 0) {
              onExecuteSearch(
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
              selectedEngines.length > 0 ? selectedEngines : [defaultEngine];
            onExecuteSearch(targets, rawInput.trim(), true);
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
  );
}
