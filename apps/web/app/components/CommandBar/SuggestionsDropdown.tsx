import { Grid2x2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import type { AppSettings, SearchEngine } from "@/lib/types";

import { SuggestionRow } from "./SuggestionRow";
import type { CommandBarMode, DropdownItem } from "./types";

interface SuggestionsDropdownProps {
  showDropdown: boolean;
  items: DropdownItem[];
  activeIndex: number;
  mode: CommandBarMode;
  trigger: string;
  rawInput: string;
  selectedEngines: SearchEngine[];
  defaultEngine: SearchEngine;
  paramOverrides: Record<string, Record<string, string>>;
  settings: AppSettings;
  onActiveIndexChange: (idx: number) => void;
  onExecuteItem: (item: DropdownItem, forceNewTab?: boolean) => void;
  onAddEngineChip: (engine: SearchEngine, clearMode: "all" | "trigger") => void;
  onOpenAllEngines: (currentQuery: string) => void;
}

export function SuggestionsDropdown({
  showDropdown,
  items,
  activeIndex,
  mode,
  trigger,
  rawInput,
  selectedEngines,
  defaultEngine,
  paramOverrides,
  settings,
  onActiveIndexChange,
  onExecuteItem,
  onAddEngineChip,
  onOpenAllEngines,
}: SuggestionsDropdownProps) {
  return (
    <AnimatePresence initial={false}>
      {showDropdown && (
        <motion.div
          initial={{ opacity: 0, y: -6, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.985 }}
          transition={{ type: "spring", duration: 0.22, bounce: 0 }}
          className="ms-surface-elevated ms-dropdown-shell absolute top-full right-0 left-0 mt-2.5 overflow-hidden p-2"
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
              {items.map((item, idx) => (
                <SuggestionRow
                  key={item.id}
                  item={item}
                  isActive={idx === activeIndex}
                  mode={mode}
                  selectedEngines={selectedEngines}
                  defaultEngine={defaultEngine}
                  paramOverrides={paramOverrides}
                  settings={settings}
                  onHover={() => onActiveIndexChange(idx)}
                  onExecute={onExecuteItem}
                  onAddEngineChip={onAddEngineChip}
                />
              ))}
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
  );
}
