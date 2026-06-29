/**
 * EmptyState Component
 * Modern, premium empty state for when there's no data to display
 */

import React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { LucideIcon } from "lucide-react";

export interface EmptyStateProps {
  /** Icon to display */
  icon?: LucideIcon;
  /** Title text */
  title: string;
  /** Description text */
  description?: string;
  /** Optional action button */
  action?: {
    label: string;
    onClick: () => void;
    href?: string;
  };
  /** Additional className */
  className?: string;
  /** Small variant for use in smaller containers */
  small?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  small = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-background/40 transition-all duration-200 hover:border-border/80",
        small ? "py-6 px-4" : "py-12 md:py-16 px-4 md:px-8",
        className
      )}
    >
      {/* Icon */}
      {Icon && (
        <div className={cn(
          "flex items-center justify-center rounded-full bg-muted/40 mb-4 transition-all duration-200",
          small
            ? "w-12 h-12"
            : "w-16 h-16 md:w-20 md:h-20"
        )}>
          <Icon className={cn(
            "text-muted-foreground transition-all duration-200",
            small ? "w-6 h-6" : "w-8 h-8 md:w-10 md:h-10"
          )} />
        </div>
      )}

      {/* Text */}
      <h3 className={cn(
        "font-bold text-center text-foreground mb-1 tracking-tight",
        small ? "text-base" : "text-lg md:text-xl"
      )}>
        {title}
      </h3>

      {description && (
        <p className={cn(
          "text-center text-muted-foreground max-w-sm mb-4 leading-relaxed",
          small ? "text-xs" : "text-sm"
        )}>
          {description}
        </p>
      )}

      {/* Action Button */}
      {action && (
        <Button
          onClick={action.onClick}
          size={small ? "sm" : "default"}
          variant="outline"
          className="gap-2"
          asChild={!!action.href}
        >
          {action.href ? <a href={action.href}>{action.label}</a> : action.label}
        </Button>
      )}
    </div>
  );
}
