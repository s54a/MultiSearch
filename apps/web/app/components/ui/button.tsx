import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "ms-btn inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        default: "bg-accent text-accent-foreground shadow-sm hover:opacity-92",
        secondary:
          "bg-muted text-foreground shadow-[0_0_0_1px_var(--border)] hover:bg-surface-hover",
        ghost:
          "bg-transparent text-muted-foreground hover:bg-surface-hover hover:text-foreground",
        outline:
          "bg-transparent text-foreground shadow-[0_0_0_1px_var(--border-strong)] hover:bg-surface-hover",
        danger:
          "bg-transparent text-danger hover:bg-[color-mix(in_srgb,var(--danger)_12%,transparent)]",
      },
      size: {
        default: "h-9 rounded-chip px-3.5 text-sm",
        sm: "h-8 rounded-chip px-2.5 text-xs",
        lg: "h-10 rounded-inner px-4.5 text-sm",
        icon: "h-10 w-10 rounded-inner",
        "icon-sm": "h-8 w-8 rounded-chip",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { buttonVariants };
