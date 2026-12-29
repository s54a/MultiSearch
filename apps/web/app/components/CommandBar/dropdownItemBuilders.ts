import { matchEngines, matchText } from "@/lib/fuzzy";
import type {
  BookmarkItem,
  HistoryEntry,
  NoteItem,
  SearchEngine,
} from "@/lib/types";
import { ensureAbsoluteUrl, isLikelyUrl } from "@/lib/utils";

import type { CommandBarMode, DropdownItem, PendingStep } from "./types";

interface ModeItemsArgs {
  mode: CommandBarMode;
  cap: number;
  selectedSet: Set<string>;
  engines: SearchEngine[];
  history: HistoryEntry[];
  bookmarks: BookmarkItem[];
  notes: NoteItem[];
  pendingStep: PendingStep | null;
}

/**
 * Returns dropdown items for dedicated non-search modes (note, bookmark,
 * history, multi-engine trigger/picker, required param-step picker), or `null`
 * when in standard search mode.
 */
export function buildModeDropdownItems({
  mode,
  cap,
  selectedSet,
  engines,
  history,
  bookmarks,
  notes,
  pendingStep,
}: ModeItemsArgs): DropdownItem[] | null {
  const list: DropdownItem[] = [];

  // 1. Note capture mode ("n ")
  if (mode.type === "note") {
    if (mode.text.trim()) {
      list.push({
        kind: "note-action",
        id: "note-save",
        content: mode.text.trim(),
      });
    }
    const filteredNotes = notes
      .filter((n) =>
        mode.text.trim()
          ? matchText(mode.text.trim(), n.content) !== null
          : true,
      )
      .slice(0, cap - list.length);
    for (const note of filteredNotes) {
      list.push({ kind: "note", id: `note-${note.id}`, note });
    }
    return list;
  }

  // 2. Bookmark mode ("b ")
  if (mode.type === "bookmark") {
    const q = mode.text.trim();
    if (q && isLikelyUrl(q)) {
      list.push({
        kind: "save-bookmark",
        id: "bm-save-url",
        url: ensureAbsoluteUrl(q),
      });
    }
    const matched = bookmarks
      .filter((bm) =>
        q
          ? matchText(q, bm.title) !== null || matchText(q, bm.url) !== null
          : true,
      )
      .slice(0, cap - list.length);
    for (const bm of matched) {
      list.push({ kind: "bookmark", id: `bm-${bm.id}`, bookmark: bm });
    }
    return list;
  }

  // 3. History mode ("h ")
  if (mode.type === "history") {
    const q = mode.text.trim();
    const matched = history
      .filter((h) => (q ? matchText(q, h.query) !== null : true))
      .slice(0, cap);
    for (const entry of matched) {
      list.push({
        kind: "history",
        id: `hist-${entry.id}`,
        entry,
        label: entry.query || entry.urls[0] || "Search",
      });
    }
    return list;
  }

  // 4. Multi-engine trigger mode (`!fl` or Alt+E picker)
  if (mode.type === "multi-trigger" || mode.type === "multi-picker") {
    const hits = matchEngines(engines, mode.engineQuery, cap, selectedSet);
    for (const hit of hits) {
      list.push({
        kind: "engine",
        id: `eng-${hit.item.id}`,
        engine: hit.item,
        indices: hit.indices,
      });
    }
    return list;
  }

  // 4b. Required step-by-step param picker (e.g. pick target language for Google Translate!)
  if (mode.type === "param-step" && pendingStep) {
    const q = mode.engineQuery.toLowerCase();
    const opts = pendingStep.param.options ?? [];
    const scored = opts
      .map((opt) => {
        if (!q) return { opt, score: 1 };
        const labelLower = opt.label.toLowerCase();
        const valLower = opt.value.toLowerCase();
        if (valLower === q || labelLower === q) return { opt, score: 260 };
        if (valLower.startsWith(q)) return { opt, score: 210 };
        if (labelLower.startsWith(q)) return { opt, score: 200 };
        if (opt.aliases?.some((a) => a.toLowerCase() === q)) {
          return { opt, score: 195 };
        }
        if (opt.aliases?.some((a) => a.toLowerCase().startsWith(q))) {
          return { opt, score: 170 };
        }
        const fuzzyScore = matchText(q, labelLower);
        if (fuzzyScore !== null) return { opt, score: fuzzyScore + 40 };
        if (opt.aliases?.some((a) => matchText(q, a.toLowerCase()) !== null)) {
          return { opt, score: 60 };
        }
        return null;
      })
      .filter(
        (entry): entry is { opt: (typeof opts)[number]; score: number } =>
          entry !== null,
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.max(cap, 8));

    for (const { opt } of scored) {
      list.push({
        kind: "param-option",
        id: `param-${pendingStep.engine.id}-${pendingStep.param.key}-${opt.value}`,
        engineId: pendingStep.engine.id,
        paramKey: pendingStep.param.key,
        label: opt.label,
        value: opt.value,
      });
    }
    return list;
  }

  return null;
}
