import { applyAccentColor } from "@/lib/accent";
import { resolveEffectiveAccent, updateDynamicFavicon } from "@/lib/brand";
import { DEFAULT_ENGINES } from "@/lib/default-engines";
import { applyBorderRadius } from "@/lib/radius";
import { CURRENT_SEED_VERSION } from "@/lib/storage";
import type { AppSettings, SearchEngine } from "@/lib/types";

/**
 * Apply one-time additive seed merge and built-in engine param upgrades
 * during client hydration. Mutates `nextSettings.seedVersion` when upgraded.
 */
export function migrateHydratedEngines(
  nextSettings: AppSettings,
  loadedEngines: SearchEngine[],
): SearchEngine[] {
  let nextEngines = loadedEngines;

  // One-time additive seed merge & param upgrades when new default engines ship
  if ((nextSettings.seedVersion ?? 1) < CURRENT_SEED_VERSION) {
    const existingIds = new Set(nextEngines.map((e) => e.id));
    const additions = DEFAULT_ENGINES.filter((e) => !existingIds.has(e.id));
    if (additions.length > 0) {
      const googleIdx = nextEngines.findIndex((e) => e.id === "google");
      if (googleIdx >= 0) {
        nextEngines = [
          ...nextEngines.slice(0, googleIdx + 1),
          ...additions,
          ...nextEngines.slice(googleIdx + 1),
        ];
      } else {
        nextEngines = [...additions, ...nextEngines];
      }
    }
    nextSettings.seedVersion = CURRENT_SEED_VERSION;
  }

  // Ensure built-in Google Translate always has the interactive {tl} language picker
  const defaultTranslate = DEFAULT_ENGINES.find((e) => e.id === "translate");
  if (defaultTranslate) {
    nextEngines = nextEngines.map((e) =>
      e.id === "translate" &&
      !e.isCustom &&
      !e.params?.some((p) => p.requiredStep)
        ? {
            ...e,
            url: defaultTranslate.url,
            aliases: defaultTranslate.aliases,
            params: defaultTranslate.params,
          }
        : e,
    );
  }

  return nextEngines;
}

/**
 * Sync theme attribute, custom accent color, border radius, and live tab favicon to <html>.
 */
export function applyDocumentAppearance(
  theme: AppSettings["theme"],
  accentColor: AppSettings["accentColor"],
  borderRadius: AppSettings["borderRadius"],
): void {
  document.documentElement.dataset.theme = theme;
  applyAccentColor(accentColor, theme);
  applyBorderRadius(borderRadius);
  updateDynamicFavicon(
    resolveEffectiveAccent(theme, accentColor),
    borderRadius,
  );
}
