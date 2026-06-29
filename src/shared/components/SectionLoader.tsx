import { cn } from "@/lib/utils";
import { Skeleton } from "@/shared/ui";

export function SectionLoader({ 
  className,
  lines = 3,
}: { 
  className?: string;
  lines?: number;
}) {
  return (
    <div className={cn("space-y-4 p-6", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-5/6" />
          <Skeleton className="h-5 w-4/6" />
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ 
  className,
}: { 
  className?: string;
}) {
  return (
    <div className={cn("rounded-3xl border bg-card p-6 shadow-lg animate-pulse", className)}>
      <div className="flex items-center gap-4 mb-4">
        <Skeleton className="h-12 w-12 rounded-2xl" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
      </div>
    </div>
  );
}

export function TableSkeleton({ 
  rows = 5,
  columns = 4,
  className,
}: { 
  rows?: number;
  columns?: number;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border bg-card overflow-hidden", className)}>
      <div className="border-b border-border/60">
        <div className={cn("grid gap-4 p-4", `grid-cols-${columns}`)}>
          {Array.from({ length: columns }).map((_, i) => (
            <Skeleton key={`header-${i}`} className="h-4 w-full" />
          ))}
        </div>
      </div>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={`row-${rowIdx}`} className={cn("border-b border-border/30 last:border-0", `grid-cols-${columns}`)}>
          <div className={cn("grid gap-4 p-4", `grid-cols-${columns}`)}>
            {Array.from({ length: columns }).map((_, colIdx) => (
              <Skeleton key={`cell-${rowIdx}-${colIdx}`} className="h-5 w-full" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}