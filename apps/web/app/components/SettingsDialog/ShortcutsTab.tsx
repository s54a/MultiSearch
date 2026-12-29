import { Keyboard } from "lucide-react";

import { cn, displayShortcut, normalizeShortcutKey } from "@/lib/utils";

import { TabsContent } from "../ui/tabs";
import { SHORTCUT_LABELS } from "./types";
import type { ShortcutsTabProps } from "./types";

export function ShortcutsTab({
  settings,
  recordingKey,
  onRecordingKeyChange,
  onUpdateShortcut,
}: ShortcutsTabProps) {
  return (
    <TabsContent
      value="shortcuts"
      className="ms-scroll flex flex-1 flex-col gap-2.5 overflow-y-auto px-6 py-5"
    >
      <p className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
        <Keyboard className="h-3.5 w-3.5" />
        Click any binding, then press your preferred key combination.
      </p>
      {SHORTCUT_LABELS.map(({ key, label }) => {
        const isRecording = recordingKey === key;
        return (
          <div
            key={key}
            className="flex items-center justify-between gap-4 rounded-inner bg-muted px-4 py-2.5 shadow-[0_0_0_1px_var(--border)]"
          >
            <span className="text-sm">{label}</span>
            <button
              type="button"
              onClick={() => onRecordingKeyChange(isRecording ? null : key)}
              onKeyDown={(e) => {
                if (!isRecording) return;
                e.preventDefault();
                e.stopPropagation();
                if (e.key === "Escape") {
                  onRecordingKeyChange(null);
                  return;
                }
                const next = normalizeShortcutKey(e.nativeEvent);
                if (next && !["Ctrl", "Meta", "Alt", "Shift"].includes(next)) {
                  onUpdateShortcut(key, next);
                  onRecordingKeyChange(null);
                }
              }}
              className={cn(
                "ms-btn min-w-24 rounded-chip px-3 py-1 font-mono text-xs font-medium",
                isRecording
                  ? "bg-accent text-accent-foreground"
                  : "bg-surface-solid text-foreground shadow-[0_0_0_1px_var(--border-strong)]",
              )}
            >
              {isRecording
                ? "Press key..."
                : displayShortcut(settings.shortcuts[key])}
            </button>
          </div>
        );
      })}
    </TabsContent>
  );
}
