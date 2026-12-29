/**
 * Zero-dependency Raycast-style inline utility engine for MultiSearch.
 *
 * Exports:
 * - Synchronous offline evaluators (`evaluateSyncUtility`) for unit conversion,
 *   world clocks & timezone conversion, color conversion, dev/text helpers, and date math.
 * - Live async utility matchers & fetchers (`matchAsyncUtility`, `runAsyncUtility`)
 *   for public IP lookup, currency conversion, weather, and dictionary definitions.
 */

// ── Public Types ────────────────────────────────────────────────────────────

/** Key-value detail chip displayed alongside a utility result. */
export interface UtilityMetaItem {
  label: string;
  value: string;
}

interface UtilityBase {
  badge: string;
  title: string;
  subtitle: string;
  copyValue: string;
  meta?: ReadonlyArray<UtilityMetaItem>;
}

/** Result from the offline unit converter. */
export interface UnitUtilityResult extends UtilityBase {
  kind: "unit";
  fromValue: number;
  fromUnit: string;
  toValue: number;
  toUnit: string;
  category: "length" | "weight" | "temperature" | "data" | "speed" | "time";
}

/** Result from the world clock or timezone converter. */
export interface ClockUtilityResult extends UtilityBase {
  kind: "clock";
  timezone: string;
  timeText: string;
  dateText: string;
  offsetLabel: string;
}

/** Result from the color format converter. */
export interface ColorUtilityResult extends UtilityBase {
  kind: "color";
  swatch: string;
  hex: string;
  rgb: string;
  hsl: string;
}

/** Result from dev, text, or date-math utilities. */
export interface TextUtilityResult extends UtilityBase {
  kind:
    | "uuid"
    | "password"
    | "timestamp"
    | "base64"
    | "url"
    | "case"
    | "stats"
    | "date";
}

/** Result from the live public IP lookup utility. */
export interface IpUtilityResult extends UtilityBase {
  kind: "ip";
  ip: string;
  location?: string;
  isp?: string;
}

/** Result from the live currency converter utility. */
export interface CurrencyUtilityResult extends UtilityBase {
  kind: "currency";
  amount: number;
  from: string;
  to: string;
  converted: number;
  rate: number;
  date?: string;
}

/** Result from the live weather utility (fields optional for fallback prompts). */
export interface WeatherUtilityResult extends UtilityBase {
  kind: "weather";
  location?: string;
  temperatureC?: number;
  feelsLikeC?: number;
  humidity?: number;
  windKmh?: number;
  condition?: string;
  weatherCode?: number;
}

/** Result from the live dictionary definition utility. */
export interface DictionaryUtilityResult extends UtilityBase {
  kind: "dictionary";
  word: string;
  phonetic?: string;
  partOfSpeech: string;
  definition: string;
  example?: string;
}

/** Discriminated union of every sync and async utility result. */
export type UtilityResult =
  | UnitUtilityResult
  | ClockUtilityResult
  | ColorUtilityResult
  | TextUtilityResult
  | IpUtilityResult
  | CurrencyUtilityResult
  | WeatherUtilityResult
  | DictionaryUtilityResult;

/** Descriptor returned by `matchAsyncUtility` for live fetchable utilities. */
export type AsyncUtilityQuery =
  | { kind: "ip"; cacheKey: string; label: string }
  | {
      kind: "currency";
      cacheKey: string;
      label: string;
      amount: number;
      from: string;
      to: string;
    }
  | {
      kind: "weather";
      cacheKey: string;
      label: string;
      city?: string;
    }
  | {
      kind: "dictionary";
      cacheKey: string;
      label: string;
      word: string;
    };

// ── Shared Formatting Helpers ───────────────────────────────────────────────

function formatNumber(n: number, maxDecimals = 4): string {
  if (!Number.isFinite(n)) return String(n);
  const abs = Math.abs(n);
  if (abs === 0) return "0";
  if (abs >= 1e12) return n.toExponential(4);
  if (abs < 0.0001) return n.toExponential(4);
  const decimals = abs < 1 ? Math.max(maxDecimals, 6) : maxDecimals;
  const rounded = Math.round(n * 10 ** decimals) / 10 ** decimals;
  return rounded.toLocaleString("en-US", {
    maximumFractionDigits: decimals,
    useGrouping: abs >= 1000,
  });
}

function parseNumericInput(raw: string): number {
  return Number(raw.replace(/,/g, ""));
}

function stripTrailingZeros(n: number, maxDecimals = 6): string {
  return n.toFixed(maxDecimals).replace(/\.?0+$/, "");
}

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

