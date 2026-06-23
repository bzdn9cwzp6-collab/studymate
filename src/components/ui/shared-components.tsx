import * as React from 'react';
import { cn } from '@/lib/utils';
import { Badge } from './badge';
import { StatPill } from './stats-card';

interface FilterTabsProps<T extends string> {
  tabs: T[];
  activeTab: T;
  onTabChange: (tab: T) => void;
  labels?: Record<T, string>;
  badgeCounts?: Record<T, number>;
  className?: string;
}

export function FilterTabs<T extends string>({ tabs, activeTab, onTabChange, labels, badgeCounts, className }: FilterTabsProps<T>) {
  return (
    <div className={cn('flex items-center gap-2 p-1 bg-muted/50 rounded-lg w-fit', className)}>
      {tabs.map((tab) => (
        <button
          key={tab}
          onClick={() => onTabChange(tab)}
          className={cn(
            'px-4 py-2 rounded-md text-[13px] font-medium transition-all capitalize',
            activeTab === tab
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {labels?.[tab] ?? tab}
          {badgeCounts?.[tab] && badgeCounts[tab] > 0 && (
            <span className='ml-1.5 text-[10px] bg-destructive/10 text-destructive px-1.5 py-0.5 rounded-full font-bold'>
              {badgeCounts[tab]}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeader({ title, description, action, className }: SectionHeaderProps) {
  return (
    <div className={cn('flex flex-col sm:flex-row sm:items-center justify-between gap-3', className)}>
      <div>
        <h3 className='text-base font-semibold tracking-tight text-foreground'>{title}</h3>
        {description && <p className='text-[12px] text-muted-foreground mt-1'>{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

interface InfoBannerProps {
  icon: React.ReactNode;
  text: string;
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  className?: string;
}

export function InfoBanner({ icon, text, tone = 'default', className }: InfoBannerProps) {
  const toneClasses = {
    default: 'border-primary/20 bg-primary/[0.03] dark:bg-primary/10',
    primary: 'border-primary/20 bg-primary/[0.05] dark:bg-primary/10',
    success: 'border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/60 dark:bg-emerald-950/20',
    warning: 'border-amber-200 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-950/20',
    danger: 'border-destructive/20 bg-destructive/[0.03] dark:bg-destructive/10',
  };
  
  return (
    <div className={cn('flex items-start gap-3 rounded-xl border p-4 transition-all duration-200 hover:shadow-sm', toneClasses[tone], className)}>
      <div className='w-9 h-9 rounded-2xl bg-white/60 dark:bg-white/10 flex items-center justify-center shrink-0'>{icon}</div>
      <p className='text-[12px] font-medium leading-snug text-foreground/90'>{text}</p>
    </div>
  );
}
