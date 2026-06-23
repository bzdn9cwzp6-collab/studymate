/**
 * Skeleton Loaders
 * Modern, premium skeleton loaders with shimmer animation
 */

import React from "react";
import { cn } from "@/lib/utils";

/**
 * Card skeleton - mimics the shape of a card component
 */
export function CardSkeleton({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid gap-4 md:gap-6", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-border/20 bg-card p-4 md:p-6 animate-pulse"
        >
          <div className="space-y-3">
            <div className="h-4 w-24 rounded-full bg-muted" />
            <div className="h-8 w-32 rounded-full bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Table skeleton - mimics a table structure
 */
export function TableSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {/* Header */}
      <div className="flex gap-4 p-4 rounded-xl border border-border/20 bg-muted/20 animate-pulse">
        <div className="h-4 w-24 rounded-full bg-muted flex-1" />
        <div className="h-4 w-32 rounded-full bg-muted" />
        <div className="h-4 w-16 rounded-full bg-muted" />
      </div>

      {/* Rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex gap-4 p-4 rounded-xl border border-border/20 bg-card animate-pulse"
        >
          <div className="h-4 w-24 rounded-full bg-muted flex-1" />
          <div className="h-4 w-32 rounded-full bg-muted" />
          <div className="h-4 w-16 rounded-full bg-muted" />
        </div>
      ))}
    </div>
  );
}

/**
 * Stat card skeleton
 */
export function StatCardSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-4", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-border/20 bg-card p-4 md:p-6 animate-pulse"
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="w-11 h-11 rounded-lg bg-muted" />
            <div className="w-12 h-6 rounded-full bg-muted" />
          </div>
          <div className="space-y-2">
            <div className="h-3 w-20 rounded-full bg-muted" />
            <div className="h-6 w-16 rounded-full bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Chart skeleton
 */
export function ChartSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn(
      "rounded-xl border border-border/20 bg-card p-6 animate-pulse",
      className
    )}>
      <div className="space-y-6">
        {/* Title */}
        <div className="h-5 w-32 rounded-full bg-muted" />

        {/* Chart area */}
        <div className="h-48 rounded-lg bg-muted/50 flex items-end gap-2 p-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-lg bg-muted"
              style={{ height: `${Math.random() * 100}%` }}
            />
          ))}
        </div>

        {/* Legend */}
        <div className="flex gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-muted" />
              <div className="h-3 w-24 rounded-full bg-muted" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * List skeleton
 */
export function ListSkeleton({ items = 5, className }: { items?: number; className?: string }) {
  return (
    <div className={cn("space-y-3", className)}>
      {Array.from({ length: items }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg border border-border/20 bg-card p-3 md:p-4 animate-pulse"
        >
          <div className="flex items-center gap-3">
            <div className="w-4 h-4 rounded-full bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 rounded-full bg-muted" />
              <div className="h-3 w-full max-w-xs rounded-full bg-muted/60" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
