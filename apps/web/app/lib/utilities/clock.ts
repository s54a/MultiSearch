import type { ClockUtilityResult } from "./types";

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

export function evaluateClock(trimmed: string): ClockUtilityResult | null {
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
