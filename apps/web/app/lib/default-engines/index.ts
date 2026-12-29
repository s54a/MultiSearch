import type { SearchEngine } from "../types";
import { CORE_ENGINES } from "./engines-core";
import { DEV_SOCIAL_ENGINES } from "./engines-dev-social";
import { LIFESTYLE_ENGINES } from "./engines-lifestyle";

export { TRANSLATE_LANGUAGES } from "./languages";

/**
 * Curated seed engines combining:
 * 1. Deduplicated sites from the legacy MultiSearch platforms.js
 * 2. Custom site-search entries from the user's Brave screenshots
 * 3. Multi-param examples for e-commerce sorting / brand filtering
 */
export const DEFAULT_ENGINES: SearchEngine[] = [
  ...CORE_ENGINES,
  ...DEV_SOCIAL_ENGINES,
  ...LIFESTYLE_ENGINES,
];

export const ENGINE_CATEGORIES = [
  "Search",
  "AI",
  "Shopping",
  "Dev",
  "Video",
  "Social",
  "Knowledge",
  "Productivity",
  "Finance",
  "News",
  "Design",
  "Music",
  "Education",
  "Travel",
  "Health",
  "Custom",
] as const;
