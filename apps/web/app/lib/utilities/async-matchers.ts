import { parseNumericInput } from "./format";
import type { AsyncUtilityQuery } from "./types";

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
