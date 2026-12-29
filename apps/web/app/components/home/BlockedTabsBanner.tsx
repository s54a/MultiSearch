import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

export interface BlockedTarget {
  label: string;
  url: string;
}

export interface BlockedTabsBannerProps {
  blockedTargets: BlockedTarget[];
  onDismiss: () => void;
}

export function BlockedTabsBanner({
  blockedTargets,
  onDismiss,
}: BlockedTabsBannerProps) {
  return (
    <AnimatePresence>
      {blockedTargets.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className="ms-surface-elevated ms-dropdown-shell mt-6 w-full max-w-135 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-accent">
                Browser blocked {blockedTargets.length} extra tab
                {blockedTargets.length === 1 ? "" : "s"}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Allow pop-ups once for this site to open multi-engine searches
                together, or click below:
              </p>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss popup notice"
              className="ms-btn flex h-7 w-7 items-center justify-center rounded-chip text-muted-foreground hover:bg-surface-hover"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {blockedTargets.map((target) => (
              <a
                key={target.url}
                href={target.url}
                target="_blank"
                rel="noopener noreferrer"
                className="ms-btn inline-flex items-center gap-1.5 rounded-chip bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent hover:opacity-85"
              >
                Open {target.label}
              </a>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
