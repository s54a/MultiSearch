export type QuoteSource = "mixed" | "naval" | "custom";
export type QuoteOrigin = "naval" | "calm" | "api" | "custom";

export interface QuoteItem {
  text: string;
  author?: string;
  origin: QuoteOrigin;
}

export interface CachedQuote {
  text: string;
  author?: string;
  savedAt: number;
}

export interface FetchQuoteOptions {
  now?: number;
  signal?: AbortSignal;
  fetcher?: (
    input: string | URL | Request,
    init?: RequestInit,
  ) => Promise<Response>;
  timeoutMs?: number;
}
