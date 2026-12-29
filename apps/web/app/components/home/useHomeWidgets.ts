import { useEffect, useState } from "react";

import {
  fetchAndCacheQuote,
  parseCustomQuotes,
  pickQuoteOnLoad,
  type QuoteItem,
  type QuoteSource,
} from "@/lib/quotes";
import { fetchWidgetWeather, type WeatherSnapshot } from "@/lib/weather";

export interface UseHomeWidgetsOptions {
  hydrated: boolean;
  quoteSource: QuoteSource;
  zenCustomQuote: string;
  showWeatherWidget: boolean;
  weatherLocation: string;
}

export function useHomeWidgets({
  hydrated,
  quoteSource,
  zenCustomQuote,
  showWeatherWidget,
  weatherLocation,
}: UseHomeWidgetsOptions) {
  const [activeQuote, setActiveQuote] = useState<QuoteItem | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);

  // Pick a fresh quote on every client load (and fetch/cache a new API quote for 7 days in mixed mode)
  useEffect(() => {
    if (!hydrated) return;
    const customList = parseCustomQuotes(zenCustomQuote);
    setActiveQuote((prev) =>
      pickQuoteOnLoad(quoteSource, customList, prev?.text),
    );
    if (quoteSource === "mixed") {
      void fetchAndCacheQuote();
    }
  }, [hydrated, quoteSource, zenCustomQuote]);

  // Minimal configurable Weather Widget (city name or lat, lon)
  useEffect(() => {
    if (!hydrated || !showWeatherWidget) {
      setWeather(null);
      return;
    }
    const loc = weatherLocation?.trim();
    if (!loc) return;
    const controller = new AbortController();
    void fetchWidgetWeather(loc, controller.signal)
      .then((snap) => {
        if (!controller.signal.aborted && snap) setWeather(snap);
      })
      .catch(() => {
        // Silently keep last weather snapshot if offline
      });
    return () => controller.abort();
  }, [hydrated, showWeatherWidget, weatherLocation]);

  const handleNextQuote = () => {
    if (!activeQuote) return;
    setActiveQuote(
      pickQuoteOnLoad(
        quoteSource,
        parseCustomQuotes(zenCustomQuote),
        activeQuote.text,
      ),
    );
  };

  return { activeQuote, setActiveQuote, weather, handleNextQuote };
}
