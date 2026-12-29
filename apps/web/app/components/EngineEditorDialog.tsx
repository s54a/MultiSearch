import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ENGINE_CATEGORIES } from "@/lib/default-engines";
import type { EngineCategory, EngineParam, SearchEngine } from "@/lib/types";
import { detectTemplateParams } from "@/lib/url-builder";
import { createId, ensureAbsoluteUrl } from "@/lib/utils";

import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Switch } from "./ui/switch";

interface EngineEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingEngine: SearchEngine | null;
  onSave: (engine: SearchEngine) => void;
}

export function EngineEditorDialog({
  open,
  onOpenChange,
  editingEngine,
  onSave,
}: EngineEditorDialogProps) {
  const [name, setName] = useState("");
  const [shortcut, setShortcut] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState<EngineCategory>("Custom");
  const [directOnly, setDirectOnly] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [aliases, setAliases] = useState("");
  const [params, setParams] = useState<EngineParam[]>([]);

  useEffect(() => {
    if (!open) return;
    if (editingEngine) {
      setName(editingEngine.name);
      setShortcut(editingEngine.shortcut);
      setUrl(editingEngine.url);
      setCategory(editingEngine.category);
      setDirectOnly(Boolean(editingEngine.directOnly));
      setPinned(Boolean(editingEngine.pinned));
      setAliases((editingEngine.aliases ?? []).join(", "));
      setParams(editingEngine.params ?? []);
    } else {
      setName("");
      setShortcut("");
      setUrl("");
      setCategory("Custom");
      setDirectOnly(false);
      setPinned(false);
      setAliases("");
      setParams([]);
    }
  }, [open, editingEngine]);

  const detectedKeys = detectTemplateParams(url);

  const syncDetectedParams = () => {
    const existing = new Map(params.map((p) => [p.key, p]));
    const next: EngineParam[] = detectedKeys.map(
      (key) =>
        existing.get(key) ?? {
          key,
          label: key[0].toUpperCase() + key.slice(1),
          defaultValue: "",
          options: [],
        },
    );
    setParams(next);
  };

  const addParam = () => {
    setParams((prev) => [
      ...prev,
      { key: "sort", label: "Sort", defaultValue: "", options: [] },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanShortcut = shortcut.trim().toLowerCase();
    const cleanUrl = ensureAbsoluteUrl(url);

    if (!cleanName || !cleanShortcut || !cleanUrl) {
      toast.error("Name, shortcut, and URL are required");
      return;
    }

    const parsedAliases = aliases
      .split(",")
      .map((a) => a.trim().toLowerCase())
      .filter(Boolean);

    const engine: SearchEngine = {
      id: editingEngine?.id ?? createId("eng"),
      name: cleanName,
      shortcut: cleanShortcut,
      url: cleanUrl,
      category,
      directOnly:
        directOnly ||
        (!cleanUrl.includes("%s") && !cleanUrl.includes("{query}")),
      pinned,
      isCustom: editingEngine?.isCustom ?? true,
      aliases: parsedAliases.length > 0 ? parsedAliases : undefined,
      params:
        params.filter((p) => p.key.trim()).length > 0 ? params : undefined,
      usageCount: editingEngine?.usageCount ?? 0,
    };

    onSave(engine);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(94vw,560px)]">
        <DialogHeader>
          <DialogTitle>
            {editingEngine
              ? `Edit "${editingEngine.name}"`
              : "Add custom engine"}
          </DialogTitle>
          <DialogDescription>
            Use <code className="font-mono text-accent">%s</code> or{" "}
            <code className="font-mono text-accent">{"{query}"}</code> for the
            query, plus optional multi-params like{" "}
            <code className="font-mono text-accent">{"{sort}"}</code>.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="ms-scroll flex flex-col gap-4 overflow-y-auto px-6 py-5"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-muted-foreground">
                Name
              </span>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. YouTube Channel"
                required
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Shortcut
              </span>
              <Input
                value={shortcut}
                onChange={(e) => setShortcut(e.target.value)}
                placeholder="e.g. v"
                className="font-mono"
                required
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              URL Template
            </span>
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/@%s/videos"
              className="font-mono text-xs"
              required
            />
            {detectedKeys.length > 0 &&
              detectedKeys.some((k) => !params.some((p) => p.key === k)) && (
                <button
                  type="button"
                  onClick={syncDetectedParams}
                  className="self-start text-[11px] font-medium text-accent hover:underline"
                >
                  Detected {detectedKeys.map((k) => `{${k}}`).join(", ")}. Add
                  as editable params
                </button>
              )}
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Category
              </span>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as EngineCategory)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {ENGINE_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Aliases (comma-separated)
              </span>
              <Input
                value={aliases}
                onChange={(e) => setAliases(e.target.value)}
                placeholder="channel, youtuber"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-6 rounded-inner bg-muted px-4 py-3 shadow-[0_0_0_1px_var(--border)]">
            <label className="flex items-center gap-2.5 text-xs">
              <Switch checked={directOnly} onCheckedChange={setDirectOnly} />
              <span>Direct link only (no query)</span>
            </label>
            <label className="flex items-center gap-2.5 text-xs">
              <Switch checked={pinned} onCheckedChange={setPinned} />
              <span>Pin to quick dock</span>
            </label>
          </div>

          {/* Multi-param builder */}
          {!directOnly && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Extra URL parameters (optional)
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={addParam}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add param
                </Button>
              </div>
              {params.map((param, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2"
                >
                  <Input
                    value={param.key}
                    onChange={(e) =>
                      setParams((prev) =>
                        prev.map((p, i) =>
                          i === idx ? { ...p, key: e.target.value } : p,
                        ),
                      )
                    }
                    placeholder="key (sort)"
                    className="h-8 font-mono text-xs"
                  />
                  <Input
                    value={param.label}
                    onChange={(e) =>
                      setParams((prev) =>
                        prev.map((p, i) =>
                          i === idx ? { ...p, label: e.target.value } : p,
                        ),
                      )
                    }
                    placeholder="Label"
                    className="h-8 text-xs"
                  />
                  <Input
                    value={param.defaultValue}
                    onChange={(e) =>
                      setParams((prev) =>
                        prev.map((p, i) =>
                          i === idx
                            ? { ...p, defaultValue: e.target.value }
                            : p,
                        ),
                      )
                    }
                    placeholder="Default value"
                    className="h-8 font-mono text-xs"
                  />
                  <Button
                    type="button"
                    variant="danger"
                    size="icon-sm"
                    onClick={() =>
                      setParams((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Remove param"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              {editingEngine ? "Save changes" : "Add engine"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
