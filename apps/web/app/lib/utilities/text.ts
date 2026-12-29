import { clamp } from "./format";
import type { TextUtilityResult } from "./types";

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

export function evaluateDevText(trimmed: string): TextUtilityResult | null {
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
