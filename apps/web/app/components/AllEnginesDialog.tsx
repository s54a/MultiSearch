import {
  Check,
  Edit3,
  ExternalLink,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ENGINE_CATEGORIES } from "@/lib/default-engines";
import { matchEngines } from "@/lib/fuzzy";
import { launchTargets } from "@/lib/launcher";
import type { SearchEngine } from "@/lib/types";
import { buildEngineUrl } from "@/lib/url-builder";
import { cn } from "@/lib/utils";
import { BrandMark } from "./BrandMark";
import { EngineIcon } from "./EngineIcon";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";

interface AllEnginesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  engines: SearchEngine[];
  defaultEngineId: string;
  accentColor?: string;
  borderRadius?: number;
  cacheFaviconsLocally: boolean;
  initialQuery: string;
  onSetDefault: (id: string) => void;
  onTogglePin: (id: string) => void;
  onAddNew: () => void;
  onEdit: (engine: SearchEngine) => void;
  onDelete: (id: string) => void;
  onResetDefaults: () => void;
  onApplyToBar: (engineIds: string[], query: string) => void;
  onRecordSearch: (query: string, engineIds: string[], urls: string[]) => void;
  onPopupBlocked: (blocked: { label: string; url: string }[]) => void;
}

export function AllEnginesDialog({
  open,
  onOpenChange,
  engines,
  defaultEngineId,
  accentColor,
  borderRadius,
  cacheFaviconsLocally,
  initialQuery,
  onSetDefault,
  onTogglePin,
  onAddNew,
  onEdit,
  onDelete,
  onResetDefaults,
  onApplyToBar,
  onRecordSearch,
  onPopupBlocked,
}: AllEnginesDialogProps) {
  const [filter, setFilter] = useState("");
  const [queryText, setQueryText] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const categories = useMemo(() => {
    const present = new Set(engines.map((e) => e.category));
    return ["All", ...ENGINE_CATEGORIES.filter((c) => present.has(c))];
  }, [engines]);

  const visible = useMemo(() => {
    const byCat =
      activeCategory === "All"
        ? engines
        : engines.filter((e) => e.category === activeCategory);
    if (!filter.trim()) return byCat;
    return matchEngines(byCat, filter, byCat.length).map((r) => r.item);
  }, [engines, activeCategory, filter]);

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const launchEngine = (engine: SearchEngine, forceNewTab: boolean) => {
    const url = buildEngineUrl(engine, queryText);
    onRecordSearch(queryText.trim(), [engine.id], [url]);
    launchTargets([{ label: engine.name, url }], forceNewTab);
  };

  const launchSelected = () => {
    const chosen = selectedIds
      .map((id) => engines.find((e) => e.id === id))
      .filter((e): e is SearchEngine => Boolean(e));
    if (chosen.length === 0) return;
    const targets = chosen.map((e) => ({
      label: e.name,
      url: buildEngineUrl(e, queryText),
    }));
    onRecordSearch(
      queryText.trim(),
      chosen.map((e) => e.id),
      targets.map((t) => t.url),
    );
    const res = launchTargets(targets, true);
    if (res.blocked.length > 0) onPopupBlocked(res.blocked);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setQueryText(initialQuery);
        onOpenChange(next);
      }}
    >
      <DialogContent className="h-[min(86vh,740px)] w-[min(95vw,920px)]">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-4">
            <div className="flex items-center gap-3">
              <BrandMark
                accent={accentColor}
                borderRadius={borderRadius}
                size={28}
              />
              <div>
                <DialogTitle>All Search Engines ({engines.length})</DialogTitle>
                <DialogDescription>
                  Click any site to search or open, or check multiple sites to
                  launch together.
                </DialogDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={onResetDefaults}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
              <Button size="sm" onClick={onAddNew}>
                <Plus className="h-3.5 w-3.5" />
                Add engine
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Top search query & filter bar */}
        <div className="flex flex-col gap-3 border-b border-border px-6 py-3.5">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Query to send when you click an engine..."
                className="pl-8"
              />
            </div>
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter engines by name, shortcut, or category..."
            />
          </div>

          <div className="ms-scroll flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  "ms-btn shrink-0 rounded-chip px-2.5 py-1 text-xs font-medium",
                  activeCategory === cat
                    ? "bg-accent text-accent-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Engine grid */}
        <div className="ms-scroll flex-1 overflow-y-auto px-6 py-4">
          {visible.length === 0 ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              No engines match "{filter}".
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((engine) => {
                const isSelected = selectedIds.includes(engine.id);
                const isDefault = engine.id === defaultEngineId;
                return (
                  <div
                    key={engine.id}
                    className={cn(
                      "group relative flex flex-col gap-2 rounded-inner bg-muted p-3 shadow-[0_0_0_1px_var(--border)] transition-[background-color,box-shadow] duration-150 hover:bg-surface-hover",
                      isSelected &&
                        "bg-accent-soft shadow-[0_0_0_1.5px_var(--accent)]",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) =>
                          launchEngine(
                            engine,
                            e.ctrlKey || e.metaKey || e.shiftKey,
                          )
                        }
                        onAuxClick={(e) => {
                          if (e.button === 1) launchEngine(engine, true);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <EngineIcon
                          name={engine.name}
                          url={engine.url}
                          iconUrl={engine.iconUrl}
                          cacheLocally={cacheFaviconsLocally}
                          size="lg"
                        />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-medium">
                              {engine.name}
                            </span>
                            {isDefault && (
                              <Star className="h-3 w-3 shrink-0 fill-accent text-accent" />
                            )}
                          </span>
                          <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <span className="font-mono text-accent">
                              {engine.shortcut}
                            </span>
                            <span>·</span>
                            <span>
                              {engine.directOnly
                                ? "Direct link"
                                : engine.category}
                            </span>
                          </span>
                        </span>
                      </button>

                      {/* Multi-select checkbox */}
                      <button
                        type="button"
                        onClick={() => toggleSelected(engine.id)}
                        aria-label={`Select ${engine.name}`}
                        className={cn(
                          "ms-btn flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px]",
                          isSelected
                            ? "bg-accent text-accent-foreground"
                            : "bg-surface-solid text-transparent shadow-[0_0_0_1px_var(--border-strong)] hover:text-muted-foreground",
                        )}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Hover utility strip */}
                    <div className="flex items-center justify-between gap-1 pt-0.5 text-[11px] text-subtle">
                      <span className="truncate font-mono">
                        {engine.url
                          .replace(/^https?:\/\/(www\.)?/, "")
                          .slice(0, 26)}
                      </span>
                      <div className="flex shrink-0 items-center gap-0.5">
                        {!engine.directOnly && (
                          <button
                            type="button"
                            onClick={() => onSetDefault(engine.id)}
                            title="Set as default engine"
                            className="ms-btn flex h-6 w-6 items-center justify-center rounded-[5px] hover:bg-surface-solid hover:text-accent"
                          >
                            <Star
                              className={cn(
                                "h-3 w-3",
                                isDefault && "fill-accent text-accent",
                              )}
                            />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onTogglePin(engine.id)}
                          title={
                            engine.pinned ? "Unpin from dock" : "Pin to dock"
                          }
                          className={cn(
                            "ms-btn flex h-6 w-6 items-center justify-center rounded-[5px] hover:bg-surface-solid",
                            engine.pinned && "text-accent",
                          )}
                        >
                          <Pin className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(engine)}
                          title="Edit engine"
                          className="ms-btn flex h-6 w-6 items-center justify-center rounded-[5px] hover:bg-surface-solid hover:text-foreground"
                        >
                          <Edit3 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(engine.id)}
                          title="Delete engine"
                          className="ms-btn flex h-6 w-6 items-center justify-center rounded-[5px] hover:bg-surface-solid hover:text-danger"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom multi-select launch bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-solid px-6 py-3">
            <span className="text-xs font-medium">
              <span className="tabular-nums text-accent">
                {selectedIds.length}
              </span>{" "}
              engine{selectedIds.length === 1 ? "" : "s"} selected
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds([])}
              >
                Clear
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onApplyToBar(selectedIds, queryText);
                  onOpenChange(false);
                }}
              >
                Send to bar
              </Button>
              <Button size="sm" onClick={launchSelected}>
                <ExternalLink className="h-3.5 w-3.5" />
                Launch {selectedIds.length}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
