/**
 * Zero-dependency Raycast-style inline utility engine for MultiSearch.
 *
 * Exports:
 * - Synchronous offline evaluators (`evaluateSyncUtility`) for unit conversion,
 *   world clocks & timezone conversion, color conversion, dev/text helpers, and date math.
 * - Live async utility matchers & fetchers (`matchAsyncUtility`, `runAsyncUtility`)
 *   for public IP lookup, currency conversion, weather, and dictionary definitions.
 */

import { evaluateClock } from "./clock";
import { evaluateColor } from "./color";
import { evaluateDate } from "./dates";
import { evaluateDevText } from "./text";
import type { UtilityResult } from "./types";
import { evaluateUnit } from "./units";

// ── Public Sync Entry Point ─────────────────────────────────────────────────

/**
 * Evaluate a query string synchronously against all offline utilities.
 * Returns `null` for normal searches, single characters, and math expressions.
 */
export function evaluateSyncUtility(raw: string): UtilityResult | null {
  const trimmed = raw.trim();
  if (trimmed.length < 2) return null;

  return (
    evaluateColor(trimmed) ??
    evaluateUnit(trimmed) ??
    evaluateClock(trimmed) ??
    evaluateDate(trimmed) ??
    evaluateDevText(trimmed)
  );
}

// ── Re-exports ──────────────────────────────────────────────────────────────

export type {
  UtilityMetaItem,
  UnitUtilityResult,
  ClockUtilityResult,
  ColorUtilityResult,
  TextUtilityResult,
  IpUtilityResult,
  CurrencyUtilityResult,
  WeatherUtilityResult,
  DictionaryUtilityResult,
  UtilityResult,
  AsyncUtilityQuery,
} from "./types";
export { clearUtilityCache } from "./cache";
export { matchAsyncUtility } from "./async-matchers";
export { runAsyncUtility } from "./async";
