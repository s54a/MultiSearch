import type { ThemeId } from "./types";

const DB_NAME = "multisearch-idb";
const DB_VERSION = 1;
const STORE_WALLPAPERS = "wallpapers";
const STORE_FAVICONS = "favicons";

interface CachedFavicon {
  domain: string;
  dataUrl: string;
  savedAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB unavailable"));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_WALLPAPERS)) {
          db.createObjectStore(STORE_WALLPAPERS);
        }
        if (!db.objectStoreNames.contains(STORE_FAVICONS)) {
          db.createObjectStore(STORE_FAVICONS, { keyPath: "domain" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        reject(request.error ?? new Error("IndexedDB open failed"));
      };
    });
  }
  return dbPromise;
}

export async function saveWallpaperBlob(
  theme: ThemeId,
  blob: Blob,
): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_WALLPAPERS, "readwrite");
    tx.objectStore(STORE_WALLPAPERS).put(blob, theme);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getWallpaperBlob(theme: ThemeId): Promise<Blob | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WALLPAPERS, "readonly");
      const req = tx.objectStore(STORE_WALLPAPERS).get(theme);
      req.onsuccess = () => resolve((req.result as Blob) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteWallpaperBlob(theme: ThemeId): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_WALLPAPERS, "readwrite");
      tx.objectStore(STORE_WALLPAPERS).delete(theme);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage errors
  }
}

const FAVICON_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

export async function getCachedFavicon(domain: string): Promise<string | null> {
  try {
    const db = await openDb();
    const record = await new Promise<CachedFavicon | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_FAVICONS, "readonly");
        const req = tx.objectStore(STORE_FAVICONS).get(domain);
        req.onsuccess = () => resolve(req.result as CachedFavicon | undefined);
        req.onerror = () => reject(req.error);
      },
    );
    if (!record) return null;
    if (Date.now() - record.savedAt > FAVICON_TTL_MS) return null;
    return record.dataUrl;
  } catch {
    return null;
  }
}

export async function saveCachedFavicon(
  domain: string,
  dataUrl: string,
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_FAVICONS, "readwrite");
      tx.objectStore(STORE_FAVICONS).put({
        domain,
        dataUrl,
        savedAt: Date.now(),
      } satisfies CachedFavicon);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cache write errors
  }
}

export async function clearCachedFavicons(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_FAVICONS, "readwrite");
      tx.objectStore(STORE_FAVICONS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}
