import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "whitespace-nowrap inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-200",
  {
    variants: {
      variant: {
        default: "border border-primary/30 bg-primary/10 text-primary hover:bg-primary/15",
        secondary: "border border-secondary/30 bg-secondary/10 text-secondary hover:bg-secondary/15",
        destructive: "border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15",
        outline: "border border-border bg-background text-foreground hover:bg-accent",
        success: "border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400",
        warning: "border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400",
        info: "border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants };