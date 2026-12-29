import type * as React from "react";

import { cn } from "@/lib/utils";

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-chip bg-muted px-3 text-sm text-foreground shadow-[0_0_0_1px_var(--border)] transition-[box-shadow,background-color] duration-150 outline-none placeholder:text-subtle focus:shadow-[0_0_0_1.5px_var(--accent)]",
        className,
      )}
      {...props}
    />
  );
}
