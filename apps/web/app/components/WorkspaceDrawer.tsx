import {
  Bookmark,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  Pin,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import type { WorkspaceTab } from "@/lib/commands";
import { launchTargets } from "@/lib/launcher";
import type {
  BookmarkItem,
  HistoryEntry,
  NoteItem,
  SavedPreset,
  SearchEngine,
} from "@/lib/types";
import { buildEngineUrl } from "@/lib/url-builder";
import { cn, formatRelativeTime } from "@/lib/utils";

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Textarea } from "./ui/textarea";

interface WorkspaceDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTab?: WorkspaceTab;
  engines: SearchEngine[];
  notes: NoteItem[];
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  presets: SavedPreset[];
  cacheFaviconsLocally: boolean;
  onAddNote: (content: string) => void;
  onTogglePinNote: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onAddBookmark: (title: string, url: string) => void;
  onDeleteBookmark: (id: string) => void;
  onDeleteHistory: (id: string) => void;
  onClearHistory: () => void;
  onDeletePreset: (id: string) => void;
  onRunInBar: (engineIds: string[], query: string) => void;
}

export function WorkspaceDrawer({
  open,
  onOpenChange,
  initialTab = "notes",
  engines,
  notes,
  bookmarks,
  history,
  presets,
  cacheFaviconsLocally,
  onAddNote,
  onTogglePinNote,
  onDeleteNote,
  onAddBookmark,
  onDeleteBookmark,
  onDeleteHistory,
  onClearHistory,
  onDeletePreset,
  onRunInBar,
}: WorkspaceDrawerProps) {
  const [noteDraft, setNoteDraft] = useState("");
  const [bmTitle, setBmTitle] = useState("");
  const [bmUrl, setBmUrl] = useState("");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setActiveTab(initialTab);
    }
    wasOpenRef.current = open;
  }, [open, initialTab]);

  const sortedNotes = [...notes].sort(
    (a, b) =>
      Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
      b.updatedAt - a.updatedAt,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[min(82vh,640px)] w-[min(94vw,660px)]">
        <DialogHeader>
          <DialogTitle>Local Workspace</DialogTitle>
          <DialogDescription>
            Stored privately in your browser. Export anytime from Settings.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as WorkspaceTab)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="border-b border-border px-6 py-3">
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="notes">
                <StickyNote className="h-3.5 w-3.5" />
                Notes ({notes.length})
              </TabsTrigger>
              <TabsTrigger value="bookmarks">
                <Bookmark className="h-3.5 w-3.5" />
                Bookmarks ({bookmarks.length})
              </TabsTrigger>
              <TabsTrigger value="history">
                <Clock className="h-3.5 w-3.5" />
                History ({history.length})
              </TabsTrigger>
              <TabsTrigger value="presets">
                <Link2 className="h-3.5 w-3.5" />
                Presets ({presets.length})
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Notes */}
          <TabsContent
            value="notes"
            className="ms-scroll flex flex-1 flex-col gap-3 overflow-y-auto px-6 py-4"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!noteDraft.trim()) return;
                onAddNote(noteDraft);
                setNoteDraft("");
              }}
              className="flex flex-col gap-2"
            >
              <Textarea
                rows={2}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Write a quick note... (Tip: in the search bar, type n + Space)"
              />
              <Button type="submit" size="sm" className="self-end">
                <Plus className="h-3.5 w-3.5" />
                Save note
              </Button>
            </form>

            {sortedNotes.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                No notes yet.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {sortedNotes.map((note) => (
                  <div
                    key={note.id}
                    className="flex flex-col gap-2 rounded-inner bg-muted p-3 shadow-[0_0_0_1px_var(--border)]"
                  >
                    <p className="text-sm whitespace-pre-wrap">
                      {note.content}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-subtle">
                      <span className="tabular-nums">
                        {formatRelativeTime(note.updatedAt)}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onTogglePinNote(note.id)}
                          aria-label="Pin note"
                          className={cn(note.pinned && "text-accent")}
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => {
                            void navigator.clipboard?.writeText(note.content);
                            toast.success("Copied note");
                          }}
                          aria-label="Copy note"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="danger"
                          size="icon-sm"
                          onClick={() => onDeleteNote(note.id)}
                          aria-label="Delete note"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Bookmarks */}
          <TabsContent
            value="bookmarks"
            className="ms-scroll flex flex-1 flex-col gap-3 overflow-y-auto px-6 py-4"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!bmUrl.trim()) return;
                onAddBookmark(bmTitle, bmUrl);
                setBmTitle("");
                setBmUrl("");
              }}
              className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]"
            >
              <Input
                value={bmTitle}
                onChange={(e) => setBmTitle(e.target.value)}
                placeholder="Title"
              />
              <Input
                value={bmUrl}
                onChange={(e) => setBmUrl(e.target.value)}
                placeholder="https://example.com"
                required
              />
              <Button type="submit" size="default">
                Add
              </Button>
            </form>

            {bookmarks.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                No bookmarks saved yet.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="flex items-center gap-3 rounded-inner bg-muted px-3 py-2.5 shadow-[0_0_0_1px_var(--border)]"
                  >
                    <EngineIcon
                      name={bm.title}
                      url={bm.url}
                      cacheLocally={cacheFaviconsLocally}
                      size="md"
                    />
                    <a
                      href={bm.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-0 flex-1 hover:underline"
                    >
                      <span className="block truncate text-sm font-medium">
                        {bm.title}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-muted-foreground">
                        {bm.url}
                      </span>
                    </a>
                    <Button
                      variant="danger"
                      size="icon-sm"
                      onClick={() => onDeleteBookmark(bm.id)}
                      aria-label="Delete bookmark"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* History */}
          <TabsContent
            value="history"
            className="ms-scroll flex flex-1 flex-col gap-3 overflow-y-auto px-6 py-4"
          >
            {history.length > 0 && (
              <div className="flex justify-end">
                <Button variant="danger" size="sm" onClick={onClearHistory}>
                  Clear history
                </Button>
              </div>
            )}
            {history.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                Your searches will show up here for instant autocomplete.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {history.map((item) => {
                  const labels = item.engineIds
                    .map((id) => engines.find((e) => e.id === id)?.name)
                    .filter(Boolean);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-inner bg-muted px-3 py-2 shadow-[0_0_0_1px_var(--border)]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onRunInBar(item.engineIds, item.query);
                          onOpenChange(false);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span className="block truncate text-sm font-medium">
                          {item.query || item.urls[0]}
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {labels.length > 0 ? labels.join(" + ") : "Direct"} ·{" "}
                          <span className="tabular-nums">
                            {formatRelativeTime(item.timestamp)}
                          </span>
                        </span>
                      </button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() =>
                          launchTargets(
                            item.urls.map((u) => ({
                              label: item.query,
                              url: u,
                            })),
                            true,
                          )
                        }
                        aria-label="Re-open"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="danger"
                        size="icon-sm"
                        onClick={() => onDeleteHistory(item.id)}
                        aria-label="Remove history entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Saved Presets */}
          <TabsContent
            value="presets"
            className="ms-scroll flex flex-1 flex-col gap-2 overflow-y-auto px-6 py-4"
          >
            {presets.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                Save multi-engine searches or sorted e-commerce templates right
                from the command bar.
              </p>
            ) : (
              presets.map((preset) => {
                const targetEngines = preset.engineIds
                  .map((id) => engines.find((e) => e.id === id))
                  .filter((e): e is SearchEngine => Boolean(e));
                return (
                  <div
                    key={preset.id}
                    className="flex items-center justify-between gap-3 rounded-inner bg-muted px-3.5 py-2.5 shadow-[0_0_0_1px_var(--border)]"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {preset.name}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {targetEngines.map((e) => e.name).join(" + ")}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const targets = targetEngines.map((e) => ({
                            label: e.name,
                            url: buildEngineUrl(
                              e,
                              preset.query,
                              preset.paramOverrides?.[e.id],
                            ),
                          }));
                          launchTargets(targets, true);
                        }}
                      >
                        Launch
                      </Button>
                      <Button
                        variant="danger"
                        size="icon-sm"
                        onClick={() => onDeletePreset(preset.id)}
                        aria-label="Delete preset"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
