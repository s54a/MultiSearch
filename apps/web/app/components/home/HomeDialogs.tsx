import type { Dispatch, RefObject, SetStateAction } from "react";

import { AllEnginesDialog } from "@/components/AllEnginesDialog";
import { EngineEditorDialog } from "@/components/EngineEditorDialog";
import { GuideDialog } from "@/components/GuideDialog";
import { SettingsDialog } from "@/components/SettingsDialog";
import { WorkspaceDrawer } from "@/components/WorkspaceDrawer";
import type { useMultiSearch } from "@/hooks/useMultiSearch";
import type { SettingsTab, WorkspaceTab } from "@/lib/commands";
import type { SearchEngine } from "@/lib/types";

import type { BlockedTarget } from "./BlockedTabsBanner";

export interface HomeDialogsProps {
  ms: ReturnType<typeof useMultiSearch>;
  effectiveAccent: string;
  inputRef: RefObject<HTMLInputElement | null>;
  allEnginesOpen: boolean;
  setAllEnginesOpen: Dispatch<SetStateAction<boolean>>;
  allEnginesInitialQuery: string;
  editorOpen: boolean;
  setEditorOpen: Dispatch<SetStateAction<boolean>>;
  editingEngine: SearchEngine | null;
  setEditingEngine: Dispatch<SetStateAction<SearchEngine | null>>;
  workspaceOpen: boolean;
  setWorkspaceOpen: Dispatch<SetStateAction<boolean>>;
  workspaceTab: WorkspaceTab;
  settingsOpen: boolean;
  setSettingsOpen: Dispatch<SetStateAction<boolean>>;
  settingsTab: SettingsTab;
  guideOpen: boolean;
  setGuideOpen: Dispatch<SetStateAction<boolean>>;
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  setRawInput: Dispatch<SetStateAction<string>>;
  setZenSearchOpen: Dispatch<SetStateAction<boolean>>;
  setBlockedTargets: Dispatch<SetStateAction<BlockedTarget[]>>;
  applyDraft: (engineIds: string[], query: string) => void;
}

export function HomeDialogs({
  ms,
  effectiveAccent,
  inputRef,
  allEnginesOpen,
  setAllEnginesOpen,
  allEnginesInitialQuery,
  editorOpen,
  setEditorOpen,
  editingEngine,
  setEditingEngine,
  workspaceOpen,
  setWorkspaceOpen,
  workspaceTab,
  settingsOpen,
  setSettingsOpen,
  settingsTab,
  guideOpen,
  setGuideOpen,
  setSelectedIds,
  setRawInput,
  setZenSearchOpen,
  setBlockedTargets,
  applyDraft,
}: HomeDialogsProps) {
  return (
    <>
      <AllEnginesDialog
        open={allEnginesOpen}
        onOpenChange={setAllEnginesOpen}
        engines={ms.engines}
        defaultEngineId={ms.settings.defaultEngineId}
        accentColor={effectiveAccent}
        borderRadius={ms.settings.borderRadius}
        cacheFaviconsLocally={ms.settings.cacheFaviconsLocally}
        initialQuery={allEnginesInitialQuery}
        onSetDefault={(id) => ms.updateSettings({ defaultEngineId: id })}
        onTogglePin={ms.togglePinEngine}
        onAddNew={() => {
          setEditingEngine(null);
          setEditorOpen(true);
        }}
        onEdit={(engine) => {
          setEditingEngine(engine);
          setEditorOpen(true);
        }}
        onDelete={ms.deleteEngine}
        onResetDefaults={ms.resetEngines}
        onApplyToBar={applyDraft}
        onRecordSearch={ms.recordSearch}
        onPopupBlocked={setBlockedTargets}
      />

      <EngineEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        editingEngine={editingEngine}
        onSave={ms.saveEngine}
      />

      <WorkspaceDrawer
        open={workspaceOpen}
        onOpenChange={setWorkspaceOpen}
        initialTab={workspaceTab}
        engines={ms.engines}
        notes={ms.notes}
        bookmarks={ms.bookmarks}
        history={ms.history}
        presets={ms.presets}
        cacheFaviconsLocally={ms.settings.cacheFaviconsLocally}
        onAddNote={ms.addNote}
        onTogglePinNote={ms.togglePinNote}
        onDeleteNote={ms.deleteNote}
        onAddBookmark={ms.addBookmark}
        onDeleteBookmark={ms.deleteBookmark}
        onDeleteHistory={ms.deleteHistoryItem}
        onClearHistory={ms.clearHistory}
        onDeletePreset={ms.deletePreset}
        onRunInBar={applyDraft}
      />

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        initialTab={settingsTab}
        settings={ms.settings}
        engines={ms.engines}
        onUpdateSettings={ms.updateSettings}
        onSetTheme={ms.setTheme}
        onUpdateWallpaper={ms.updateWallpaper}
        onUploadWallpaper={ms.uploadWallpaperFile}
        onClearUploadedWallpaper={ms.clearUploadedWallpaper}
        onSaveCustomWallpaper={ms.saveCustomWallpaper}
        onDeleteCustomWallpaper={ms.deleteCustomWallpaper}
        onLoadUnsplash={ms.loadUnsplashWallpaper}
        unsplashLoading={ms.unsplashLoading}
        onUpdateShortcut={ms.updateShortcut}
        onExportJson={ms.exportDataJson}
        onImportJson={ms.importDataJson}
        onClearFaviconCache={ms.clearFaviconCache}
        onResetAllData={ms.resetAllData}
      />

      <GuideDialog
        open={guideOpen}
        onOpenChange={setGuideOpen}
        accentColor={effectiveAccent}
        borderRadius={ms.settings.borderRadius}
        onTryExample={(example) => {
          setSelectedIds([]);
          setRawInput(example);
          if (ms.settings.zenMode) setZenSearchOpen(true);
          window.setTimeout(() => {
            const el = inputRef.current;
            if (!el) return;
            el.focus({ preventScroll: true });
            const end = el.value.length;
            el.setSelectionRange(end, end);
          }, 30);
        }}
      />
    </>
  );
}
