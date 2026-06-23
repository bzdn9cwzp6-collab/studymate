import * as React from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

interface EmptyStateProps {
  icon: React.ElementType;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  actionOnClick?: () => void;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, actionLabel, actionHref, actionOnClick, className }: EmptyStateProps) {
  return (
    <div className={cn("h-full min-h-[200px] flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 dark:bg-muted/10 p-8 text-center", className)}>
      <div className="w-14 h-14 rounded-2xl bg-muted/50 dark:bg-muted/60 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-muted-foreground/60" />
      </div>
      <p className="text-sm font-semibold text-foreground mb-1">{title}</p>
      <p className="text-[12px] text-muted-foreground mt-1 max-w-xs mx-auto">{description}</p>
      {actionLabel && (
        <div className="mt-4">
          {actionHref ? (
            <Link href={actionHref}>
              <Button variant="outline" size="sm" className="gap-2 rounded-xl">
                {actionLabel}
              </Button>
            </Link>
          ) : (
            <Button variant="outline" size="sm" className="gap-2 rounded-xl" onClick={actionOnClick}>
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

interface EmptyStateCompactProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  className?: string;
}

export function EmptyStateCompact({ icon, title, description, className }: EmptyStateCompactProps) {
  return (
    <div className={cn("rounded-lg border border-dashed bg-muted/20 dark:bg-muted/30 p-6 text-center", className)}>
      {icon && (
        <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-3">
          {React.isValidElement(icon) && React.cloneElement(icon as React.ReactElement<any>, { className: "w-6 h-6" })}
        </div>
      )}
      <p className="text-base font-bold text-foreground">{title}</p>
      {description && <p className="text-[12px] text-muted-foreground mt-1">{description}</p>}
    </div>
  );
}