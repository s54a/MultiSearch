import type { TextUtilityResult } from "./types";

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

export function evaluateDate(trimmed: string): TextUtilityResult | null {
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
