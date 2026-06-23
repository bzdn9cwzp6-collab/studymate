import { useLocation } from "wouter";
import { useGetStats, getGetStatsQueryKey } from "@/api-client";
import { Flame } from "lucide-react";
import { PAGE_TITLES } from "@/lib/constants";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "./ThemeToggle";
import { Separator } from "@/components/ui/separator";

export function Header() {
  const [location] = useLocation();
  const { data: stats } = useGetStats({ query: { queryKey: getGetStatsQueryKey() } });

  const title = PAGE_TITLES[location] ?? "StudyMate";
  const streak = stats?.streak ?? 0;
  const hoursSpent = Math.round((stats?.hoursSpent ?? 0) * 10) / 10;

  return (
    <header className="glass relative z-40 border-b border-border/60 sticky top-0">
      <div className="flex items-center justify-between px-4 md:px-6 lg:px-8 h-14 md:h-[60px]">
        {/* Left: Sidebar Trigger (Mobile) & Page Title */}
        <div className="flex items-center gap-3 min-w-0 overflow-hidden">
          <SidebarTrigger className="shrink-0 text-muted-foreground hover:text-foreground" aria-label="Toggle sidebar" />
          <h1 className="text-xl md:text-2xl font-black tracking-tight text-gradient truncate">
            {title}
          </h1>
        </div>

        {/* Right: Stats & Info */}
        <div className="flex items-center gap-2 md:gap-3 ml-4 md:ml-6">
          {/* Streak Badge */}
          {streak > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-50 dark:bg-orange-950/30 border border-orange-100 dark:border-orange-800/50 hover:shadow-sm transition-all duration-200 cursor-help group" title={`${streak} day streak`}>
              <Flame className="w-4 h-4 text-orange-500 shrink-0 group-hover:animate-pulse" />
              <span className="text-xs md:text-sm font-semibold text-orange-600 dark:text-orange-400 hidden sm:inline">
                {streak}d
              </span>
            </div>
          )}

          {/* Study Time Badge */}
          {hoursSpent > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 hover:shadow-sm transition-all duration-200 cursor-help" title={`${hoursSpent}h total`}>
              <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              <span className="text-xs md:text-sm font-semibold text-primary hidden sm:inline">
                {hoursSpent}h
              </span>
            </div>
          )}

          {(streak > 0 || hoursSpent > 0) && (
            <Separator orientation="vertical" className="h-6 hidden sm:block" />
          )}

          {/* Theme Switcher */}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}