import { useEffect, useState } from "react";

export function useClock(enabled: boolean, showSeconds: boolean) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    if (!enabled) return;
    setNow(new Date());
    const intervalMs = showSeconds ? 1000 : 15000;
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [enabled, showSeconds]);

  return now;
}

export function formatClockTime(
  now: Date | null,
  showSeconds: boolean,
): string {
  if (!now) return "";
  return now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    ...(showSeconds ? { second: "2-digit" } : {}),
  });
}

export function formatShortDate(now: Date | null): string {
  if (!now) return "";
  return now.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatFullDate(now: Date | null): string {
  if (!now) return "";
  return now.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function getGreeting(now: Date | null): string {
  const h = now ? now.getHours() : new Date().getHours();
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 22) return "Good evening";
  return "Good night";
}
