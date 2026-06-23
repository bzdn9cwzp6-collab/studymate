/**
 * Premium UI Components
 * Modern, reusable components for dashboard and pages
 */

import React from "react";
import { cn } from "@/lib/utils";
import { LucideIcon, ArrowUp, ArrowDown } from "lucide-react";
import { Card, CardContent } from "./card";
import { Badge } from "./badge";

export function MiniMetric({
  icon, label, value, hint,
}: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <Card className="border-border/60 hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            {icon}
          </span>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
        </div>
        <p className="text-2xl font-black tabular-nums leading-none">{value}</p>
        <p className="text-[11px] text-muted-foreground mt-1.5 truncate">{hint}</p>
      </CardContent>
    </Card>
  );
}

export function HeroStrip({
  icon,
  title,
  subtitle,
  actions,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-primary/10 via-background to-background p-5 sm:p-6", className)}>
      <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div>
            {subtitle && (
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {subtitle}
              </p>
            )}
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{title}</h1>
          </div>
        </div>
        {actions && (
          <div className="flex flex-wrap gap-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Section Header
 * Displays a section title with optional icon and description
 */
export interface SectionHeaderProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  icon: Icon,
  title,
  description,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn("flex items-start justify-between gap-4 mb-6", className)}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 mb-2">
          {Icon && <Icon className="w-6 h-6 md:w-7 md:h-7 text-primary shrink-0" />}
          <h2 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
            {title}
          </h2>
        </div>
        {description && (
          <p className="text-sm text-muted-foreground max-w-2xl">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0 mt-1">{action}</div>}
    </div>
  );
}

/**
 * Stat Card Component (Modern)
 * Enhanced stat card with trend indicator and hover effects
 */
export interface ModernStatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  unit?: string;
  trend?: {
    value: number;
    isPositive: boolean;
    label: string;
  };
  iconColor?: string;
  onClick?: () => void;
  className?: string;
}

export function ModernStatCard({
  icon: Icon,
  label,
  value,
  unit,
  trend,
  iconColor = "bg-primary/10",
  onClick,
  className,
}: ModernStatCardProps) {
  return (
    <Card
      className={cn(
        "group transition-all duration-300 hover:shadow-lg overflow-hidden cursor-default",
        onClick && "cursor-pointer",
        className
      )}
      onClick={onClick}
    >
      <CardContent className="p-5 md:p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div
            className={cn(
              "w-12 h-12 md:w-14 md:h-14 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300 group-hover:scale-110",
              iconColor
            )}
          >
            <Icon className="w-6 h-6 md:w-7 md:h-7 text-primary" />
          </div>

          {trend && (
            <div
              className={cn(
                "flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold",
                trend.isPositive
                  ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50"
                  : "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/50"
              )}
            >
              {trend.isPositive ? (
                <ArrowUp className="w-3 h-3" />
              ) : (
                <ArrowDown className="w-3 h-3" />
              )}
              {trend.label}
            </div>
          )}
        </div>

        <p className="text-xs md:text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">
          {label}
        </p>

        <div className="flex items-baseline gap-2">
          <p className="text-3xl md:text-4xl font-black text-foreground tracking-tight">
            {value}
          </p>
          {unit && <span className="text-sm md:text-base font-semibold text-muted-foreground">{unit}</span>}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Info Card
 * Displays informational content with optional action
 */
export interface InfoCardProps {
  title: string;
  description: string;
  variant?: "default" | "success" | "warning" | "danger" | "info";
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
}

export function InfoCard({
  title,
  description,
  variant = "default",
  icon: Icon,
  action,
  className,
}: InfoCardProps) {
  const variantStyles = {
    default:
      "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/50",
    success:
      "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50",
    warning:
      "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50",
    danger:
      "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/50",
    info: "bg-cyan-50 dark:bg-cyan-950/30 border-cyan-200 dark:border-cyan-800/50",
  };

  const textVariantStyles = {
    default: "text-blue-900 dark:text-blue-300",
    success: "text-emerald-900 dark:text-emerald-300",
    warning: "text-amber-900 dark:text-amber-300",
    danger: "text-red-900 dark:text-red-300",
    info: "text-cyan-900 dark:text-cyan-300",
  };

  const descriptionVariantStyles = {
    default: "text-blue-800 dark:text-blue-400",
    success: "text-emerald-800 dark:text-emerald-400",
    warning: "text-amber-800 dark:text-amber-400",
    danger: "text-red-800 dark:text-red-400",
    info: "text-cyan-800 dark:text-cyan-400",
  };

  return (
    <div
      className={cn(
        "rounded-lg border p-4 md:p-5 transition-all duration-200",
        variantStyles[variant],
        className
      )}
    >
      <div className="flex items-start gap-3">
        {Icon && (
          <Icon className={cn("w-5 h-5 mt-0.5 shrink-0", textVariantStyles[variant])} />
        )}

        <div className="flex-1 min-w-0">
          <h4 className={cn("font-semibold text-sm mb-1", textVariantStyles[variant])}>
            {title}
          </h4>
          <p className={cn("text-sm leading-relaxed", descriptionVariantStyles[variant])}>
            {description}
          </p>
        </div>

        {action && <div className="shrink-0 ml-2">{action}</div>}
      </div>
    </div>
  );
}

/**
 * Progress Card
 * Displays progress towards a goal with visual indicator
 */
export interface ProgressCardProps {
  label: string;
  value: number;
  max: number;
  unit?: string;
  color?: "primary" | "success" | "warning" | "danger";
  showLabel?: boolean;
  className?: string;
}

export function ProgressCard({
  label,
  value,
  max,
  unit,
  color = "primary",
  showLabel = true,
  className,
}: ProgressCardProps) {
  const percentage = Math.round((value / max) * 100);

  const colorStyles = {
    primary: "bg-primary",
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    danger: "bg-red-500",
  };

  return (
    <Card className={className}>
      <CardContent className="p-5 md:p-6">
        <div className="flex items-center justify-between gap-4 mb-3">
          <p className="text-sm font-semibold text-foreground">{label}</p>
          <p className="text-sm font-bold text-muted-foreground">
            {value} / {max}
            {unit && ` ${unit}`}
          </p>
        </div>

        <div className="relative w-full h-3 bg-muted rounded-full overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all duration-500", colorStyles[color])}
            style={{ width: `${percentage}%` }}
          />
        </div>

        {showLabel && (
          <p className="text-xs text-muted-foreground mt-2">{percentage}% complete</p>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Metric Row
 * Displays a metric with label and value in a compact format
 */
export interface MetricRowProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  badge?: { label: string; variant?: "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "info" };
  className?: string;
}

export function MetricRow({
  label,
  value,
  icon: Icon,
  badge,
  className,
}: MetricRowProps) {
  return (
    <div className={cn("flex items-center justify-between gap-3 py-2", className)}>
      <div className="flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4 text-muted-foreground shrink-0" />}
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="font-semibold text-foreground">{value}</span>
        {badge && <Badge variant={badge.variant}>{badge.label}</Badge>}
      </div>
    </div>
  );
}
