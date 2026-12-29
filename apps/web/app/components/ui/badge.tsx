import type * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "muted",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "muted" | "accent" | "outline";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-chip px-2 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap",
        variant === "muted" && "bg-muted text-muted-foreground",
        variant === "accent" && "bg-accent-soft text-accent",
        variant === "outline" &&
          "shadow-[0_0_0_1px_var(--border-strong)] text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}
