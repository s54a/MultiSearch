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
 * Displays a crisp favicon with instant paint, DuckDuckGo fallback,
 * optional local IndexedDB caching, and a monogram fallback when offline.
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
  const primarySrc =
    iconUrl ||
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
  const fallbackSrc = `https://icons.duckduckgo.com/ip3/${encodeURIComponent(domain)}.ico`;

  const [src, setSrc] = useState<string>(
    () => memoryCache.get(domain) ?? primarySrc,
  );
  const [stage, setStage] = useState<"primary" | "fallback" | "monogram">(
    "primary",
  );

  useEffect(() => {
    let active = true;
    setStage("primary");

    if (memoryCache.has(domain)) {
      setSrc(memoryCache.get(domain)!);
      return;
    }

    setSrc(primarySrc);

    if (!cacheLocally) return;

    void getCachedFavicon(domain).then((cached) => {
      if (!active) return;
      if (cached) {
        memoryCache.set(domain, cached);
        setSrc(cached);
        return;
      }

      // Best-effort local caching (if CORS blocks fetch, <img> still renders fine)
      fetch(primarySrc, { mode: "cors" })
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
          // CORS blocked on fetch; <img> still loads directly
        });
    });

    return () => {
      active = false;
    };
  }, [domain, primarySrc, cacheLocally]);

  const handleError = () => {
    if (stage === "primary" && src !== fallbackSrc) {
      setStage("fallback");
      setSrc(fallbackSrc);
    } else {
      setStage("monogram");
    }
  };

  const sizeClass =
    size === "sm"
      ? "h-4 w-4 text-[9px] rounded-[4px]"
      : size === "lg"
        ? "h-8 w-8 text-xs rounded-[8px]"
        : "h-5 w-5 text-[10px] rounded-[5px]";

  if (stage === "monogram") {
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
        onError={handleError}
        className="h-full w-full object-contain p-[1px]"
      />
    </span>
  );
}
