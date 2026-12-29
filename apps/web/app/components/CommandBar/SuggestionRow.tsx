import {
  ArrowUpRight,
  BookmarkPlus,
  Clock,
  Globe,
  Link2,
  Plus,
  Search,
  StickyNote,
} from "lucide-react";

import type { AppSettings, SearchEngine } from "@/lib/types";
import { cn, formatRelativeTime } from "@/lib/utils";

import { EngineIcon } from "../EngineIcon";
import { CommandGlyph, HighlightedText } from "./CommandBarGlyphs";
import type { CommandBarMode, DropdownItem } from "./types";
import { UtilitySuggestionRow } from "./UtilitySuggestionRow";

interface SuggestionRowProps {
  item: DropdownItem;
  isActive: boolean;
  mode: CommandBarMode;
  selectedEngines: SearchEngine[];
  defaultEngine: SearchEngine;
  paramOverrides: Record<string, Record<string, string>>;
  settings: AppSettings;
  onHover: () => void;
  onExecute: (item: DropdownItem, forceNewTab?: boolean) => void;
  onAddEngineChip: (engine: SearchEngine, clearMode: "all" | "trigger") => void;
}

export function SuggestionRow({
  item,
  isActive,
  mode,
  selectedEngines,
  defaultEngine,
  paramOverrides,
  settings,
  onHover,
  onExecute,
  onAddEngineChip,
}: SuggestionRowProps) {
  const rowCls = cn(
    "ms-row flex w-full items-center gap-3 rounded-inner px-3 py-2 text-left text-sm",
    isActive
      ? "bg-surface-active text-foreground shadow-[inset_0_0_0_1px_var(--ring)]"
      : "text-foreground hover:bg-surface-hover",
  );

  if (
    item.kind === "calc" ||
    item.kind === "utility-loading" ||
    item.kind === "utility"
  ) {
    return (
      <UtilitySuggestionRow
        item={item}
        rowCls={rowCls}
        onHover={onHover}
        onExecute={(it) => onExecute(it)}
      />
    );
  }

  if (item.kind === "param-option") {
    return (
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={onHover}
        onClick={() => onExecute(item)}
        className={rowCls}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-accent-soft font-mono text-[11px] font-semibold text-accent uppercase">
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
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={onHover}
        onClick={() => onExecute(item)}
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
            <span className="truncate font-medium">{item.command.label}</span>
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
      <div onMouseEnter={onHover} className={cn(rowCls, "group")}>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onExecute(item)}
          onAuxClick={(e) => {
            if (e.button === 1) onExecute(item, true);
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
              <span className="ms-kbd">{item.engine.shortcut}</span>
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
              onAddEngineChip(
                item.engine,
                mode.type === "multi-trigger" ? "trigger" : "all",
              )
            }
            title={`Add ${item.engine.name} to multi-search`}
            aria-label={`Add ${item.engine.name}`}
            className="ms-btn flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-60 hover:bg-muted hover:text-accent hover:opacity-100"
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
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={onHover}
        onClick={(e) => onExecute(item, e.ctrlKey || e.metaKey || e.shiftKey)}
        onAuxClick={(e) => {
          if (e.button === 1) onExecute(item, true);
        }}
        className={rowCls}
      >
        <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        <span className="shrink-0 text-[11px] text-subtle tabular-nums">
          {formatRelativeTime(item.entry.timestamp)}
        </span>
      </button>
    );
  }

  if (item.kind === "bookmark") {
    return (
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={onHover}
        onClick={(e) => onExecute(item, e.ctrlKey || e.metaKey || e.shiftKey)}
        onAuxClick={(e) => {
          if (e.button === 1) onExecute(item, true);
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
        <span className="max-w-50 truncate font-mono text-[11px] text-subtle">
          {item.bookmark.url.replace(/^https?:\/\//, "")}
        </span>
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-subtle" />
      </button>
    );
  }

  if (item.kind === "save-bookmark") {
    return (
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={onHover}
        onClick={() => onExecute(item)}
        className={rowCls}
      >
        <BookmarkPlus className="h-4 w-4 shrink-0 text-accent" />
        <span className="min-w-0 flex-1 truncate">
          Save bookmark:{" "}
          <span className="font-mono text-xs text-accent">{item.url}</span>
        </span>
        <span className="ms-kbd">↵</span>
      </button>
    );
  }

  if (item.kind === "note-action") {
    return (
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={onHover}
        onClick={() => onExecute(item)}
        className={rowCls}
      >
        <StickyNote className="h-4 w-4 shrink-0 text-accent" />
        <span className="min-w-0 flex-1 truncate">
          Save note:{" "}
          <span className="text-muted-foreground">"{item.content}"</span>
        </span>
        <span className="ms-kbd">↵</span>
      </button>
    );
  }

  if (item.kind === "note") {
    return (
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={onHover}
        onClick={() => onExecute(item)}
        className={rowCls}
      >
        <StickyNote className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate">{item.note.content}</span>
        <span className="text-[11px] text-subtle">Copy</span>
      </button>
    );
  }

  if (item.kind === "preset") {
    return (
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={onHover}
        onClick={() => onExecute(item, true)}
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
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={onHover}
        onClick={(e) => onExecute(item, e.ctrlKey || e.metaKey || e.shiftKey)}
        className={rowCls}
      >
        <Globe className="h-4 w-4 shrink-0 text-accent" />
        <span className="min-w-0 flex-1 truncate">
          Open <span className="font-mono text-xs text-accent">{item.url}</span>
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
    const opt = chosenParam.options?.find((o) => o.value === val);
    return {
      engineId: eng.id,
      paramLabel: chosenParam.label,
      optionLabel: opt?.label ?? val,
    };
  })();

  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onMouseEnter={onHover}
      onClick={(e) => onExecute(item, e.ctrlKey || e.metaKey || e.shiftKey)}
      className={rowCls}
    >
      <Search className="h-4 w-4 shrink-0 text-accent" />
      <span className="min-w-0 flex-1 truncate">
        {stepLabel?.engineId === "translate" ? (
          <>
            Translate{" "}
            <span className="font-medium text-foreground">"{item.query}"</span>{" "}
            to{" "}
            <span className="font-medium text-accent">
              {stepLabel.optionLabel}
            </span>{" "}
            on <span className="text-muted-foreground">Google Translate</span>
          </>
        ) : (
          <>
            Search{" "}
            <span className="font-medium text-foreground">"{item.query}"</span>{" "}
            on{" "}
            <span className="text-accent">
              {selectedEngines.length > 0
                ? selectedEngines.map((e) => e.name).join(" + ")
                : defaultEngine.name}
            </span>
            {stepLabel && (
              <span className="text-muted-foreground">
                {" "}
                ({stepLabel.paramLabel}: {stepLabel.optionLabel})
              </span>
            )}
          </>
        )}
      </span>
      <span className="ms-kbd">↵</span>
    </button>
  );
}
