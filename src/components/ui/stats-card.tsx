import * as React from "react";
import { Card, CardContent } from "./card";
import { cn } from "@/lib/utils";

// StatsCard removed - use StatPill or premium components instead

interface StatPillProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  tone?: "slate" | "blue" | "emerald" | "amber" | "rose" | "violet";
  className?: string;
}

const PILL_TONES: Record<string, string> = {
  slate: "bg-slate-50 dark:bg-slate-950/30 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800/50",
  blue: "bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/50",
  emerald: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50",
  amber: "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/50",
  rose: "bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50",
  violet: "bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400 border-violet-200 dark:border-violet-800/50",
};

export function StatPill({ icon, label, value, sub, tone = "slate", className }: StatPillProps) {
  const toneClass = PILL_TONES[tone] || PILL_TONES.slate;
  
  return (
    <div className={cn("rounded-xl border p-4 transition-all duration-200 hover:shadow-sm", toneClass, className)}>
      <div className="flex items-center gap-2.5 mb-2">
        <div className="w-7 h-7 rounded-md bg-white/60 dark:bg-white/10 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider opacity-70 hidden sm:inline">{label}</span>
      </div>
      <p className="text-xl font-bold tracking-tight leading-none">
        {value}{sub && <span className="text-[10px] opacity-70 mt-1 font-medium block sm:hidden">{sub}</span>}
      </p>
      {sub && <p className="text-[10px] opacity-70 mt-1 font-medium hidden sm:block">{sub}</p>}
    </div>
  );
}