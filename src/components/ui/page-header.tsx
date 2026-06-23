import * as React from "react";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";
import { CalendarDays } from "lucide-react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  description?: string;
  action?: React.ReactNode;
  badge?: string;
  date?: string;
  className?: string;
}

export function AppPageHeader({ title, subtitle, description, action, badge, date, className }: PageHeaderProps) {
  return (
    <div className={cn("rounded-3xl border border-border/70 bg-gradient-to-br from-primary/10 via-background to-background p-5 sm:p-6 shadow-sm", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          {badge && (
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary" className="rounded-full text-[11px] font-semibold">
                {badge}
              </Badge>
            </div>
          )}
          {date && (
            <div className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              <CalendarDays className="w-4 h-4" />
              {date}
            </div>
          )}
          <h1 className={cn("text-2xl sm:text-3xl font-black tracking-tight text-foreground", description ? "text-2xl sm:text-3xl" : "text-3xl")}>
            {title}
          </h1>
          {description && (
            <p className="text-sm text-muted-foreground mt-1 max-w-2xl">{description}</p>
          )}
          {subtitle && !badge && !date && (
            <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
          )}
        </div>
        {action && <div className="flex-shrink-0">{action}</div>}
      </div>
    </div>
  );
}