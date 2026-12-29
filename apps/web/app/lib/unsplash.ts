export interface UnsplashPhotoResult {
  url: string;
  credit: {
    name: string;
    profileUrl: string;
    photoUrl: string;
  };
}

/**
 * Resolves the Unsplash Access Key from user settings or optional Vite env var.
 * Never hardcodes secrets in client code.
 */
export function getEffectiveUnsplashKey(userKey?: string): string {
  const clean = userKey?.trim();
  if (clean) return clean;
  const envKey = (
    import.meta.env?.VITE_UNSPLASH_ACCESS_KEY as string | undefined
  )?.trim();
  return envKey || "";
}

/**
 * Fetches a random landscape photo from Unsplash API for the requested category.
 */
export async function fetchUnsplashPhoto(
  category: string,
  accessKey: string,
): Promise<UnsplashPhotoResult> {
  const key = accessKey.trim();
  if (!key) {
    throw new Error("Add your Unsplash Access Key first.");
  }

  const query = category.trim() || "minimal";
  const endpoint = new URL("https://api.unsplash.com/photos/random");
  endpoint.searchParams.set("query", query);
  endpoint.searchParams.set("orientation", "landscape");
  endpoint.searchParams.set("content_filter", "high");

  const res = await fetch(endpoint.toString(), {
    headers: {
      Authorization: `Client-ID ${key}`,
      "Accept-Version": "v1",
    },
  });

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error("Invalid Unsplash Access Key (401).");
    }
    if (res.status === 403) {
      throw new Error("Unsplash rate limit reached (403). Try again later.");
    }
    throw new Error(`Unsplash request failed (${res.status}).`);
  }

  const data = (await res.json()) as {
    urls?: { regular?: string; full?: string; raw?: string };
    user?: { name?: string; links?: { html?: string } };
    links?: { html?: string };
  };

  const baseUrl = data.urls?.raw ?? data.urls?.regular ?? data.urls?.full;
  if (!baseUrl) {
    throw new Error("Unsplash did not return a photo URL.");
  }

  const url = data.urls?.raw
    ? `${data.urls.raw}&auto=format&fit=crop&w=2200&q=84`
    : baseUrl;

  const utm = "utm_source=multisearch&utm_medium=referral";
  return {
    url,
    credit: {
      name: data.user?.name || "Unsplash Photographer",
      profileUrl: `${data.user?.links?.html || "https://unsplash.com"}?${utm}`,
      photoUrl: `${data.links?.html || "https://unsplash.com"}?${utm}`,
    },
  };
}
