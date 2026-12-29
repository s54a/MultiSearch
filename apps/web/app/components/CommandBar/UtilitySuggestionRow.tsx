import { Calculator, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

import { UtilityGlyph } from "./CommandBarGlyphs";
import type { DropdownItem } from "./types";

type UtilityDropdownItem = Extract<
  DropdownItem,
  { kind: "calc" | "utility-loading" | "utility" }
>;

interface UtilitySuggestionRowProps {
  item: UtilityDropdownItem;
  rowCls: string;
  onHover: () => void;
  onExecute: (item: DropdownItem) => void;
}

export function UtilitySuggestionRow({
  item,
  rowCls,
  onHover,
  onExecute,
}: UtilitySuggestionRowProps) {
  if (item.kind === "calc") {
    return (
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={onHover}
        onClick={() => onExecute(item)}
        className={rowCls}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-accent-soft text-accent">
          <Calculator className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-mono text-base font-semibold text-accent tabular-nums">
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
      <div className={cn(rowCls, "cursor-default")}>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-accent-soft text-accent">
          <Loader2 className="h-4 w-4 animate-spin" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-muted-foreground">
            {item.query.label}
          </span>
        </span>
        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-subtle uppercase">
          {item.query.kind}
        </span>
      </div>
    );
  }

  const r = item.result;
  return (
    <div onMouseEnter={onHover} className={cn(rowCls, "items-start py-2.5")}>
      <UtilityGlyph result={r} />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onExecute(item)}
          className="w-full text-left"
        >
          <span className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "font-mono text-sm font-semibold text-accent tabular-nums",
                r.kind === "dictionary"
                  ? "leading-snug whitespace-normal"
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
                  void navigator.clipboard?.writeText(m.value);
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
          onClick={() => onExecute(item)}
          className="ms-kbd shrink-0"
        >
          Copy
        </button>
      )}
    </div>
  );
}
