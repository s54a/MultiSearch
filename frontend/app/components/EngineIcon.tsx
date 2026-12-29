import { useEffect, useState } from "react";
import { getCachedFavicon, saveCachedFavicon } from "@/lib/idb";
import { cn, extractDomain, monogramColor } from "@/lib/utils";

const memoryCache = new Map<string, string>();

interface EngineIconProps {
  name: string;
  url: string;
  iconUrl?: string;
  cacheLocally?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Displays a crisp favicon with optional local IndexedDB caching.
 * Falls back cleanly to a tinted monogram badge when offline or blocked.
 */
export function EngineIcon({
  name,
  url,
  iconUrl,
  cacheLocally = true,
  size = "md",
  className,
}: EngineIconProps) {
  const domain = extractDomain(url);
  const remoteSrc =
    iconUrl ||
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;

  const [src, setSrc] = useState<string | null>(
    () => memoryCache.get(domain) ?? null,
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);

    if (memoryCache.has(domain)) {
      setSrc(memoryCache.get(domain)!);
      return;
    }

    if (!cacheLocally) {
      setSrc(remoteSrc);
      return;
    }

    void getCachedFavicon(domain).then((cached) => {
      if (!active) return;
      if (cached) {
        memoryCache.set(domain, cached);
        setSrc(cached);
        return;
      }
      // Show remote immediately while opportunistically trying to cache locally
      setSrc(remoteSrc);

      // Best-effort local caching (some hosts block CORS; if so we still display via <img>)
      fetch(remoteSrc, { mode: "cors" })
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => {
          if (!blob || !active) return;
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === "string") {
              memoryCache.set(domain, reader.result);
              void saveCachedFavicon(domain, reader.result);
              if (active) setSrc(reader.result);
            }
          };
          reader.readAsDataURL(blob);
        })
        .catch(() => {
          // CORS blocked on fetch; <img> src still works smoothly
        });
    });

    return () => {
      active = false;
    };
  }, [domain, remoteSrc, cacheLocally]);

  const sizeClass =
    size === "sm"
      ? "h-4 w-4 text-[9px] rounded-[4px]"
      : size === "lg"
        ? "h-8 w-8 text-xs rounded-[8px]"
        : "h-5 w-5 text-[10px] rounded-[5px]";

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        style={{ backgroundColor: monogramColor(name) }}
        className={cn(
          "inline-flex shrink-0 items-center justify-center font-semibold text-white uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]",
          sizeClass,
          className,
        )}
      >
        {name.trim().charAt(0) || "?"}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-white/10 shadow-[0_0_0_1px_rgba(255,255,255,0.1)]",
        sizeClass,
        className,
      )}
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain p-[1px]"
      />
    </span>
  );
}
