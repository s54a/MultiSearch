import type { AppSettings } from "../types";
import {
  buildMaintenanceCommands,
  buildSettingsCommands,
  buildWorkspaceAndToggleCommands,
} from "./builtins-general";
import {
  buildAppearancePresetCommands,
  buildThemeCommands,
  buildUnsplashCommand,
} from "./builtins-theme";
import type { BuiltinCommand } from "./types";

export function buildBuiltinCommands(settings: AppSettings): BuiltinCommand[] {
  return [
    ...buildSettingsCommands(),
    ...buildThemeCommands(settings),
    ...buildWorkspaceAndToggleCommands(settings),
    buildUnsplashCommand(settings),
    ...buildMaintenanceCommands(settings),
    ...buildAppearancePresetCommands(settings),
  ];
}
