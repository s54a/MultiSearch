import { Download, Monitor, RotateCcw, Trash2, Upload } from "lucide-react";
import { useRef } from "react";

import { cn } from "@/lib/utils";

import { Button } from "../ui/button";
import { TabsContent } from "../ui/tabs";
import type { DataTabProps } from "./types";

export function DataTab({
  importMode,
  onImportModeChange,
  onExportJson,
  onImportJson,
  onClearFaviconCache,
  onResetAllData,
}: DataTabProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <TabsContent
      value="data"
      className="ms-scroll flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5"
    >
      <div className="rounded-inner bg-muted p-4 shadow-[0_0_0_1px_var(--border)]">
        <p className="text-sm font-medium">Export backup JSON</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Includes settings, engines, presets, notes, bookmarks, and history.
        </p>
        <Button size="sm" className="mt-3" onClick={onExportJson}>
          <Download className="h-3.5 w-3.5" />
          Download JSON backup
        </Button>
      </div>

      <div className="rounded-inner bg-muted p-4 shadow-[0_0_0_1px_var(--border)]">
        <p className="text-sm font-medium">Import backup JSON</p>
        <div className="mt-2 flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onImportModeChange("merge")}
            className={cn(
              "ms-btn rounded-chip px-2.5 py-1",
              importMode === "merge"
                ? "bg-accent text-accent-foreground"
                : "bg-surface-solid text-muted-foreground",
            )}
          >
            Merge
          </button>
          <button
            type="button"
            onClick={() => onImportModeChange("replace")}
            className={cn(
              "ms-btn rounded-chip px-2.5 py-1",
              importMode === "replace"
                ? "bg-accent text-accent-foreground"
                : "bg-surface-solid text-muted-foreground",
            )}
          >
            Replace all
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            file.text().then((raw) => {
              onImportJson(raw, importMode);
            });
            e.target.value = "";
          }}
        />
        <Button
          variant="secondary"
          size="sm"
          className="mt-3"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-3.5 w-3.5" />
          Choose JSON file
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <Button variant="secondary" size="sm" onClick={onClearFaviconCache}>
          <Monitor className="h-3.5 w-3.5" />
          Clear favicon cache
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={() => {
            if (
              window.confirm(
                "Reset all MultiSearch data, notes, bookmarks, and wallpapers?",
              )
            ) {
              onResetAllData();
            }
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Reset all local data
        </Button>
        <span className="ml-auto flex items-center gap-1 text-[11px] text-subtle">
          <RotateCcw className="h-3 w-3" /> Local-first v2
        </span>
      </div>
    </TabsContent>
  );
}
