import { clampBorderRadius } from "../radius";
import type { BuiltinCommand, MatchedCommand } from "./types";

/**
 * Matches built-in commands conservatively (prefix / token-prefix) so normal
 * web queries like "new york" or "study" are never hijacked.
 */
export function matchCommands(
  commands: BuiltinCommand[],
  rawQuery: string,
  limit = 5,
): MatchedCommand[] {
  const query = rawQuery.trim().toLowerCase();
  if (query.length < 3) return [];

  const tokens = query.split(/\s+/).filter(Boolean);
  const results: MatchedCommand[] = [];

  // Dynamic custom border radius: "radius 4", "border 14", "border radius 6"
  const customRadMatch =
    /^(?:border\s+)?(?:radius|border|corner|round)\s+(\d{1,2})(?:px)?$/i.exec(
      query,
    );
  if (customRadMatch) {
    const px = clampBorderRadius(Number(customRadMatch[1]));
    results.push({
      command: {
        id: `cmd-radius-custom-${px}`,
        label: `Set Border Radius to ${px}px`,
        description: `Apply ${px}px corner radius to UI, logo mark, and tab favicon`,
        keywords: ["radius", "border radius"],
        badge: "Layout",
        icon: "settings",
        keepOpen: true,
        action: { type: "set-radius", px, label: `${px}px` },
      },
      score: 260,
    });
  }

  for (const cmd of commands) {
    const labelLower = cmd.label.toLowerCase();
    const labelWords = labelLower.split(/[\s:]+/).filter(Boolean);
    const allTerms = [...cmd.keywords, labelLower];

    let bestScore = -1;

    // 1. Exact keyword match (highest)
    if (cmd.keywords.includes(query) || labelLower === query) {
      bestScore = 240;
    } else if (
      cmd.keywords.some((kw) => kw.startsWith(query)) ||
      labelLower.startsWith(query)
    ) {
      // Strong prefix match on keyword or full label
      bestScore = 185 - Math.min(25, labelLower.length);
    } else if (
      tokens.length >= 2 &&
      tokens.every((tok) =>
        allTerms.some((term) =>
          term.split(/[\s:]+/).some((w) => w.startsWith(tok)),
        ),
      )
    ) {
      // Multi-word query like "theme dark" or "wallpaper dusk" or "accent rose"
      bestScore = 210;
    } else if (
      tokens.length === 1 &&
      query.length >= 4 &&
      labelWords.some((w) => w.startsWith(query))
    ) {
      bestScore = 150;
    }

    if (bestScore > 0) {
      // Keep primary Settings / Theme / Wallpaper options ranked ahead of sub-items
      if (cmd.badge === "Settings" || cmd.badge === "Open") bestScore += 8;
      if (cmd.badge === "Wallpaper" || cmd.badge === "Color") bestScore -= 6;
      results.push({ command: cmd, score: bestScore });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
