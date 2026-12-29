import { EngineIcon } from "@/components/EngineIcon";
import type { QuoteItem } from "@/lib/quotes";
import type { SearchEngine } from "@/lib/types";

export interface PinnedDockProps {
  zenMode: boolean;
  showPinnedDock: boolean;
  pinnedEngines: SearchEngine[];
  cacheFaviconsLocally: boolean;
  dropdownOpen: boolean;
  onSelectEngine: (engineId: string) => void;
  showQuote: boolean;
  activeQuote: QuoteItem | null;
  onNextQuote: () => void;
}

export function PinnedDock({
  zenMode,
  showPinnedDock,
  pinnedEngines,
  cacheFaviconsLocally,
  dropdownOpen,
  onSelectEngine,
  showQuote,
  activeQuote,
  onNextQuote,
}: PinnedDockProps) {
  return (
    <>
      {/* Pinned Quick Dock (smoothly hides behind dropdown when options are open) */}
      {!zenMode && showPinnedDock && pinnedEngines.length > 0 && (
        <div
          aria-hidden={dropdownOpen}
          className={
            dropdownOpen
              ? "pointer-events-none mt-7 flex max-w-175 flex-wrap items-center justify-center gap-2 opacity-0 transition-opacity duration-150"
              : "mt-7 flex max-w-175 flex-wrap items-center justify-center gap-2 opacity-100 transition-opacity duration-150"
          }
        >
          {pinnedEngines.map((engine) => (
            <button
              key={engine.id}
              type="button"
              onClick={() => onSelectEngine(engine.id)}
              title={`Search on ${engine.name} (${engine.shortcut})`}
              className="ms-surface ms-btn inline-flex h-9 items-center gap-2 rounded-inner px-3 text-xs font-medium text-foreground shadow-[0_6px_18px_-8px_rgba(0,0,0,0.45),0_0_0_1px_var(--border)] hover:shadow-[0_8px_22px_-8px_rgba(0,0,0,0.5),0_0_0_1px_var(--border-strong)]"
            >
              <EngineIcon
                name={engine.name}
                url={engine.url}
                iconUrl={engine.iconUrl}
                cacheLocally={cacheFaviconsLocally}
                size="sm"
              />
              <span>{engine.name}</span>
              <span className="font-mono text-[10px] text-subtle">
                {engine.shortcut}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Quiet quote in normal mode (click to cycle; hides cleanly behind dropdown) */}
      {!zenMode && showQuote && activeQuote && (
        <button
          type="button"
          aria-hidden={dropdownOpen}
          onClick={onNextQuote}
          title="Click for another quote"
          className={
            dropdownOpen
              ? "pointer-events-none mt-8 max-w-lg text-center opacity-0 transition-opacity duration-150"
              : "mt-8 max-w-lg text-center opacity-100 transition-opacity duration-150 hover:opacity-90"
          }
        >
          <p className="text-xs italic text-muted-foreground/85 sm:text-sm">
            “{activeQuote.text}”
          </p>
          {activeQuote.author && (
            <span className="mt-1 block text-[11px] font-medium tracking-wide text-subtle">
              - {activeQuote.author}
            </span>
          )}
        </button>
      )}
    </>
  );
}
