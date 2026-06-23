import { useLocation } from "wouter";
import { useGetStats, getGetStatsQueryKey } from "@/api-client";
import { Flame } from "lucide-react";
import { PAGE_TITLES } from "@/lib/constants";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function Header() {
  const [location] = useLocation();
  const { data: stats } = useGetStats({ query: { queryKey: getGetStatsQueryKey() } });

  const title = PAGE_TITLES[location] ?? "StudyMate";
  const streak = stats?.streak ?? 0;
  const hoursSpent = Math.round((stats?.hoursSpent ?? 0) * 10) / 10;

  return (
    <header className="relative z-40 border-b border-border/50 bg-background/95 backdrop-blur-sm sticky top-0">
      <div className="flex items-center justify-between px-4 md:px-6 lg:px-8 h-14 md:h-[60px]">
        {/* Left: Sidebar Trigger (Mobile) & Page Title */}
        <div className="flex items-center gap-3 min-w-0 overflow-hidden">
          <SidebarTrigger className="md:hidden shrink-0" />
          <h1 className="text-xl md:text-2xl font-black tracking-tight text-foreground truncate">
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
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-800/50 hover:shadow-sm transition-all duration-200 cursor-help" title={`${hoursSpent}h total`}>
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
              <span className="text-xs md:text-sm font-semibold text-blue-600 dark:text-blue-400 hidden sm:inline">
                {hoursSpent}h
              </span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}