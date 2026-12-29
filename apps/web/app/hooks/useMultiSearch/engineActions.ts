import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";

import { DEFAULT_ENGINES } from "@/lib/default-engines";
import type { AppSettings, HistoryEntry, SearchEngine } from "@/lib/types";
import { createId } from "@/lib/utils";

import { MAX_HISTORY } from "./constants";

interface EngineActionDeps {
  settings: AppSettings;
  engines: SearchEngine[];
  setEngines: Dispatch<SetStateAction<SearchEngine[]>>;
  setHistory: Dispatch<SetStateAction<HistoryEntry[]>>;
  updateSettings: (patch: Partial<AppSettings>) => void;
}

export function createEngineActions({
  settings,
  engines,
  setEngines,
  setHistory,
  updateSettings,
}: EngineActionDeps) {
  const saveEngine = (engine: SearchEngine) => {
    setEngines((prev) => {
      const exists = prev.some((e) => e.id === engine.id);
      if (exists) {
        return prev.map((e) => (e.id === engine.id ? engine : e));
      }
      return [engine, ...prev];
    });
    toast.success(`Saved "${engine.name}"`);
  };

  const deleteEngine = (id: string) => {
    if (settings.defaultEngineId === id) {
      const fallback = engines.find((e) => e.id !== id && !e.directOnly);
      if (fallback) {
        updateSettings({ defaultEngineId: fallback.id });
      }
    }
    setEngines((prev) => prev.filter((e) => e.id !== id));
    toast("Engine removed");
  };

  const togglePinEngine = (id: string) => {
    setEngines((prev) =>
      prev.map((e) => (e.id === id ? { ...e, pinned: !e.pinned } : e)),
    );
  };

  const resetEngines = () => {
    setEngines(DEFAULT_ENGINES);
    updateSettings({ defaultEngineId: "google" });
    toast.success("Restored default engines");
  };

  const recordSearch = (query: string, engineIds: string[], urls: string[]) => {
    const clean = query.trim();
    if (engineIds.length > 0) {
      const idSet = new Set(engineIds);
      setEngines((prev) =>
        prev.map((e) =>
          idSet.has(e.id) ? { ...e, usageCount: (e.usageCount ?? 0) + 1 } : e,
        ),
      );
    }
    if (!clean && urls.length === 0) return;
    const entry: HistoryEntry = {
      id: createId("hist"),
      query: clean,
      engineIds,
      urls,
      timestamp: Date.now(),
    };
    setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY));
  };

  return {
    saveEngine,
    deleteEngine,
    togglePinEngine,
    resetEngines,
    recordSearch,
  };
}
