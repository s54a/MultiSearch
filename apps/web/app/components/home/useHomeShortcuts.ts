import {
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useEffect,
} from "react";

import type { ShortcutMap } from "@/lib/types";
import { matchesShortcut } from "@/lib/utils";

export interface UseHomeShortcutsOptions {
  inputRef: RefObject<HTMLInputElement | null>;
  shortcuts: ShortcutMap;
  zenMode: boolean;
  zenSearchOpen: boolean;
  allEnginesOpen: boolean;
  editorOpen: boolean;
  workspaceOpen: boolean;
  settingsOpen: boolean;
  guideOpen: boolean;
  cycleTheme: () => void;
  setZenSearchOpen: Dispatch<SetStateAction<boolean>>;
  setRawInput: Dispatch<SetStateAction<string>>;
  setMultiPickerOpen: Dispatch<SetStateAction<boolean>>;
  setAllEnginesInitialQuery: Dispatch<SetStateAction<string>>;
  setAllEnginesOpen: Dispatch<SetStateAction<boolean>>;
  setWorkspaceOpen: Dispatch<SetStateAction<boolean>>;
  setSettingsOpen: Dispatch<SetStateAction<boolean>>;
}

export function useHomeShortcuts({
  inputRef,
  shortcuts,
  zenMode,
  zenSearchOpen,
  allEnginesOpen,
  editorOpen,
  workspaceOpen,
  settingsOpen,
  guideOpen,
  cycleTheme,
  setZenSearchOpen,
  setRawInput,
  setMultiPickerOpen,
  setAllEnginesInitialQuery,
  setAllEnginesOpen,
  setWorkspaceOpen,
  setSettingsOpen,
}: UseHomeShortcutsOptions): void {
  // Capture-phase global shortcuts so "/" and Ctrl+K / Cmd+K always focus the bar
  useEffect(() => {
    const focusCommandBar = () => {
      const el = inputRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      el.select();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      const anyDialogOpen =
        allEnginesOpen ||
        editorOpen ||
        workspaceOpen ||
        settingsOpen ||
        guideOpen;

      const sc = shortcuts;

      // Always intercept Ctrl+K / Cmd+K in capture phase (prevents browser omnibox hijack)
      const isCtrlOrCmdK =
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === "k";

      if (isCtrlOrCmdK || matchesShortcut(event, sc.focusSearchAlt)) {
        event.preventDefault();
        event.stopPropagation();
        if (!anyDialogOpen) {
          if (zenMode && !zenSearchOpen) {
            setZenSearchOpen(true);
            window.setTimeout(() => focusCommandBar(), 20);
          } else {
            focusCommandBar();
          }
        }
        return;
      }

      // "/" focuses search bar whenever not typing inside another text input
      if (
        (event.key === "/" &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.altKey) ||
        matchesShortcut(event, sc.focusSearch)
      ) {
        if (!inInput && !anyDialogOpen) {
          event.preventDefault();
          if (zenMode && !zenSearchOpen) {
            setZenSearchOpen(true);
            window.setTimeout(() => focusCommandBar(), 20);
          } else {
            focusCommandBar();
          }
        }
        return;
      }

      // Zen Mode: typing ANY printable key wakes the search bar AND never drops rapid follow-up keys!
      if (
        zenMode &&
        !inInput &&
        !anyDialogOpen &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        event.key.length === 1 &&
        (zenSearchOpen || event.key !== " ")
      ) {
        event.preventDefault();
        const ch = event.key;
        if (!zenSearchOpen) {
          setZenSearchOpen(true);
          setRawInput(ch);
        } else {
          setRawInput((prev) => prev + ch);
        }
        window.requestAnimationFrame(() => {
          const el = inputRef.current;
          if (!el) return;
          el.focus({ preventScroll: true });
          const end = el.value.length;
          el.setSelectionRange(end, end);
        });
        return;
      }

      if (matchesShortcut(event, sc.toggleMultiPicker) && !anyDialogOpen) {
        event.preventDefault();
        setMultiPickerOpen((prev) => !prev);
        focusCommandBar();
        return;
      }

      if (matchesShortcut(event, sc.openAllEngines)) {
        event.preventDefault();
        setAllEnginesInitialQuery("");
        setAllEnginesOpen((prev) => !prev);
        return;
      }

      if (matchesShortcut(event, sc.openWorkspace)) {
        event.preventDefault();
        setWorkspaceOpen((prev) => !prev);
        return;
      }

      if (matchesShortcut(event, sc.openSettings)) {
        event.preventDefault();
        setSettingsOpen((prev) => !prev);
        return;
      }

      if (matchesShortcut(event, sc.cycleTheme)) {
        event.preventDefault();
        cycleTheme();
      }
    };

    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [
    inputRef,
    shortcuts,
    cycleTheme,
    allEnginesOpen,
    editorOpen,
    workspaceOpen,
    settingsOpen,
    guideOpen,
    zenMode,
    zenSearchOpen,
    setZenSearchOpen,
    setRawInput,
    setMultiPickerOpen,
    setAllEnginesInitialQuery,
    setAllEnginesOpen,
    setWorkspaceOpen,
    setSettingsOpen,
  ]);
}
