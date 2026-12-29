import {
  CURRENCY_TTL_MS,
  DICTIONARY_TTL_MS,
  fetchJson,
  getCached,
  getStoredFx,
  IP_TTL_MS,
  isAbortError,
  setCached,
  setStoredFx,
  WEATHER_TTL_MS,
} from "./cache";
import { formatNumber, stripTrailingZeros } from "./format";
import type {
  AsyncUtilityQuery,
  CurrencyUtilityResult,
  DictionaryApiEntry,
  DictionaryUtilityResult,
  FrankfurterResponse,
  IpApiResponse,
  IpifyResponse,
  IpUtilityResult,
  IpWhoIsResponse,
  OpenMeteoForecastResponse,
  OpenMeteoGeoResponse,
  UtilityMetaItem,
  UtilityResult,
  WeatherUtilityResult,
} from "./types";

// ── Async Fetchers ──────────────────────────────────────────────────────────

async function fetchIpInfo(
  signal?: AbortSignal,
): Promise<IpApiResponse | null> {
  const cached = getCached<IpApiResponse>("ipapi:raw");
  if (cached) return cached;

  // Primary: ipwho.is (no 429 rate-limit walls, permissive CORS, full geo + ISP)
  const who = await fetchJson<IpWhoIsResponse>("https://ipwho.is/", signal);
  if (
    who &&
    who.success !== false &&
    typeof who.ip === "string" &&
    who.ip.trim()
  ) {
    const normalized: IpApiResponse = {
      ip: who.ip.trim(),
      city: who.city,
      region: who.region,
      country_name: who.country,
      org: who.connection?.isp ?? who.connection?.org,
    };
    setCached("ipapi:raw", normalized, IP_TTL_MS);
    return normalized;
  }

  // Secondary: ipapi.co
  const data = await fetchJson<IpApiResponse>("https://ipapi.co/json/", signal);
  if (data && typeof data.ip === "string" && data.ip.trim()) {
    setCached("ipapi:raw", data, IP_TTL_MS);
    return data;
  }
  return null;
}

async function runIpUtility(
  signal?: AbortSignal,
): Promise<IpUtilityResult | null> {
  const cached = getCached<IpUtilityResult>("ip:current");
  if (cached) return cached;

  const info = await fetchIpInfo(signal);
  if (info?.ip) {
    const locationParts = [info.city, info.region, info.country_name].filter(
      (part): part is string => typeof part === "string" && part.length > 0,
    );
    const location =
      locationParts.length > 0 ? locationParts.join(", ") : undefined;
    const isp =
      typeof info.org === "string" && info.org.trim()
        ? info.org.trim()
        : undefined;
    const subtitleParts = [location, isp].filter((part): part is string =>
      Boolean(part),
    );
    const meta: UtilityMetaItem[] = [];
    if (location) meta.push({ label: "Location", value: location });
    if (isp) meta.push({ label: "ISP", value: isp });

    const result: IpUtilityResult = {
      kind: "ip",
      badge: "IP",
      title: info.ip,
      subtitle:
        subtitleParts.length > 0
          ? subtitleParts.join(" · ")
          : "Public IP address",
      copyValue: info.ip,
      ip: info.ip,
      location,
      isp,
      meta: meta.length > 0 ? meta : undefined,
    };
    setCached("ip:current", result, IP_TTL_MS);
    return result;
  }

  const fallback = await fetchJson<IpifyResponse>(
    "https://api.ipify.org?format=json",
    signal,
  );
  if (fallback && typeof fallback.ip === "string" && fallback.ip.trim()) {
    const result: IpUtilityResult = {
      kind: "ip",
      badge: "IP",
      title: fallback.ip,
      subtitle: "Public IP address (via ipify)",
      copyValue: fallback.ip,
      ip: fallback.ip,
    };
    setCached("ip:current", result, IP_TTL_MS);
    return result;
  }

  return null;
}

function formatCurrencyAmount(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: Math.abs(value) < 1 ? 4 : 2,
    }).format(value);
  } catch {
    return `${formatNumber(value, 2)} ${currency}`;
  }
}

async function runCurrencyUtility(
  query: Extract<AsyncUtilityQuery, { kind: "currency" }>,
  signal?: AbortSignal,
): Promise<CurrencyUtilityResult | null> {
  const rateKey = `${query.from}:${query.to}`;
  let fx =
    getCached<{ rate: number; date?: string }>(`fxrate:${rateKey}`) ??
    getStoredFx(rateKey);

  if (!fx) {
    const url = `https://api.frankfurter.app/latest?from=${encodeURIComponent(query.from)}&to=${encodeURIComponent(query.to)}`;
    const data = await fetchJson<FrankfurterResponse>(url, signal);
    const rate = data?.rates?.[query.to];
    if (typeof rate !== "number" || !Number.isFinite(rate)) return null;
    fx = { rate, date: data?.date };
    setCached(`fxrate:${rateKey}`, fx, CURRENCY_TTL_MS);
    setStoredFx(rateKey, fx, CURRENCY_TTL_MS);
  } else {
    setCached(`fxrate:${rateKey}`, fx, CURRENCY_TTL_MS);
  }

  const converted = query.amount * fx.rate;
  const formattedOut = formatCurrencyAmount(converted, query.to);
  const formattedIn = formatCurrencyAmount(query.amount, query.from);
  const rateText = `1 ${query.from} = ${stripTrailingZeros(fx.rate, 4)} ${query.to}`;

  return {
    kind: "currency",
    badge: "Currency",
    title: formattedOut,
    subtitle: `${formattedIn} → ${formattedOut} · ${rateText}${fx.date ? ` (${fx.date})` : ""}`,
    copyValue: formattedOut,
    amount: query.amount,
    from: query.from,
    to: query.to,
    converted,
    rate: fx.rate,
    date: fx.date,
    meta: [
      { label: "Rate", value: rateText },
      ...(fx.date ? [{ label: "Date", value: fx.date }] : []),
    ],
  };
}

