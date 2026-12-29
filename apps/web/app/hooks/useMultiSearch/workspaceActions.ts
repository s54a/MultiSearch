import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";

import type {
  BookmarkItem,
  HistoryEntry,
  NoteItem,
  SavedPreset,
} from "@/lib/types";
import { createId, ensureAbsoluteUrl } from "@/lib/utils";

interface WorkspaceActionDeps {
  setPresets: Dispatch<SetStateAction<SavedPreset[]>>;
  setNotes: Dispatch<SetStateAction<NoteItem[]>>;
  setBookmarks: Dispatch<SetStateAction<BookmarkItem[]>>;
  setHistory: Dispatch<SetStateAction<HistoryEntry[]>>;
}

export function createWorkspaceActions({
  setPresets,
  setNotes,
  setBookmarks,
  setHistory,
}: WorkspaceActionDeps) {
  // ── Presets ─────────────────────────────────────────────────────────
  const savePreset = (
    name: string,
    engineIds: string[],
    query: string,
    paramOverrides?: Record<string, Record<string, string>>,
  ) => {
    const preset: SavedPreset = {
      id: createId("preset"),
      name: name.trim(),
      engineIds,
      query: query.trim(),
      paramOverrides,
      createdAt: Date.now(),
    };
    setPresets((prev) => [preset, ...prev]);
    toast.success(`Saved preset "${preset.name}"`);
  };

  const deletePreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  };

  // ── Notes ───────────────────────────────────────────────────────────
  const addNote = (content: string) => {
    const clean = content.trim();
    if (!clean) return;
    const now = Date.now();
    const note: NoteItem = {
      id: createId("note"),
      content: clean,
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => [note, ...prev]);
    toast.success("Note saved locally");
  };

  const updateNote = (id: string, content: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, content, updatedAt: Date.now() } : n,
      ),
    );
  };

  const togglePinNote = (id: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)),
    );
  };

  const deleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  // ── Bookmarks ───────────────────────────────────────────────────────
  const addBookmark = (title: string, rawUrl: string, tags: string[] = []) => {
    const url = ensureAbsoluteUrl(rawUrl);
    if (!url) return;
    const bookmark: BookmarkItem = {
      id: createId("bm"),
      title: title.trim() || url,
      url,
      tags,
      createdAt: Date.now(),
    };
    setBookmarks((prev) => [bookmark, ...prev]);
    toast.success("Bookmark saved");
  };

  const deleteBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  // ── History ─────────────────────────────────────────────────────────
  const deleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
  };

  const clearHistory = () => {
    setHistory([]);
    toast("Search history cleared");
  };

  return {
    savePreset,
    deletePreset,
    addNote,
    updateNote,
    togglePinNote,
    deleteNote,
    addBookmark,
    deleteBookmark,
    deleteHistoryItem,
    clearHistory,
  };
}