function evaluateUnit(trimmed: string): UnitUtilityResult | null {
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

// ── 2. World Clock & Timezone Converter ─────────────────────────────────────

interface TimezoneEntry {
  zone: string;
  label: string;
}

const TIMEZONE_ALIASES: Record<string, TimezoneEntry> = {
  utc: { zone: "UTC", label: "UTC" },
  gmt: { zone: "Etc/GMT", label: "GMT" },
  ist: { zone: "Asia/Kolkata", label: "IST (India)" },
  india: { zone: "Asia/Kolkata", label: "India" },
  delhi: { zone: "Asia/Kolkata", label: "New Delhi" },
  mumbai: { zone: "Asia/Kolkata", label: "Mumbai" },
  kolkata: { zone: "Asia/Kolkata", label: "Kolkata" },
  bangalore: { zone: "Asia/Kolkata", label: "Bengaluru" },
  bengaluru: { zone: "Asia/Kolkata", label: "Bengaluru" },
  est: { zone: "America/New_York", label: "New York (ET)" },
  edt: { zone: "America/New_York", label: "New York (ET)" },
  nyc: { zone: "America/New_York", label: "New York" },
  ny: { zone: "America/New_York", label: "New York" },
  "new york": { zone: "America/New_York", label: "New York" },
  pst: { zone: "America/Los_Angeles", label: "Los Angeles (PT)" },
  pdt: { zone: "America/Los_Angeles", label: "Los Angeles (PT)" },
  sf: { zone: "America/Los_Angeles", label: "San Francisco" },
  "san francisco": { zone: "America/Los_Angeles", label: "San Francisco" },
  la: { zone: "America/Los_Angeles", label: "Los Angeles" },
  "los angeles": { zone: "America/Los_Angeles", label: "Los Angeles" },
  cst: { zone: "America/Chicago", label: "Chicago (CT)" },
  cdt: { zone: "America/Chicago", label: "Chicago (CT)" },
  chicago: { zone: "America/Chicago", label: "Chicago" },
  toronto: { zone: "America/Toronto", label: "Toronto" },
  london: { zone: "Europe/London", label: "London" },
  uk: { zone: "Europe/London", label: "London" },
  bst: { zone: "Europe/London", label: "London (BST)" },
  cet: { zone: "Europe/Paris", label: "Central Europe" },
  cest: { zone: "Europe/Paris", label: "Central Europe" },
  paris: { zone: "Europe/Paris", label: "Paris" },
  berlin: { zone: "Europe/Berlin", label: "Berlin" },
  dubai: { zone: "Asia/Dubai", label: "Dubai" },
  uae: { zone: "Asia/Dubai", label: "Dubai" },
  singapore: { zone: "Asia/Singapore", label: "Singapore" },
  sg: { zone: "Asia/Singapore", label: "Singapore" },
  sgt: { zone: "Asia/Singapore", label: "Singapore" },
  jst: { zone: "Asia/Tokyo", label: "Tokyo (JST)" },
  tokyo: { zone: "Asia/Tokyo", label: "Tokyo" },
  japan: { zone: "Asia/Tokyo", label: "Tokyo" },
  seoul: { zone: "Asia/Seoul", label: "Seoul" },
  kst: { zone: "Asia/Seoul", label: "Seoul (KST)" },
  korea: { zone: "Asia/Seoul", label: "Seoul" },
  sydney: { zone: "Australia/Sydney", label: "Sydney" },
  aest: { zone: "Australia/Sydney", label: "Sydney (AET)" },
  aedt: { zone: "Australia/Sydney", label: "Sydney (AET)" },
};

function getDatePartsInZone(
  date: Date,
  timeZone: string,
): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = Number(p.value);
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
}

function getZoneOffsetMs(timeZone: string, timestampMs: number): number {
  const p = getDatePartsInZone(new Date(timestampMs), timeZone);
  const asUtc = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second,
  );
  // Truncate sub-second precision so subtraction reflects whole-second offset
  const base = Math.floor(timestampMs / 1000) * 1000;
  return asUtc - base;
}

function formatZoneShort(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "short",
  }).formatToParts(date);
  return parts.find((p) => p.type === "timeZoneName")?.value ?? timeZone;
}

function formatTimeInZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

function formatDateInZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatOffsetLabel(offsetMs: number): string {
  const totalMinutes = Math.round(offsetMs / 60000);
  if (totalMinutes === 0) return "UTC+0";
  const sign = totalMinutes > 0 ? "+" : "-";
  const abs = Math.abs(totalMinutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return m === 0
    ? `UTC${sign}${h}`
    : `UTC${sign}${h}:${String(m).padStart(2, "0")}`;
}

const WORLD_CLOCK_RE = /^time\s+(?:in\s+)?([a-z][a-z\s]*)$/i;
const TZ_CONVERT_RE =
  /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s+([a-z][a-z\s]*?)\s+(?:to|in)\s+([a-z][a-z\s]*)$/i;

function evaluateClock(trimmed: string): ClockUtilityResult | null {
  const now = new Date();

  const worldMatch = WORLD_CLOCK_RE.exec(trimmed);
  if (worldMatch) {
    const key = worldMatch[1].trim().toLowerCase().replace(/\s+/g, " ");
    const entry = TIMEZONE_ALIASES[key];
    if (!entry) return null;

    const timeText = formatTimeInZone(now, entry.zone);
    const dateText = formatDateInZone(now, entry.zone);
    const zoneShort = formatZoneShort(now, entry.zone);
    const offsetLabel = formatOffsetLabel(
      getZoneOffsetMs(entry.zone, now.getTime()),
    );

    return {
      kind: "clock",
      badge: "Clock",
      title: `${timeText} ${zoneShort}`,
      subtitle: `${entry.label} · ${dateText} (${offsetLabel})`,
      copyValue: `${timeText} ${zoneShort}`,
      timezone: entry.zone,
      timeText,
      dateText,
      offsetLabel,
      meta: [
        { label: "Zone", value: entry.zone },
        { label: "Offset", value: offsetLabel },
      ],
    };
  }

  const convMatch = TZ_CONVERT_RE.exec(trimmed);
  if (convMatch) {
    let hour = Number(convMatch[1]);
    const minute = convMatch[2] ? Number(convMatch[2]) : 0;
    const meridiem = convMatch[3]?.toLowerCase();
    const fromKey = convMatch[4].trim().toLowerCase().replace(/\s+/g, " ");
    const toKey = convMatch[5].trim().toLowerCase().replace(/\s+/g, " ");

    const fromEntry = TIMEZONE_ALIASES[fromKey];
    const toEntry = TIMEZONE_ALIASES[toKey];
    if (!fromEntry || !toEntry) return null;
    if (minute < 0 || minute > 59) return null;

    if (meridiem) {
      if (hour < 1 || hour > 12) return null;
      if (meridiem === "am") hour = hour === 12 ? 0 : hour;
      else hour = hour === 12 ? 12 : hour + 12;
    } else if (hour < 0 || hour > 23) {
      return null;
    }

    const fromToday = getDatePartsInZone(now, fromEntry.zone);
    const guessUtc = Date.UTC(
      fromToday.year,
      fromToday.month - 1,
      fromToday.day,
      hour,
      minute,
      0,
    );
    // Refine once to handle DST transitions accurately
    const firstPass = guessUtc - getZoneOffsetMs(fromEntry.zone, guessUtc);
    const exactUtc = guessUtc - getZoneOffsetMs(fromEntry.zone, firstPass);
    const targetDate = new Date(exactUtc);

    const fromTime = formatTimeInZone(targetDate, fromEntry.zone);
    const fromShort = formatZoneShort(targetDate, fromEntry.zone);
    const toTime = formatTimeInZone(targetDate, toEntry.zone);
    const toShort = formatZoneShort(targetDate, toEntry.zone);
    const toDateText = formatDateInZone(targetDate, toEntry.zone);
    const offsetLabel = formatOffsetLabel(
      getZoneOffsetMs(toEntry.zone, exactUtc),
    );

    const fromParts = getDatePartsInZone(targetDate, fromEntry.zone);
    const toParts = getDatePartsInZone(targetDate, toEntry.zone);
    const fromDaySerial = Date.UTC(
      fromParts.year,
      fromParts.month - 1,
      fromParts.day,
    );
    const toDaySerial = Date.UTC(toParts.year, toParts.month - 1, toParts.day);
    const dayDiff = Math.round((toDaySerial - fromDaySerial) / 86400000);
    const daySuffix =
      dayDiff === 1
        ? " (+1 day)"
        : dayDiff === -1
          ? " (-1 day)"
          : dayDiff !== 0
            ? ` (${dayDiff > 0 ? "+" : ""}${dayDiff} days)`
            : "";

    return {
      kind: "clock",
      badge: "Clock",
      title: `${toTime} ${toShort}${daySuffix}`,
      subtitle: `${fromTime} ${fromShort} → ${toEntry.label} · ${toDateText} (${offsetLabel})`,
      copyValue: `${toTime} ${toShort}`,
      timezone: toEntry.zone,
      timeText: toTime,
      dateText: toDateText,
      offsetLabel,
      meta: [
        { label: "From", value: `${fromTime} ${fromShort}` },
        { label: "To", value: `${toTime} ${toShort}` },
        { label: "Offset", value: offsetLabel },
      ],
    };
  }

  return null;
}

// ── 3. Color Converter ──────────────────────────────────────────────────────

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) =>
    clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl(
  r: number,
  g: number,
  b: number,
): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l: Math.round(l * 100) };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;

  return {
    h: Math.round((h / 6) * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToRgb(
  h: number,
  s: number,
  l: number,
): { r: number; g: number; b: number } {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB_COLOR_RE =
  /^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*\)$/i;
const HSL_COLOR_RE =
  /^hsla?\(\s*(-?\d+(?:\.\d+)?)\s*(?:deg)?[,\s]\s*(\d{1,3}(?:\.\d+)?)%\s*[,\s]\s*(\d{1,3}(?:\.\d+)?)%\s*\)$/i;

function evaluateColor(trimmed: string): ColorUtilityResult | null {
  let r: number;
  let g: number;
  let b: number;

  const hexMatch = HEX_COLOR_RE.exec(trimmed);
  if (hexMatch) {
    const raw = hexMatch[1];
    const full =
      raw.length === 3
        ? raw
            .split("")
            .map((ch) => ch + ch)
            .join("")
        : raw;
    r = Number.parseInt(full.slice(0, 2), 16);
    g = Number.parseInt(full.slice(2, 4), 16);
    b = Number.parseInt(full.slice(4, 6), 16);
  } else {
    const rgbMatch = RGB_COLOR_RE.exec(trimmed);
    if (rgbMatch) {
      r = Number(rgbMatch[1]);
      g = Number(rgbMatch[2]);
      b = Number(rgbMatch[3]);
      if (r > 255 || g > 255 || b > 255) return null;
    } else {
      const hslMatch = HSL_COLOR_RE.exec(trimmed);
      if (!hslMatch) return null;
      const h = Number(hslMatch[1]);
      const s = Number(hslMatch[2]);
      const l = Number(hslMatch[3]);
      if (s > 100 || l > 100) return null;
      ({ r, g, b } = hslToRgb(h, s, l));
    }
  }

  const hex = rgbToHex(r, g, b);
  const rgb = `rgb(${r}, ${g}, ${b})`;
  const hslObj = rgbToHsl(r, g, b);
  const hsl = `hsl(${hslObj.h}, ${hslObj.s}%, ${hslObj.l}%)`;

  return {
    kind: "color",
    badge: "Color",
    title: hex,
    subtitle: `${rgb} · ${hsl}`,
    copyValue: hex,
    swatch: hex,
    hex,
    rgb,
    hsl,
    meta: [
      { label: "HEX", value: hex },
      { label: "RGB", value: rgb },
      { label: "HSL", value: hsl },
    ],
  };
}

// ── 4. Dev & Text Utilities ─────────────────────────────────────────────────

const PW_UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const PW_LOWER = "abcdefghijkmnopqrstuvwxyz";
const PW_DIGITS = "23456789";
const PW_SYMBOLS = "!@#$%^&*-_=+?";
const PW_ALL = PW_UPPER + PW_LOWER + PW_DIGITS + PW_SYMBOLS;

function randomIndex(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}

function generatePassword(length: number): string {
  const len = clamp(length, 8, 64);
  const chars: string[] = [
    PW_UPPER[randomIndex(PW_UPPER.length)],
    PW_LOWER[randomIndex(PW_LOWER.length)],
    PW_DIGITS[randomIndex(PW_DIGITS.length)],
    PW_SYMBOLS[randomIndex(PW_SYMBOLS.length)],
  ];
  while (chars.length < len) {
    chars.push(PW_ALL[randomIndex(PW_ALL.length)]);
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function decodeBase64Utf8(encoded: string): string | null {
  try {
    const binary = atob(encoded.trim());
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function splitWords(text: string): string[] {
  return text
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);
}

function toSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toTitleCase(text: string): string {
  return text.replace(
    /\S+/g,
    (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
  );
}

function toCamelCase(text: string): string {
  const words = splitWords(text);
  return words
    .map((word, index) => {
      const lower = word.toLowerCase();
      return index === 0
        ? lower
        : lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join("");
}

function toSnakeCase(text: string): string {
  return splitWords(text)
    .map((w) => w.toLowerCase())
    .join("_");
}

function formatReadableLocal(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

const PASSWORD_RE = /^(?:pass|password)(?:\s+(\d+))?$/i;
const UNIX_NOW_RE = /^(?:unix|epoch|timestamp)$/i;
const UNIX_NUM_RE = /^(?:(?:unix|epoch|timestamp)\s+)?(\d{10}|\d{13})$/i;
const B64_RE = /^(b64d|base64d|b64|base64)\s+(.+)$/is;
const URL_RE = /^(urlencode|urldecode)\s+(.+)$/is;
const CASE_RE = /^(upper|lower|title|slug|camel|snake)\s+(.+)$/is;
const STATS_RE = /^(len|words)\s+(.+)$/is;

function evaluateDevText(trimmed: string): TextUtilityResult | null {
  const lower = trimmed.toLowerCase();

  if (lower === "uuid" || lower === "guid") {
    const id = crypto.randomUUID();
    return {
      kind: "uuid",
      badge: "UUID",
      title: id,
      subtitle: "Fresh random UUID v4",
      copyValue: id,
    };
  }

  const pwMatch = PASSWORD_RE.exec(trimmed);
  if (pwMatch) {
    const requested = pwMatch[1] ? Number(pwMatch[1]) : 18;
    const len = clamp(requested, 8, 64);
    const pw = generatePassword(len);
    return {
      kind: "password",
      badge: "Password",
      title: pw,
      subtitle: `${len}-char cryptographic password`,
      copyValue: pw,
    };
  }

  if (UNIX_NOW_RE.test(trimmed)) {
    const nowMs = Date.now();
    const sec = Math.floor(nowMs / 1000);
    const iso = new Date(nowMs).toISOString();
    return {
      kind: "timestamp",
      badge: "Timestamp",
      title: String(sec),
      subtitle: `${iso} UTC · Current Unix seconds`,
      copyValue: String(sec),
      meta: [
        { label: "Seconds", value: String(sec) },
        { label: "Milliseconds", value: String(nowMs) },
        { label: "ISO UTC", value: iso },
      ],
    };
  }

  const unixNumMatch = UNIX_NUM_RE.exec(trimmed);
  if (unixNumMatch) {
    const rawNum = unixNumMatch[1];
    const isMs = rawNum.length === 13;
    const ms = isMs ? Number(rawNum) : Number(rawNum) * 1000;
    const date = new Date(ms);
    if (!Number.isFinite(date.getTime())) return null;
    const iso = date.toISOString();
    const local = formatReadableLocal(date);
    return {
      kind: "timestamp",
      badge: "Timestamp",
      title: iso,
      subtitle: `Local: ${local} (${isMs ? "ms" : "seconds"})`,
      copyValue: iso,
      meta: [
        { label: "ISO UTC", value: iso },
        { label: "Local", value: local },
        { label: "Unit", value: isMs ? "Milliseconds" : "Seconds" },
      ],
    };
  }

  const b64Match = B64_RE.exec(trimmed);
  if (b64Match) {
    const cmd = b64Match[1].toLowerCase();
    const payload = b64Match[2];
    if (cmd === "b64d" || cmd === "base64d") {
      const decoded = decodeBase64Utf8(payload);
      if (decoded === null) return null;
      return {
        kind: "base64",
        badge: "Base64",
        title: decoded,
        subtitle: "Decoded from Base64 (UTF-8)",
        copyValue: decoded,
      };
    }
    const encoded = encodeBase64Utf8(payload);
    return {
      kind: "base64",
      badge: "Base64",
      title: encoded,
      subtitle: "Encoded to Base64 (UTF-8)",
      copyValue: encoded,
    };
  }

  const urlMatch = URL_RE.exec(trimmed);
  if (urlMatch) {
    const cmd = urlMatch[1].toLowerCase();
    const payload = urlMatch[2];
    if (cmd === "urlencode") {
      const encoded = encodeURIComponent(payload);
      return {
        kind: "url",
        badge: "URL",
        title: encoded,
        subtitle: "URL-encoded string",
        copyValue: encoded,
      };
    }
    try {
      const decoded = decodeURIComponent(payload);
      return {
        kind: "url",
        badge: "URL",
        title: decoded,
        subtitle: "URL-decoded string",
        copyValue: decoded,
      };
    } catch {
      return null;
    }
  }

  const caseMatch = CASE_RE.exec(trimmed);
  if (caseMatch) {
    const mode = caseMatch[1].toLowerCase();
    const payload = caseMatch[2];
    let result = payload;
    let label = mode;
    if (mode === "upper") {
      result = payload.toUpperCase();
      label = "UPPERCASE";
    } else if (mode === "lower") {
      result = payload.toLowerCase();
      label = "lowercase";
    } else if (mode === "title") {
      result = toTitleCase(payload);
      label = "Title Case";
    } else if (mode === "slug") {
      result = toSlug(payload);
      label = "slug-case";
    } else if (mode === "camel") {
      result = toCamelCase(payload);
      label = "camelCase";
    } else if (mode === "snake") {
      result = toSnakeCase(payload);
      label = "snake_case";
    }
    return {
      kind: "case",
      badge: "Case",
      title: result,
      subtitle: `Converted to ${label}`,
      copyValue: result,
    };
  }

  const statsMatch = STATS_RE.exec(trimmed);
  if (statsMatch) {
    const cmd = statsMatch[1].toLowerCase();
    const payload = statsMatch[2];
    const chars = Array.from(payload).length;
    const charsNoSpaces = Array.from(payload.replace(/\s/g, "")).length;
    const words = payload.trim() ? payload.trim().split(/\s+/).length : 0;
    const lines = payload.split(/\r\n|\r|\n/).length;

    const wordLabel = words === 1 ? "word" : "words";
    const lineLabel = lines === 1 ? "line" : "lines";

    return {
      kind: "stats",
      badge: "Stats",
      title:
        cmd === "len"
          ? `${chars} chars (${charsNoSpaces} no spaces)`
          : `${words} ${wordLabel} · ${chars} chars`,
      subtitle: `${chars} chars · ${charsNoSpaces} no spaces · ${words} ${wordLabel} · ${lines} ${lineLabel}`,
      copyValue: cmd === "len" ? String(chars) : String(words),
      meta: [
        { label: "Chars", value: String(chars) },
        { label: "No spaces", value: String(charsNoSpaces) },
        { label: "Words", value: String(words) },
        { label: "Lines", value: String(lines) },
      ],
    };
  }

  return null;
}

// ── 5. Date Math ────────────────────────────────────────────────────────────

function toIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatLocalCalendarDate(
  year: number,
  month: number,
  day: number,
): string {
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function getLocalToday(): { year: number; month: number; day: number } {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

function parseIsoCalendarDate(
  raw: string,
): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function addMonthsClamped(
  base: { year: number; month: number; day: number },
  deltaMonths: number,
): { year: number; month: number; day: number } {
  const total = base.year * 12 + (base.month - 1) + deltaMonths;
  const year = Math.floor(total / 12);
  const month = (((total % 12) + 12) % 12) + 1;
  const day = Math.min(base.day, daysInMonth(year, month));
  return { year, month, day };
}

const DAYS_DIFF_RE =
  /^(?:days?|date|time)\s+(until|untill|til|till|since|from)\s+(.+)$/i;
const MONTH_NAMES: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function parseFlexibleCalendarDate(
  raw: string,
): { year: number; month: number; day: number } | null {
  const s = raw.trim();
  const iso = parseIsoCalendarDate(s);
  if (iso) return iso;

  // DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY
  const dmy = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= daysInMonth(year, month)
    ) {
      return { year, month, day };
    }
    return null;
  }

  // "29 dec 2027" or "29 December 2027"
  const dMonY = /^(\d{1,2})\s+([a-z]+),?\s+(\d{4})$/i.exec(s);
  if (dMonY) {
    const day = Number(dMonY[1]);
    const month = MONTH_NAMES[dMonY[2].toLowerCase()];
    const year = Number(dMonY[3]);
    if (month && day >= 1 && day <= daysInMonth(year, month)) {
      return { year, month, day };
    }
    return null;
  }

  // "dec 29 2027" or "December 29, 2027"
  const monDY = /^([a-z]+)\s+(\d{1,2}),?\s+(\d{4})$/i.exec(s);
  if (monDY) {
    const month = MONTH_NAMES[monDY[1].toLowerCase()];
    const day = Number(monDY[2]);
    const year = Number(monDY[3]);
    if (month && day >= 1 && day <= daysInMonth(year, month)) {
      return { year, month, day };
    }
    return null;
  }

  return null;
}

const DATE_MATH_RE =
  /^date\s*([+-])\s*(\d+)\s*(d|day|days|w|wk|wks|week|weeks|mo|month|months|y|yr|yrs|year|years)$/i;

function evaluateDate(trimmed: string): TextUtilityResult | null {
  const lower = trimmed.toLowerCase();
  const today = getLocalToday();
  const todaySerial = Date.UTC(today.year, today.month - 1, today.day);

  if (lower === "today" || lower === "tomorrow" || lower === "yesterday") {
    const offsetDays =
      lower === "tomorrow" ? 1 : lower === "yesterday" ? -1 : 0;
    const d = new Date(todaySerial + offsetDays * 86400000);
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    const iso = toIsoDate(y, m, day);
    const label = lower.charAt(0).toUpperCase() + lower.slice(1);
    return {
      kind: "date",
      badge: "Date",
      title: formatLocalCalendarDate(y, m, day),
      subtitle: `${label} · ${iso}`,
      copyValue: iso,
    };
  }

  const diffMatch = DAYS_DIFF_RE.exec(trimmed);
  if (diffMatch) {
    const rawMode = diffMatch[1].toLowerCase();
    const mode = rawMode === "since" || rawMode === "from" ? "since" : "until";
    const target = parseFlexibleCalendarDate(diffMatch[2]);
    if (!target) return null;
    const targetSerial = Date.UTC(target.year, target.month - 1, target.day);
    const targetIso = toIsoDate(target.year, target.month, target.day);
    const rawDiff = Math.round((targetSerial - todaySerial) / 86400000);
    const abs = Math.abs(rawDiff);
    const dayWord = abs === 1 ? "day" : "days";

    let title: string;
    let subtitle: string;
    if (rawDiff === 0) {
      title = "Today (0 days)";
      subtitle = `${targetIso} is today`;
    } else if (mode === "until") {
      title =
        rawDiff > 0
          ? `${abs.toLocaleString("en-US")} ${dayWord}`
          : `${abs.toLocaleString("en-US")} ${dayWord} ago`;
      subtitle =
        rawDiff > 0
          ? `Until ${formatLocalCalendarDate(target.year, target.month, target.day)} (${targetIso})`
          : `${targetIso} was ${abs.toLocaleString("en-US")} ${dayWord} ago`;
    } else {
      const elapsed = -rawDiff;
      title =
        elapsed > 0
          ? `${abs.toLocaleString("en-US")} ${dayWord}`
          : `In ${abs.toLocaleString("en-US")} ${dayWord}`;
      subtitle =
        elapsed > 0
          ? `Since ${formatLocalCalendarDate(target.year, target.month, target.day)} (${targetIso})`
          : `${targetIso} is ${abs.toLocaleString("en-US")} ${dayWord} in the future`;
    }

    return {
      kind: "date",
      badge: "Date",
      title,
      subtitle,
      copyValue: String(abs),
    };
  }

  const mathMatch = DATE_MATH_RE.exec(trimmed);
  if (mathMatch) {
    const sign = mathMatch[1] === "+" ? 1 : -1;
    const amount = Number(mathMatch[2]);
    if (!Number.isFinite(amount) || amount > 100000) return null;
    const rawUnit = mathMatch[3].toLowerCase();

    let result: { year: number; month: number; day: number };
    let unitLabel: string;

    if (rawUnit === "d" || rawUnit === "day" || rawUnit === "days") {
      const d = new Date(todaySerial + sign * amount * 86400000);
      result = {
        year: d.getUTCFullYear(),
        month: d.getUTCMonth() + 1,
        day: d.getUTCDate(),
      };
      unitLabel = amount === 1 ? "day" : "days";
    } else if (
      rawUnit === "w" ||
      rawUnit === "wk" ||
      rawUnit === "wks" ||
      rawUnit === "week" ||
      rawUnit === "weeks"
    ) {
      const d = new Date(todaySerial + sign * amount * 7 * 86400000);
      result = {
        year: d.getUTCFullYear(),
        month: d.getUTCMonth() + 1,
        day: d.getUTCDate(),
      };
      unitLabel = amount === 1 ? "week" : "weeks";
    } else if (
      rawUnit === "mo" ||
      rawUnit === "month" ||
      rawUnit === "months"
    ) {
      result = addMonthsClamped(today, sign * amount);
      unitLabel = amount === 1 ? "month" : "months";
    } else {
      result = addMonthsClamped(today, sign * amount * 12);
      unitLabel = amount === 1 ? "year" : "years";
    }

    const iso = toIsoDate(result.year, result.month, result.day);
    return {
      kind: "date",
      badge: "Date",
      title: formatLocalCalendarDate(result.year, result.month, result.day),
      subtitle: `Today ${mathMatch[1]} ${amount} ${unitLabel} · ${iso}`,
      copyValue: iso,
    };
  }

  return null;
}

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

// ── Async Caching Helpers ───────────────────────────────────────────────────

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const IP_TTL_MS = 15 * 60 * 1000;
const CURRENCY_TTL_MS = 6 * 60 * 60 * 1000;
const WEATHER_TTL_MS = 10 * 60 * 1000;
const DICTIONARY_TTL_MS = 24 * 60 * 60 * 1000;
const FX_STORAGE_PREFIX = "multisearch:fx:";

function getCached<T>(key: string): T | undefined {
  const entry = memoryCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return undefined;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs: number): void {
  memoryCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function getStoredFx(key: string): { rate: number; date?: string } | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(FX_STORAGE_PREFIX + key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as CacheEntry<{
      rate: number;
      date?: string;
    }>;
    if (
      !parsed ||
      typeof parsed.expiresAt !== "number" ||
      Date.now() > parsed.expiresAt
    ) {
      window.localStorage.removeItem(FX_STORAGE_PREFIX + key);
      return undefined;
    }
    if (
      typeof parsed.value?.rate !== "number" ||
      !Number.isFinite(parsed.value.rate)
    ) {
      return undefined;
    }
    return parsed.value;
  } catch {
    return undefined;
  }
}

function setStoredFx(
  key: string,
  value: { rate: number; date?: string },
  ttlMs: number,
): void {
  if (typeof window === "undefined") return;
  try {
    const entry: CacheEntry<{ rate: number; date?: string }> = {
      value,
      expiresAt: Date.now() + ttlMs,
    };
    window.localStorage.setItem(FX_STORAGE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

/** Clear all in-memory (and FX localStorage) utility caches. */
export function clearUtilityCache(): void {
  memoryCache.clear();
  if (typeof window !== "undefined") {
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(FX_STORAGE_PREFIX)) toRemove.push(k);
      }
      for (const k of toRemove) {
        window.localStorage.removeItem(k);
      }
    } catch {
      // Ignore storage access errors
    }
  }
}

// ── Async Matchers ──────────────────────────────────────────────────────────

const CURRENCY_SYMBOLS: Record<string, string> = {
  $: "USD",
  "€": "EUR",
  "£": "GBP",
  "¥": "JPY",
  "₹": "INR",
  "₩": "KRW",
  "₽": "RUB",
  "฿": "THB",
  "₺": "TRY",
  "₫": "VND",
  "₱": "PHP",
  "₪": "ILS",
  "₴": "UAH",
  "₦": "NGN",
};

const CURRENCY_CODES = new Set([
  "USD",
  "EUR",
  "GBP",
  "INR",
  "JPY",
  "CNY",
  "AUD",
  "CAD",
  "CHF",
  "HKD",
  "SGD",
  "SEK",
  "NOK",
  "DKK",
  "NZD",
  "MXN",
  "BRL",
  "KRW",
  "ZAR",
  "THB",
  "MYR",
  "IDR",
  "PHP",
  "PLN",
  "CZK",
  "HUF",
  "RON",
  "BGN",
  "TRY",
  "ILS",
  "ISK",
  "AED",
  "SAR",
  "QAR",
  "KWD",
  "BHD",
  "OMR",
  "PKR",
  "BDT",
  "LKR",
  "NPR",
  "TWD",
  "VND",
  "ARS",
  "CLP",
  "COP",
  "PEN",
  "EGP",
  "NGN",
  "KES",
  "UAH",
  "RUB",
]);

const IP_RE = /^(?:ip|my ip|public ip|what is my ip|ipv4)$/i;
const CURRENCY_SYMBOL_RE =
  /^([$€£¥₹₩₽฿₺₫₱₪₴₦])\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s+(?:to|in)\s+([a-z]{3})$/i;
const CURRENCY_CODE_RE =
  /^([0-9][0-9,]*(?:\.[0-9]+)?)\s*([a-z]{3})\s+(?:to|in)\s+([a-z]{3})$/i;
const DICTIONARY_RE =
  /^(?:define|meaning(?:\s+of)?)\s+([a-zA-Z][a-zA-Z'-]{0,48})$/i;

/**
 * Check whether a query matches a live fetchable utility (IP, currency, weather, dictionary).
 * Returns an `AsyncUtilityQuery` descriptor or `null` if no async utility applies.
 */
export function matchAsyncUtility(raw: string): AsyncUtilityQuery | null {
  const trimmed = raw.trim();
  if (trimmed.length < 2) return null;

  if (IP_RE.test(trimmed)) {
    return { kind: "ip", cacheKey: "ip:current", label: "Public IP" };
  }

  const symMatch = CURRENCY_SYMBOL_RE.exec(trimmed);
  if (symMatch) {
    const from = CURRENCY_SYMBOLS[symMatch[1]];
    const amount = parseNumericInput(symMatch[2]);
    const to = symMatch[3].toUpperCase();
    if (
      from &&
      CURRENCY_CODES.has(to) &&
      from !== to &&
      Number.isFinite(amount) &&
      amount >= 0
    ) {
      return {
        kind: "currency",
        cacheKey: `fx:${amount}:${from}:${to}`,
        label: `${amount} ${from} → ${to}`,
        amount,
        from,
        to,
      };
    }
  }

  const codeMatch = CURRENCY_CODE_RE.exec(trimmed);
  if (codeMatch) {
    const amount = parseNumericInput(codeMatch[1]);
    const from = codeMatch[2].toUpperCase();
    const to = codeMatch[3].toUpperCase();
    if (
      CURRENCY_CODES.has(from) &&
      CURRENCY_CODES.has(to) &&
      from !== to &&
      Number.isFinite(amount) &&
      amount >= 0
    ) {
      return {
        kind: "currency",
        cacheKey: `fx:${amount}:${from}:${to}`,
        label: `${amount} ${from} → ${to}`,
        amount,
        from,
        to,
      };
    }
  }

  const dictMatch = DICTIONARY_RE.exec(trimmed);
  if (dictMatch) {
    const word = dictMatch[1].toLowerCase();
    return {
      kind: "dictionary",
      cacheKey: `dict:${word}`,
      label: `Define "${word}"`,
      word,
    };
  }

  return null;
}

// ── Async Fetchers ──────────────────────────────────────────────────────────

interface IpWhoIsResponse {
  success?: boolean;
  ip?: string;
  city?: string;
  region?: string;
  country?: string;
  connection?: { isp?: string; org?: string };
}

interface IpApiResponse {
  ip?: string;
  city?: string;
  region?: string;
  country_name?: string;
  org?: string;
}

interface IpifyResponse {
  ip?: string;
}

interface FrankfurterResponse {
  rates?: Record<string, number>;
  date?: string;
}

interface OpenMeteoGeoResponse {
  results?: Array<{
    name?: string;
    admin1?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
  }>;
}

interface OpenMeteoForecastResponse {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    weather_code?: number;
  };
}

interface DictionaryApiEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string }>;
  meanings?: Array<{
    partOfSpeech?: string;
    definitions?: Array<{
      definition?: string;
      example?: string;
    }>;
  }>;
}

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === "AbortError") ||
    (err instanceof Error && err.name === "AbortError")
  );
}

async function fetchJson<T>(
  url: string,
  signal?: AbortSignal,
): Promise<T | null> {
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (err) {
    if (isAbortError(err)) throw err;
    return null;
  }
}

async function fetchIpInfo(
  signal?: AbortSignal,
): Promise<IpApiResponse | null> {
  const cached = getCached<IpApiResponse>("ipapi:raw");
  if (cached) return cached;

  // Primary: ipwho.is (no 429 rate-limit walls, permissive CORS, full geo + ISP)
  const who = await fetchJson<IpWhoIsResponse>("https://ipwho.is/", signal);
  if (
    who &&
    who.success !== false &&
    typeof who.ip === "string" &&
    who.ip.trim()
  ) {
    const normalized: IpApiResponse = {
      ip: who.ip.trim(),
      city: who.city,
      region: who.region,
      country_name: who.country,
      org: who.connection?.isp ?? who.connection?.org,
    };
    setCached("ipapi:raw", normalized, IP_TTL_MS);
    return normalized;
  }

  // Secondary: ipapi.co
  const data = await fetchJson<IpApiResponse>("https://ipapi.co/json/", signal);
  if (data && typeof data.ip === "string" && data.ip.trim()) {
    setCached("ipapi:raw", data, IP_TTL_MS);
    return data;
  }
  return null;
}

async function runIpUtility(
  signal?: AbortSignal,
): Promise<IpUtilityResult | null> {
  const cached = getCached<IpUtilityResult>("ip:current");
  if (cached) return cached;

  const info = await fetchIpInfo(signal);
  if (info?.ip) {
    const locationParts = [info.city, info.region, info.country_name].filter(
      (part): part is string => typeof part === "string" && part.length > 0,
    );
    const location =
      locationParts.length > 0 ? locationParts.join(", ") : undefined;
    const isp =
      typeof info.org === "string" && info.org.trim()
        ? info.org.trim()
        : undefined;
    const subtitleParts = [location, isp].filter((part): part is string =>
      Boolean(part),
    );
    const meta: UtilityMetaItem[] = [];
    if (location) meta.push({ label: "Location", value: location });
    if (isp) meta.push({ label: "ISP", value: isp });

    const result: IpUtilityResult = {
      kind: "ip",
      badge: "IP",
      title: info.ip,
      subtitle:
        subtitleParts.length > 0
          ? subtitleParts.join(" · ")
          : "Public IP address",
      copyValue: info.ip,
      ip: info.ip,
      location,
      isp,
      meta: meta.length > 0 ? meta : undefined,
    };
    setCached("ip:current", result, IP_TTL_MS);
    return result;
  }

  const fallback = await fetchJson<IpifyResponse>(
    "https://api.ipify.org?format=json",
    signal,
  );
  if (fallback && typeof fallback.ip === "string" && fallback.ip.trim()) {
    const result: IpUtilityResult = {
      kind: "ip",
      badge: "IP",
      title: fallback.ip,
      subtitle: "Public IP address (via ipify)",
      copyValue: fallback.ip,
      ip: fallback.ip,
    };
    setCached("ip:current", result, IP_TTL_MS);
    return result;
  }

  return null;
}

function formatCurrencyAmount(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: Math.abs(value) < 1 ? 4 : 2,
    }).format(value);
  } catch {
    return `${formatNumber(value, 2)} ${currency}`;
  }
}

async function runCurrencyUtility(
  query: Extract<AsyncUtilityQuery, { kind: "currency" }>,
  signal?: AbortSignal,
): Promise<CurrencyUtilityResult | null> {
  const rateKey = `${query.from}:${query.to}`;
  let fx =
    getCached<{ rate: number; date?: string }>(`fxrate:${rateKey}`) ??
    getStoredFx(rateKey);

  if (!fx) {
    const url = `https://api.frankfurter.app/latest?from=${encodeURIComponent(query.from)}&to=${encodeURIComponent(query.to)}`;
    const data = await fetchJson<FrankfurterResponse>(url, signal);
    const rate = data?.rates?.[query.to];
    if (typeof rate !== "number" || !Number.isFinite(rate)) return null;
    fx = { rate, date: data?.date };
    setCached(`fxrate:${rateKey}`, fx, CURRENCY_TTL_MS);
    setStoredFx(rateKey, fx, CURRENCY_TTL_MS);
  } else {
    setCached(`fxrate:${rateKey}`, fx, CURRENCY_TTL_MS);
  }

  const converted = query.amount * fx.rate;
  const formattedOut = formatCurrencyAmount(converted, query.to);
  const formattedIn = formatCurrencyAmount(query.amount, query.from);
  const rateText = `1 ${query.from} = ${stripTrailingZeros(fx.rate, 4)} ${query.to}`;

  return {
    kind: "currency",
    badge: "Currency",
    title: formattedOut,
    subtitle: `${formattedIn} → ${formattedOut} · ${rateText}${fx.date ? ` (${fx.date})` : ""}`,
    copyValue: formattedOut,
    amount: query.amount,
    from: query.from,
    to: query.to,
    converted,
    rate: fx.rate,
    date: fx.date,
    meta: [
      { label: "Rate", value: rateText },
      ...(fx.date ? [{ label: "Date", value: fx.date }] : []),
    ],
  };
}

function describeWeatherCode(code: number): string {
  if (code === 0) return "Clear sky";
  if (code === 1) return "Mainly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Foggy";
  if (code >= 51 && code <= 55) return "Drizzle";
  if (code === 56 || code === 57) return "Freezing drizzle";
  if (code >= 61 && code <= 65) return "Rain";
  if (code === 66 || code === 67) return "Freezing rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code === 85 || code === 86) return "Snow showers";
  if (code === 95) return "Thunderstorm";
  if (code === 96 || code === 99) return "Thunderstorm with hail";
  return "Unknown";
}

async function runWeatherUtility(
  query: Extract<AsyncUtilityQuery, { kind: "weather" }>,
  signal?: AbortSignal,
): Promise<WeatherUtilityResult | null> {
  const cached = getCached<WeatherUtilityResult>(query.cacheKey);
  if (cached) return cached;

  let city = query.city;
  if (!city) {
    const ipInfo = await fetchIpInfo(signal);
    city = ipInfo?.city?.trim();
    if (!city) {
      return {
        kind: "weather",
        badge: "Weather",
        title: "Specify a city for weather",
        subtitle:
          'Could not detect location · Try "weather tokyo" or "weather london"',
        copyValue: "weather ",
      };
    }
  }

  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
  const geo = await fetchJson<OpenMeteoGeoResponse>(geoUrl, signal);
  const place = geo?.results?.[0];
  if (
    !place ||
    typeof place.latitude !== "number" ||
    typeof place.longitude !== "number"
  ) {
    return null;
  }

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code`;
  const forecast = await fetchJson<OpenMeteoForecastResponse>(
    forecastUrl,
    signal,
  );
  const current = forecast?.current;
  if (!current || typeof current.temperature_2m !== "number") return null;

  const tempC = current.temperature_2m;
  const feelsLikeC = current.apparent_temperature ?? tempC;
  const humidity = current.relative_humidity_2m ?? 0;
  const windKmh = current.wind_speed_10m ?? 0;
  const code = current.weather_code ?? -1;
  const condition = describeWeatherCode(code);
  const location = [place.name, place.country].filter(Boolean).join(", ");
  const tempDisplay = `${Math.round(tempC)}°C`;

  const result: WeatherUtilityResult = {
    kind: "weather",
    badge: "Weather",
    title: `${tempDisplay} · ${condition}`,
    subtitle: `${location} · Feels like ${Math.round(feelsLikeC)}°C · Humidity ${Math.round(humidity)}% · Wind ${Math.round(windKmh)} km/h`,
    copyValue: `${tempDisplay} ${condition} in ${location}`,
    location,
    temperatureC: tempC,
    feelsLikeC,
    humidity,
    windKmh,
    condition,
    weatherCode: code,
    meta: [
      { label: "Feels like", value: `${Math.round(feelsLikeC)}°C` },
      { label: "Humidity", value: `${Math.round(humidity)}%` },
      { label: "Wind", value: `${Math.round(windKmh)} km/h` },
    ],
  };

  setCached(query.cacheKey, result, WEATHER_TTL_MS);
  return result;
}

async function runDictionaryUtility(
  query: Extract<AsyncUtilityQuery, { kind: "dictionary" }>,
  signal?: AbortSignal,
): Promise<DictionaryUtilityResult | null> {
  const cached = getCached<DictionaryUtilityResult>(query.cacheKey);
  if (cached) return cached;

  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(query.word)}`;
  const data = await fetchJson<DictionaryApiEntry[]>(url, signal);
  const entry = Array.isArray(data) ? data[0] : undefined;
  const meaning = entry?.meanings?.[0];
  const def = meaning?.definitions?.[0];
  if (!entry || !meaning?.partOfSpeech || !def?.definition) return null;

  const word = entry.word ?? query.word;
  const phonetic =
    entry.phonetic?.trim() ||
    entry.phonetics?.find((p) => p.text?.trim())?.text?.trim() ||
    undefined;
  const partOfSpeech = meaning.partOfSpeech;
  const definition = def.definition;
  const example = def.example?.trim() || undefined;

  const result: DictionaryUtilityResult = {
    kind: "dictionary",
    badge: "Dictionary",
    title: definition,
    subtitle: `${word}${phonetic ? ` ${phonetic}` : ""} · ${partOfSpeech}`,
    copyValue: definition,
    word,
    phonetic,
    partOfSpeech,
    definition,
    example,
    meta: [
      { label: "Word", value: word },
      { label: "Part", value: partOfSpeech },
      ...(phonetic ? [{ label: "Phonetic", value: phonetic }] : []),
    ],
  };

  setCached(query.cacheKey, result, DICTIONARY_TTL_MS);
  return result;
}

/**
 * Execute a matched async utility query with caching and abort support.
 * Returns `null` on network errors, missing results, or aborted requests.
 */
export async function runAsyncUtility(
  query: AsyncUtilityQuery,
  signal?: AbortSignal,
): Promise<UtilityResult | null> {
  if (signal?.aborted) return null;

  try {
    switch (query.kind) {
      case "ip":
        return await runIpUtility(signal);
      case "currency":
        return await runCurrencyUtility(query, signal);
      case "weather":
        return await runWeatherUtility(query, signal);
      case "dictionary":
        return await runDictionaryUtility(query, signal);
    }
  } catch (err) {
    if (isAbortError(err)) return null;
    return null;
  }
}
