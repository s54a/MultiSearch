import { BookmarkPlus, Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import type { SearchEngine } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ParamControlsProps {
  activeParamEngines: SearchEngine[];
  selectedEnginesCount: number;
  paramOverrides: Record<string, Record<string, string>>;
  openParamKey: string | null;
  onOpenParamKeyChange: (key: string | null) => void;
  onParamOverridesChange: React.Dispatch<
    React.SetStateAction<Record<string, Record<string, string>>>
  >;
  onFocusInput: () => void;
  onSavePreset: () => void;
}

export function ParamControls({
  activeParamEngines,
  selectedEnginesCount,
  paramOverrides,
  openParamKey,
  onOpenParamKeyChange,
  onParamOverridesChange,
  onFocusInput,
  onSavePreset,
}: ParamControlsProps) {
  return (
    <AnimatePresence initial={false}>
      {activeParamEngines.length > 0 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ type: "spring", duration: 0.22, bounce: 0 }}
          className="overflow-hidden"
        >
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
            {activeParamEngines.map((eng) =>
              (eng.params ?? []).map((param) => {
                const currentVal =
                  paramOverrides[eng.id]?.[param.key] ?? param.defaultValue;
                const currentOpt = param.options?.find(
                  (o) => o.value === currentVal,
                );
                const chipKey = `${eng.id}:${param.key}`;
                const isOpen = openParamKey === chipKey;

                return (
                  <div key={chipKey} className="relative">
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        if (param.requiredStep) {
                          onParamOverridesChange((prev) => {
                            const nextEng = { ...(prev[eng.id] ?? {}) };
                            delete nextEng[param.key];
                            return { ...prev, [eng.id]: nextEng };
                          });
                          onOpenParamKeyChange(null);
                          onFocusInput();
                          return;
                        }
                        onOpenParamKeyChange(isOpen ? null : chipKey);
                      }}
                      className="ms-btn inline-flex items-center gap-1.5 rounded-chip bg-muted px-2 py-1 text-[11px] text-muted-foreground shadow-[0_0_0_1px_var(--border)] hover:text-foreground"
                    >
                      <span className="opacity-70">{eng.name}</span>
                      <span>{param.label}:</span>
                      <span className="font-medium text-accent">
                        {currentOpt?.label ?? currentVal}
                      </span>
                    </button>
                    {isOpen && param.options && (
                      <div className="ms-surface-elevated ms-dropdown-shell absolute top-full left-0 z-40 mt-1.5 min-w-41.25 p-1">
                        {param.options.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              onParamOverridesChange((prev) => ({
                                ...prev,
                                [eng.id]: {
                                  ...(prev[eng.id] ?? {}),
                                  [param.key]: opt.value,
                                },
                              }));
                              onOpenParamKeyChange(null);
                            }}
                            className={cn(
                              "ms-row flex w-full items-center justify-between rounded-chip px-2.5 py-1.5 text-left text-xs",
                              opt.value === currentVal
                                ? "bg-accent-soft text-accent"
                                : "text-foreground hover:bg-surface-hover",
                            )}
                          >
                            {opt.label}
                            {opt.value === currentVal && (
                              <Check className="h-3 w-3" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }),
            )}

            {(selectedEnginesCount >= 2 ||
              Object.keys(paramOverrides).length > 0) && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={onSavePreset}
                className="ms-btn ml-auto inline-flex items-center gap-1 rounded-chip px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground"
              >
                <BookmarkPlus className="h-3 w-3" />
                Save preset
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
