const ZEN_QUOTES = [
  "Simplicity is the ultimate sophistication.",
  "Clarity precedes mastery.",
  "Focus is a matter of deciding what things you are not going to do.",
  "Less noise, deeper work.",
  "Make it simple, but significant.",
  "One thing at a time, done well.",
  "Small deliberate steps compound faster than frantic sprints.",
  "Silence is where clear ideas surface.",
  "Energy flows where attention goes.",
  "Build things that feel calm to use.",
  "Subtract until only the essential remains.",
  "Speed follows clarity.",
];

/** Picks a calm daily quote deterministically so it stays grounded across reloads. */
export function getZenQuote(customQuote?: string): string {
  const clean = customQuote?.trim();
  if (clean) return clean;
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000,
  );
  return ZEN_QUOTES[dayOfYear % ZEN_QUOTES.length];
}
