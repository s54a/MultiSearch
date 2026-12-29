import type { QuoteItem } from "./types";

export const QUOTES_CACHE_KEY = "multisearch:v2:quotes-cache";
export const CUSTOM_QUOTE_INDEX_KEY = "multisearch:v2:custom-quote-idx";
export const QUOTE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const QUOTE_CACHE_MAX_ENTRIES = 50;

export const DEFAULT_FETCH_TIMEOUT_MS = 6000;

const NAVAL_QUOTE_TEXTS: readonly string[] = [
  "Seek wealth, not money or status. Wealth is having assets that earn while you sleep.",
  "Earn with your mind, not your time.",
  "Play long-term games with long-term people.",
  "All the returns in life, whether in wealth, relationships, or knowledge, come from compound interest.",
  "Pick business partners with high intelligence, energy, and, above all, integrity.",
  "You're not going to get rich renting out your time. You must own equity (a piece of a business) to gain your financial freedom.",
  "Specific knowledge is found by pursuing your genuine curiosity and passion rather than whatever is hot right now.",
  "Code and media are permissionless leverage. They're the leverage behind the newly rich.",
  "Fortunes require leverage. Business leverage comes from capital, people, and products with no marginal cost of replication.",
  "Learn to sell. Learn to build. If you can do both, you will be unstoppable.",
  "Escape competition through authenticity.",
  "No one can compete with you on being you.",
  "Productize yourself.",
  "Impatience with actions, patience with results.",
  "Work as hard as you can. Even though who you work with and what you work on are more important than how hard you work.",
  "If you can't see yourself working with someone for life, don't work with them for a day.",
  "Set and enforce an aspirational personal hourly rate.",
  "Study microeconomics, game theory, psychology, persuasion, ethics, mathematics, and computers.",
  "Judgment requires experience, but can be built faster by learning foundational skills.",
  "Read what you love until you love to read.",
  "Reading is faster than listening. Doing is faster than watching.",
  "The genuine love for reading itself, when cultivated, is a superpower.",
  "The most important skill for getting rich is becoming a perpetual learner.",
  "Inspiration is perishable; act on it immediately.",
  "A calm mind, a fit body, and a house full of love. These things cannot be bought. They must be earned.",
  "Health, love, and your mission, in that order. Nothing else matters.",
  "The three big ones in life are wealth, health, and happiness. We pursue them in that order, but their importance is reverse.",
  "Happiness is a choice and a skill, and you can dedicate yourself to learning that skill and making that choice.",
  "Happiness is the state when nothing is missing.",
  "Desire is a contract that you make with yourself to be unhappy until you get what you want.",
  "Peace is happiness at rest, and happiness is peace in motion.",
  "A busy calendar and a busy mind will destroy your ability to do anything great.",
  "A rational person can find peace by cultivating indifference to things outside of their control.",
  "Meditation is intermittent fasting for the mind.",
  "Self-esteem is just the reputation you have with yourself.",
  "The closer you want to get to the truth, the more silent you have to become inside.",
  "The measure of wisdom is how calm you are when facing any given situation.",
  "Retirement is when you stop sacrificing today for an imaginary tomorrow.",
  "Money won't solve all of your problems, but it will solve all of your money problems.",
  "If you're evenly split on a difficult decision, take the path more painful in the short term.",
];

export const NAVAL_QUOTES: readonly QuoteItem[] = NAVAL_QUOTE_TEXTS.map(
  (text) => ({
    text,
    author: "Naval Ravikant",
    origin: "naval",
  }),
);

const CALM_QUOTE_TEXTS: readonly string[] = [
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

export const CALM_QUOTES: readonly QuoteItem[] = CALM_QUOTE_TEXTS.map(
  (text) => ({
    text,
    origin: "calm",
  }),
);

interface QuoteEndpoint {
  url: string;
  parse: (data: unknown) => { text: string; author?: string } | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/\s+/g, " ");
  return cleaned.length > 0 ? cleaned : null;
}

function cleanAuthor(value: unknown): string | undefined {
  return cleanText(value) ?? undefined;
}

/**
 * Free, no-key, CORS-verified quotes endpoints (ordered by preference).
 * - dummyjson.com/quotes/random: HTTP 200, echoes Origin in ACAO
 * - thequoteshub.com/api/: HTTP 200, ACAO: *
 * - api.adviceslip.com/advice: HTTP 200, ACAO: *
 */
export const QUOTE_ENDPOINTS: readonly QuoteEndpoint[] = [
  {
    url: "https://dummyjson.com/quotes/random",
    parse: (data) => {
      if (!isRecord(data)) return null;
      const text = cleanText(data.quote);
      if (!text) return null;
      const author = cleanAuthor(data.author);
      return author ? { text, author } : { text };
    },
  },
  {
    url: "https://thequoteshub.com/api/",
    parse: (data) => {
      if (!isRecord(data)) return null;
      const text = cleanText(data.text);
      if (!text) return null;
      const author = cleanAuthor(data.author);
      return author ? { text, author } : { text };
    },
  },
  {
    url: "https://api.adviceslip.com/advice",
    parse: (data) => {
      if (!isRecord(data) || !isRecord(data.slip)) return null;
      const text = cleanText(data.slip.advice);
      return text ? { text } : null;
    },
  },
];
