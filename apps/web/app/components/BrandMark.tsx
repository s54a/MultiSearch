import { useId } from "react";

import { deriveBrandPalette, deriveBrandRadii } from "@/lib/brand";
import { DEFAULT_BORDER_RADIUS } from "@/lib/radius";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  accent?: string;
  borderRadius?: number;
  size?: number;
  className?: string;
  title?: string;
}

/**
 * MultiSearch "Stacked Lens" brand emblem.
 * Automatically adapts gradient shading, lens contrast, and corner radius to app settings.
 */
export function BrandMark({
  accent = "#e6e2d8",
  borderRadius = DEFAULT_BORDER_RADIUS,
  size = 28,
  className,
  title,
}: BrandMarkProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const bgId = `ms-bg-${safeId}`;
  const rimId = `ms-rim-${safeId}`;
  const palette = deriveBrandPalette(accent);
  const radii = deriveBrandRadii(borderRadius);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("shrink-0 select-none", className)}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient
          id={bgId}
          x1="6"
          y1="4"
          x2="58"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={palette.light} />
          <stop offset="48%" stopColor={palette.base} />
          <stop offset="100%" stopColor={palette.dark} />
        </linearGradient>
        <linearGradient
          id={rimId}
          x1="32"
          y1="2"
          x2="32"
          y2="62"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx={radii.outer}
        fill={`url(#${bgId})`}
      />
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx={radii.rim}
        stroke={`url(#${rimId})`}
        strokeWidth="1.5"
      />
      <rect
        x="27"
        y="12"
        width="24"
        height="24"
        rx={radii.back}
        fill={palette.ink}
        fillOpacity="0.22"
      />
      <rect
        x="20"
        y="18"
        width="25"
        height="25"
        rx={radii.mid}
        fill={palette.ink}
        fillOpacity="0.38"
      />
      <rect
        x="12"
        y="24"
        width="28"
        height="28"
        rx={radii.front}
        fill={palette.ink}
      />
      <circle
        cx="24.5"
        cy="36.5"
        r="6"
        stroke={palette.lensStroke}
        strokeWidth="3.4"
      />
      <path
        d="M29 41L33.5 45.5"
        stroke={palette.lensStroke}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
