import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import type { SearchEngine } from "@/lib/types";

import { EngineIcon } from "../EngineIcon";

interface EngineChipTrayProps {
  selectedEngines: SearchEngine[];
  cacheFaviconsLocally: boolean;
  onRemoveEngine: (id: string) => void;
}

export function MultiEngineChipTray({
  selectedEngines,
  cacheFaviconsLocally,
  onRemoveEngine,
}: EngineChipTrayProps) {
  return (
    <AnimatePresence initial={false}>
      {selectedEngines.length >= 2 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ type: "spring", duration: 0.2, bounce: 0 }}
          className="overflow-hidden"
        >
          <div className="mb-2.5 flex flex-wrap items-center gap-1.5 border-b border-border pb-2.5">
            {selectedEngines.map((engine) => (
              <motion.span
                key={engine.id}
                layout
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.88 }}
                transition={{ type: "spring", duration: 0.22, bounce: 0 }}
                className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-chip bg-accent-soft pr-1 pl-1.5 text-xs font-medium text-foreground shadow-[0_0_0_1px_var(--ring)]"
              >
                <EngineIcon
                  name={engine.name}
                  url={engine.url}
                  iconUrl={engine.iconUrl}
                  cacheLocally={cacheFaviconsLocally}
                  size="sm"
                />
                <span className="max-w-30 truncate">{engine.name}</span>
                <button
                  type="button"
                  onClick={() => onRemoveEngine(engine.id)}
                  aria-label={`Remove ${engine.name}`}
                  className="ms-btn flex h-5 w-5 items-center justify-center rounded-[5px] text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.span>
            ))}
            <span className="ml-auto hidden pr-1 text-[11px] font-medium text-subtle tabular-nums sm:inline">
              {selectedEngines.length} engines
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function SingleEngineChip({
  selectedEngines,
  cacheFaviconsLocally,
  onRemoveEngine,
}: EngineChipTrayProps) {
  return (
    <AnimatePresence initial={false}>
      {selectedEngines.length === 1 &&
        selectedEngines.map((engine) => (
          <motion.span
            key={engine.id}
            layout
            initial={{ opacity: 0, scale: 0.85, x: -4 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.85, x: -4 }}
            transition={{ type: "spring", duration: 0.24, bounce: 0 }}
            className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-chip bg-accent-soft pr-1 pl-1.5 text-xs font-medium text-foreground shadow-[0_0_0_1px_var(--ring)]"
          >
            <EngineIcon
              name={engine.name}
              url={engine.url}
              iconUrl={engine.iconUrl}
              cacheLocally={cacheFaviconsLocally}
              size="sm"
            />
            <span className="max-w-35 truncate">{engine.name}</span>
            <button
              type="button"
              onClick={() => onRemoveEngine(engine.id)}
              aria-label={`Remove ${engine.name}`}
              className="ms-btn flex h-5 w-5 items-center justify-center rounded-[5px] text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          </motion.span>
        ))}
    </AnimatePresence>
  );
}
