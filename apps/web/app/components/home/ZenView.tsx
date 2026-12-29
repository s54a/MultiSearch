import { CloudSun } from "lucide-react";
import { motion } from "motion/react";

import type { QuoteItem } from "@/lib/quotes";
import type { AppSettings, ThemeId } from "@/lib/types";
import { buildWeatherClickUrl, type WeatherSnapshot } from "@/lib/weather";

export interface ZenViewProps {
  theme: ThemeId;
  now: Date | null;
  formattedTime: string;
  zenFullDate: string;
  zenGreeting: string;
  zenShowClock: boolean;
  zenShowDate: boolean;
  zenShowGreeting: boolean;
  zenShowQuote: boolean;
  showWeatherWidget: boolean;
  weather: WeatherSnapshot | null;
  weatherClickTarget: AppSettings["weatherClickTarget"];
  weatherLocation: string;
  weatherCustomUrl: string;
  activeQuote: QuoteItem | null;
  onNextQuote: () => void;
}

export function ZenView({
  theme,
  now,
  formattedTime,
  zenFullDate,
  zenGreeting,
  zenShowClock,
  zenShowDate,
  zenShowGreeting,
  zenShowQuote,
  showWeatherWidget,
  weather,
  weatherClickTarget,
  weatherLocation,
  weatherCustomUrl,
  activeQuote,
  onNextQuote,
}: ZenViewProps) {
  return (
    <motion.div
      key="zen-stage"
      initial={{ opacity: 0, scale: 0.99 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
      className="flex w-full max-w-4xl flex-1 flex-col items-center justify-between gap-12 select-none"
    >
      {/* Top calm group: monumental airy time + full date */}
      <div className="flex flex-col items-center gap-3">
        {zenShowClock && now && (
          <div
            className={
              theme === "terminal"
                ? "font-mono text-6xl font-light tracking-tight text-accent tabular-nums sm:text-[clamp(4.5rem,11vw,8.5rem)] sm:leading-none"
                : "text-6xl font-light tracking-[-0.04em] text-foreground tabular-nums sm:text-[clamp(4.75rem,12vw,9rem)] sm:leading-none"
            }
            style={{
              textShadow:
                theme === "light"
                  ? "0 2px 24px rgba(255,255,255,0.45)"
                  : "0 6px 34px rgba(0,0,0,0.42)",
            }}
          >
            {formattedTime}
          </div>
        )}
        {zenShowDate && now && (
          <p
            className="text-sm font-normal tracking-[0.06em] text-foreground/80 sm:text-base"
            style={{
              textShadow:
                theme === "light"
                  ? "0 1px 12px rgba(255,255,255,0.5)"
                  : "0 2px 14px rgba(0,0,0,0.5)",
            }}
          >
            {zenFullDate}
          </p>
        )}
      </div>

      {/* Bottom editorial group: greeting, compact weather summary, and quiet quote */}
      <div className="flex max-w-xl flex-col items-center gap-2.5">
        {zenShowGreeting && (
          <p
            className={
              theme === "terminal"
                ? "font-mono text-2xl font-normal tracking-tight text-accent sm:text-4xl"
                : "text-2xl font-medium tracking-[-0.02em] text-foreground sm:text-4xl"
            }
            style={{
              textShadow:
                theme === "light"
                  ? "0 1px 16px rgba(255,255,255,0.45)"
                  : "0 4px 22px rgba(0,0,0,0.45)",
            }}
          >
            {zenGreeting}
          </p>
        )}
        {showWeatherWidget && weather && (
          <a
            href={buildWeatherClickUrl(
              weatherClickTarget,
              weather.location || weatherLocation,
              weatherCustomUrl,
            )}
            target="_blank"
            rel="noopener noreferrer"
            title="Click for full forecast"
            className="group flex flex-col items-center gap-2 transition-opacity hover:opacity-100"
            style={{
              textShadow:
                theme === "light"
                  ? "0 1px 12px rgba(255,255,255,0.5)"
                  : "0 2px 16px rgba(0,0,0,0.5)",
            }}
          >
            <span className="text-xs font-normal tracking-wide text-foreground/85 sm:text-sm">
              {weather.condition} in {weather.location}. Currently{" "}
              {weather.temperatureC}°.
            </span>
            <span className="inline-flex items-center gap-2 text-lg font-medium text-foreground tabular-nums sm:text-xl">
              <CloudSun className="h-5 w-5 text-accent" />
              <span>{weather.temperatureC}°</span>
            </span>
          </a>
        )}
        {zenShowQuote && activeQuote && (
          <button
            type="button"
            onClick={onNextQuote}
            title="Click for another quote"
            className="mt-3 max-w-lg text-center opacity-80 transition-opacity hover:opacity-100"
            style={{
              textShadow:
                theme === "light"
                  ? "0 1px 12px rgba(255,255,255,0.5)"
                  : "0 2px 14px rgba(0,0,0,0.5)",
            }}
          >
            <p className="text-xs text-foreground/85 italic sm:text-sm">
              “{activeQuote.text}”
            </p>
            {activeQuote.author && (
              <span className="mt-0.5 block text-[11px] font-medium tracking-wide text-foreground/60">
                - {activeQuote.author}
              </span>
            )}
          </button>
        )}
      </div>
    </motion.div>
  );
}
