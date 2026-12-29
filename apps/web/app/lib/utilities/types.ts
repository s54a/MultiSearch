// ── Public Types ────────────────────────────────────────────────────────────

/** Key-value detail chip displayed alongside a utility result. */
export interface UtilityMetaItem {
  label: string;
  value: string;
}

interface UtilityBase {
  badge: string;
  title: string;
  subtitle: string;
  copyValue: string;
  meta?: ReadonlyArray<UtilityMetaItem>;
}

/** Result from the offline unit converter. */
export interface UnitUtilityResult extends UtilityBase {
  kind: "unit";
  fromValue: number;
  fromUnit: string;
  toValue: number;
  toUnit: string;
  category: "length" | "weight" | "temperature" | "data" | "speed" | "time";
}

/** Result from the world clock or timezone converter. */
export interface ClockUtilityResult extends UtilityBase {
  kind: "clock";
  timezone: string;
  timeText: string;
  dateText: string;
  offsetLabel: string;
}

/** Result from the color format converter. */
export interface ColorUtilityResult extends UtilityBase {
  kind: "color";
  swatch: string;
  hex: string;
  rgb: string;
  hsl: string;
}

/** Result from dev, text, or date-math utilities. */
export interface TextUtilityResult extends UtilityBase {
  kind:
    | "uuid"
    | "password"
    | "timestamp"
    | "base64"
    | "url"
    | "case"
    | "stats"
    | "date";
}

/** Result from the live public IP lookup utility. */
export interface IpUtilityResult extends UtilityBase {
  kind: "ip";
  ip: string;
  location?: string;
  isp?: string;
}

/** Result from the live currency converter utility. */
export interface CurrencyUtilityResult extends UtilityBase {
  kind: "currency";
  amount: number;
  from: string;
  to: string;
  converted: number;
  rate: number;
  date?: string;
}

/** Result from the live weather utility (fields optional for fallback prompts). */
export interface WeatherUtilityResult extends UtilityBase {
  kind: "weather";
  location?: string;
  temperatureC?: number;
  feelsLikeC?: number;
  humidity?: number;
  windKmh?: number;
  condition?: string;
  weatherCode?: number;
}

/** Result from the live dictionary definition utility. */
export interface DictionaryUtilityResult extends UtilityBase {
  kind: "dictionary";
  word: string;
  phonetic?: string;
  partOfSpeech: string;
  definition: string;
  example?: string;
}

/** Discriminated union of every sync and async utility result. */
export type UtilityResult =
  | UnitUtilityResult
  | ClockUtilityResult
  | ColorUtilityResult
  | TextUtilityResult
  | IpUtilityResult
  | CurrencyUtilityResult
  | WeatherUtilityResult
  | DictionaryUtilityResult;

/** Descriptor returned by `matchAsyncUtility` for live fetchable utilities. */
export type AsyncUtilityQuery =
  | { kind: "ip"; cacheKey: string; label: string }
  | {
      kind: "currency";
      cacheKey: string;
      label: string;
      amount: number;
      from: string;
      to: string;
    }
  | {
      kind: "weather";
      cacheKey: string;
      label: string;
      city?: string;
    }
  | {
      kind: "dictionary";
      cacheKey: string;
      label: string;
      word: string;
    };

// ── Internal Async API Response Types ───────────────────────────────────────

export interface IpWhoIsResponse {
  success?: boolean;
  ip?: string;
  city?: string;
  region?: string;
  country?: string;
  connection?: { isp?: string; org?: string };
}

export interface IpApiResponse {
  ip?: string;
  city?: string;
  region?: string;
  country_name?: string;
  org?: string;
}

export interface IpifyResponse {
  ip?: string;
}

export interface FrankfurterResponse {
  rates?: Record<string, number>;
  date?: string;
}

export interface OpenMeteoGeoResponse {
  results?: Array<{
    name?: string;
    admin1?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
  }>;
}

export interface OpenMeteoForecastResponse {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    weather_code?: number;
  };
}

export interface DictionaryApiEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string }>;
  meanings?: Array<{
    partOfSpeech?: string;
    definitions?: Array<{
      definition?: string;
      example?: string;
    }>;
  }>;
}