function describeWeatherCode(code: number): string {
  if (code === 0) return "Clear sky";
  if (code === 1) return "Mainly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Foggy";
  if (code >= 51 && code <= 55) return "Drizzle";
  if (code === 56 || code === 57) return "Freezing drizzle";
  if (code >= 61 && code <= 65) return "Rain";
  if (code === 66 || code === 67) return "Freezing rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code === 85 || code === 86) return "Snow showers";
  if (code === 95) return "Thunderstorm";
  if (code === 96 || code === 99) return "Thunderstorm with hail";
  return "Unknown";
}

async function runWeatherUtility(
  query: Extract<AsyncUtilityQuery, { kind: "weather" }>,
  signal?: AbortSignal,
): Promise<WeatherUtilityResult | null> {
  const cached = getCached<WeatherUtilityResult>(query.cacheKey);
  if (cached) return cached;

  let city = query.city;
  if (!city) {
    const ipInfo = await fetchIpInfo(signal);
    city = ipInfo?.city?.trim();
    if (!city) {
      return {
        kind: "weather",
        badge: "Weather",
        title: "Specify a city for weather",
        subtitle:
          'Could not detect location · Try "weather tokyo" or "weather london"',
        copyValue: "weather ",
      };
    }
  }

  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
  const geo = await fetchJson<OpenMeteoGeoResponse>(geoUrl, signal);
  const place = geo?.results?.[0];
  if (
    !place ||
    typeof place.latitude !== "number" ||
    typeof place.longitude !== "number"
  ) {
    return null;
  }

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code`;
  const forecast = await fetchJson<OpenMeteoForecastResponse>(
    forecastUrl,
    signal,
  );
  const current = forecast?.current;
  if (!current || typeof current.temperature_2m !== "number") return null;

  const tempC = current.temperature_2m;
  const feelsLikeC = current.apparent_temperature ?? tempC;
  const humidity = current.relative_humidity_2m ?? 0;
  const windKmh = current.wind_speed_10m ?? 0;
  const code = current.weather_code ?? -1;
  const condition = describeWeatherCode(code);
  const location = [place.name, place.country].filter(Boolean).join(", ");
  const tempDisplay = `${Math.round(tempC)}°C`;

  const result: WeatherUtilityResult = {
    kind: "weather",
    badge: "Weather",
    title: `${tempDisplay} · ${condition}`,
    subtitle: `${location} · Feels like ${Math.round(feelsLikeC)}°C · Humidity ${Math.round(humidity)}% · Wind ${Math.round(windKmh)} km/h`,
    copyValue: `${tempDisplay} ${condition} in ${location}`,
    location,
    temperatureC: tempC,
    feelsLikeC,
    humidity,
    windKmh,
    condition,
    weatherCode: code,
    meta: [
      { label: "Feels like", value: `${Math.round(feelsLikeC)}°C` },
      { label: "Humidity", value: `${Math.round(humidity)}%` },
      { label: "Wind", value: `${Math.round(windKmh)} km/h` },
    ],
  };

  setCached(query.cacheKey, result, WEATHER_TTL_MS);
  return result;
}

async function runDictionaryUtility(
  query: Extract<AsyncUtilityQuery, { kind: "dictionary" }>,
  signal?: AbortSignal,
): Promise<DictionaryUtilityResult | null> {
  const cached = getCached<DictionaryUtilityResult>(query.cacheKey);
  if (cached) return cached;

  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(query.word)}`;
  const data = await fetchJson<DictionaryApiEntry[]>(url, signal);
  const entry = Array.isArray(data) ? data[0] : undefined;
  const meaning = entry?.meanings?.[0];
  const def = meaning?.definitions?.[0];
  if (!entry || !meaning?.partOfSpeech || !def?.definition) return null;

  const word = entry.word ?? query.word;
  const phonetic =
    entry.phonetic?.trim() ||
    entry.phonetics?.find((p) => p.text?.trim())?.text?.trim() ||
    undefined;
  const partOfSpeech = meaning.partOfSpeech;
  const definition = def.definition;
  const example = def.example?.trim() || undefined;

  const result: DictionaryUtilityResult = {
    kind: "dictionary",
    badge: "Dictionary",
    title: definition,
    subtitle: `${word}${phonetic ? ` ${phonetic}` : ""} · ${partOfSpeech}`,
    copyValue: definition,
    word,
    phonetic,
    partOfSpeech,
    definition,
    example,
    meta: [
      { label: "Word", value: word },
      { label: "Part", value: partOfSpeech },
      ...(phonetic ? [{ label: "Phonetic", value: phonetic }] : []),
    ],
  };

  setCached(query.cacheKey, result, DICTIONARY_TTL_MS);
  return result;
}

/**
 * Execute a matched async utility query with caching and abort support.
 * Returns `null` on network errors, missing results, or aborted requests.
 */
export async function runAsyncUtility(
  query: AsyncUtilityQuery,
  signal?: AbortSignal,
): Promise<UtilityResult | null> {
  if (signal?.aborted) return null;

  try {
    switch (query.kind) {
      case "ip":
        return await runIpUtility(signal);
      case "currency":
        return await runCurrencyUtility(query, signal);
      case "weather":
        return await runWeatherUtility(query, signal);
      case "dictionary":
        return await runDictionaryUtility(query, signal);
    }
  } catch (err) {
    if (isAbortError(err)) return null;
    return null;
  }
}
