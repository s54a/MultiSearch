export interface WeatherSnapshot {
  location: string;
  temperatureC: number;
  feelsLikeC: number;
  humidity: number;
  windKmh: number;
  condition: string;
  fetchedAt: number;
}

const WEATHER_TTL_MS = 15 * 60 * 1000;
const weatherCache = new Map<string, WeatherSnapshot>();

const WMO_CONDITIONS: Record<number, string> = {
  0: "Clear",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Showers",
  82: "Heavy showers",
  95: "Thunderstorm",
};

function parseLatLon(input: string): { lat: number; lon: number } | null {
  const m = input.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lon = Number(m[2]);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return null;
  }
  return { lat, lon };
}

/**
 * Fetches live weather for a widget configured by city name or "lat, lon".
 * Uses Open-Meteo (free, zero API key) with a 15-minute memory cache.
 */
export async function fetchWidgetWeather(
  locationInput: string,
  signal?: AbortSignal,
): Promise<WeatherSnapshot | null> {
  const raw = locationInput.trim();
  if (!raw) return null;
  const key = raw.toLowerCase();

  const cached = weatherCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < WEATHER_TTL_MS) {
    return cached;
  }

  let lat: number;
  let lon: number;
  let displayName: string;

  const coords = parseLatLon(raw);
  if (coords) {
    lat = coords.lat;
    lon = coords.lon;
    displayName = `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
  } else {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(raw)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl, { signal });
    if (!geoRes.ok) return null;
    const geoData = (await geoRes.json()) as {
      results?: { name?: string; latitude?: number; longitude?: number }[];
    };
    const first = geoData.results?.[0];
    if (
      !first ||
      typeof first.latitude !== "number" ||
      typeof first.longitude !== "number"
    ) {
      return null;
    }
    lat = first.latitude;
    lon = first.longitude;
    displayName = first.name || raw;
  }

  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code`;
  const res = await fetch(forecastUrl, { signal });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    current?: {
      temperature_2m?: number;
      apparent_temperature?: number;
      relative_humidity_2m?: number;
      wind_speed_10m?: number;
      weather_code?: number;
    };
  };
  const c = data.current;
  if (!c || typeof c.temperature_2m !== "number") return null;

  const snapshot: WeatherSnapshot = {
    location: displayName,
    temperatureC: Math.round(c.temperature_2m),
    feelsLikeC: Math.round(c.apparent_temperature ?? c.temperature_2m),
    humidity: Math.round(c.relative_humidity_2m ?? 0),
    windKmh: Math.round(c.wind_speed_10m ?? 0),
    condition: WMO_CONDITIONS[c.weather_code ?? 0] ?? "Clear",
    fetchedAt: Date.now(),
  };
  weatherCache.set(key, snapshot);
  return snapshot;
}

export type WeatherClickTarget =
  "google" | "accuweather" | "weather.com" | "open-meteo" | "custom";

export function buildWeatherClickUrl(
  target: WeatherClickTarget,
  location: string,
  customTemplate?: string,
): string {
  const cleanLoc = location.trim() || "weather";
  const encoded = encodeURIComponent(cleanLoc);
  switch (target) {
    case "accuweather":
      return `https://www.accuweather.com/en/search-locations?query=${encoded}`;
    case "weather.com":
      return `https://weather.com/search/enhancedlocalsearch?where=${encoded}`;
    case "open-meteo":
      return "https://open-meteo.com/";
    case "custom": {
      const tpl = customTemplate?.trim();
      if (!tpl) {
        return `https://www.google.com/search?q=weather+${encoded}`;
      }
      return tpl.replace(/%s/g, encoded).replace(/\{location\}/gi, encoded);
    }
    default:
      return `https://www.google.com/search?q=weather+${encoded}`;
  }
}
