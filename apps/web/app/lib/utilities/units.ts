import { formatNumber, parseNumericInput } from "./format";
import type { UnitUtilityResult } from "./types";

// ── 1. Unit Converter ───────────────────────────────────────────────────────

type LinearCategory = "length" | "weight" | "data" | "speed" | "time";
type TempUnit = "C" | "F" | "K";

interface UnitCandidate {
  category: LinearCategory | "temperature";
  canonical: string;
  factor: number; // Unused for temperature
}

const LINEAR_UNITS: Record<
  LinearCategory,
  Record<string, { factor: number; aliases: string[] }>
> = {
  length: {
    mm: { factor: 0.001, aliases: ["mm", "millimeter", "millimeters"] },
    cm: { factor: 0.01, aliases: ["cm", "centimeter", "centimeters"] },
    m: { factor: 1, aliases: ["m", "meter", "meters"] },
    km: { factor: 1000, aliases: ["km", "kilometer", "kilometers"] },
    in: { factor: 0.0254, aliases: ["in", "inch", "inches"] },
    ft: { factor: 0.3048, aliases: ["ft", "foot", "feet"] },
    yd: { factor: 0.9144, aliases: ["yd", "yard", "yards"] },
    mi: { factor: 1609.344, aliases: ["mi", "mile", "miles"] },
  },
  weight: {
    mg: { factor: 0.001, aliases: ["mg", "milligram", "milligrams"] },
    g: { factor: 1, aliases: ["g", "gram", "grams"] },
    kg: { factor: 1000, aliases: ["kg", "kilogram", "kilograms"] },
    lb: { factor: 453.59237, aliases: ["lb", "lbs", "pound", "pounds"] },
    oz: { factor: 28.349523125, aliases: ["oz", "ounce", "ounces"] },
  },
  data: {
    B: { factor: 1, aliases: ["b", "byte", "bytes"] },
    KB: { factor: 1024, aliases: ["kb", "kib", "kilobyte", "kilobytes"] },
    MB: { factor: 1024 ** 2, aliases: ["mb", "mib", "megabyte", "megabytes"] },
    GB: { factor: 1024 ** 3, aliases: ["gb", "gib", "gigabyte", "gigabytes"] },
    TB: { factor: 1024 ** 4, aliases: ["tb", "tib", "terabyte", "terabytes"] },
  },
  speed: {
    "km/h": { factor: 1000 / 3600, aliases: ["kmh", "km/h", "kph"] },
    mph: { factor: 1609.344 / 3600, aliases: ["mph", "mi/h"] },
    "m/s": { factor: 1, aliases: ["ms", "m/s", "mps"] },
  },
  time: {
    ms: { factor: 0.001, aliases: ["ms", "millisecond", "milliseconds"] },
    sec: { factor: 1, aliases: ["s", "sec", "secs", "second", "seconds"] },
    min: { factor: 60, aliases: ["min", "mins", "minute", "minutes"] },
    hr: { factor: 3600, aliases: ["h", "hr", "hrs", "hour", "hours"] },
    day: { factor: 86400, aliases: ["d", "day", "days"] },
  },
};

const TEMP_ALIASES: Record<string, TempUnit> = {
  c: "C",
  "°c": "C",
  degc: "C",
  celsius: "C",
  f: "F",
  "°f": "F",
  degf: "F",
  fahrenheit: "F",
  k: "K",
  kelvin: "K",
};

const UNIT_INDEX = new Map<string, UnitCandidate[]>();

function registerUnitCandidate(alias: string, candidate: UnitCandidate): void {
  const existing = UNIT_INDEX.get(alias);
  if (existing) {
    existing.push(candidate);
  } else {
    UNIT_INDEX.set(alias, [candidate]);
  }
}

for (const [category, defs] of Object.entries(LINEAR_UNITS) as Array<
  [LinearCategory, Record<string, { factor: number; aliases: string[] }>]
>) {
  for (const [canonical, def] of Object.entries(defs)) {
    for (const alias of def.aliases) {
      registerUnitCandidate(alias, { category, canonical, factor: def.factor });
    }
  }
}

for (const [alias, canonical] of Object.entries(TEMP_ALIASES)) {
  registerUnitCandidate(alias, {
    category: "temperature",
    canonical,
    factor: 1,
  });
}

function convertTemperature(
  value: number,
  from: TempUnit,
  to: TempUnit,
): number {
  let celsius: number;
  if (from === "C") celsius = value;
  else if (from === "F") celsius = (value - 32) * (5 / 9);
  else celsius = value - 273.15;

  if (to === "C") return celsius;
  if (to === "F") return celsius * (9 / 5) + 32;
  return celsius + 273.15;
}

function formatTempUnit(unit: TempUnit): string {
  return unit === "K" ? "K" : `°${unit}`;
}

const UNIT_RE =
  /^([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|[+-]?\.\d+)\s*([a-z°/]+)\s+(?:to|in|as|->)\s+([a-z°/]+)$/i;

export function evaluateUnit(trimmed: string): UnitUtilityResult | null {
  const match = UNIT_RE.exec(trimmed);
  if (!match) return null;

  const value = parseNumericInput(match[1]);
  if (!Number.isFinite(value)) return null;

  const fromCandidates = UNIT_INDEX.get(match[2].toLowerCase());
  const toCandidates = UNIT_INDEX.get(match[3].toLowerCase());
  if (!fromCandidates || !toCandidates) return null;

  let matchedPair: { from: UnitCandidate; to: UnitCandidate } | null = null;
  for (const f of fromCandidates) {
    for (const t of toCandidates) {
      if (f.category === t.category) {
        matchedPair = { from: f, to: t };
        break;
      }
    }
    if (matchedPair) break;
  }
  if (!matchedPair) return null;

  const { from, to } = matchedPair;

  if (from.category === "temperature") {
    const fromU = from.canonical as TempUnit;
    const toU = to.canonical as TempUnit;
    const converted = convertTemperature(value, fromU, toU);
    const outStr = `${formatNumber(converted, 2)} ${formatTempUnit(toU)}`;
    const inStr = `${formatNumber(value, 2)} ${formatTempUnit(fromU)}`;
    return {
      kind: "unit",
      badge: "Unit",
      title: outStr,
      subtitle: `${inStr} = ${outStr} · Temperature`,
      copyValue: outStr,
      fromValue: value,
      fromUnit: fromU,
      toValue: converted,
      toUnit: toU,
      category: "temperature",
    };
  }

  const converted = (value * from.factor) / to.factor;
  const outStr = `${formatNumber(converted, 4)} ${to.canonical}`;
  const inStr = `${formatNumber(value, 4)} ${from.canonical}`;
  const note = from.category === "data" ? " (1024-based)" : "";
  const categoryLabel =
    from.category.charAt(0).toUpperCase() + from.category.slice(1);

  return {
    kind: "unit",
    badge: "Unit",
    title: outStr,
    subtitle: `${inStr} = ${outStr} · ${categoryLabel}${note}`,
    copyValue: outStr,
    fromValue: value,
    fromUnit: from.canonical,
    toValue: converted,
    toUnit: to.canonical,
    category: from.category,
  };
}
