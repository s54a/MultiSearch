// ── Shared Formatting Helpers ───────────────────────────────────────────────

export function formatNumber(n: number, maxDecimals = 4): string {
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

export function parseNumericInput(raw: string): number {
  return Number(raw.replace(/,/g, ""));
}

export function stripTrailingZeros(n: number, maxDecimals = 6): string {
  return n.toFixed(maxDecimals).replace(/\.?0+$/, "");
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
