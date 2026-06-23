import { useMemo, useState, useCallback } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Target, TrendingUp, Clock, CheckCircle2, XCircle, Flame, Trophy, Zap,
  BarChart3, BookOpen, ArrowUpRight, ArrowDownRight, Activity,
} from "lucide-react";
import { HeroStrip } from "@/components/ui/premium-components";
import {
  useGetMocks, getGetMocksQueryKey,
  useGetDailyMissions, getGetDailyMissionsQueryKey,
  useGetStudyHistory, getGetStudyHistoryQueryKey,
  useGetReports, getGetReportsQueryKey,
  type DailyMission,
  type MockScore,
  type StudyHistoryPoint,
} from "@/api-client";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn, SUBJECT_COLORS, SUBJECT_LABELS, todayISO, formatTimeMinutes } from "@/lib/utils";
import { SUBJECTS_CONFIG, SUBJECT_KEY_MAP } from "@/lib/constants";
import { parseTaskString, getMissionTasks } from "@/lib/task-utils";

type TimeRange = "7d" | "30d" | "all";
type SectionKey = "reasoning" | "quant" | "english" | "ga";

const SECTION_OPTIONS: { key: SectionKey; label: string; color: string }[] = [
  { key: "reasoning", label: "Reasoning", color: "#3b82f6" },
  { key: "quant", label: "Quant", color: "#a855f7" },
  { key: "english", label: "English", color: "#22c55e" },
  { key: "ga", label: "GA", color: "#f59e0b" },
];

const STUDY_SUBJECTS = [
  { key: "reasoning", label: "Reasoning", timeKey: "reasoningSelf", color: "#3b82f6" },
  { key: "quantAptitude", label: "Quant", timeKey: "quantSelf", color: "#a855f7" },
  { key: "english", label: "English", timeKey: "englishSelf", color: "#22c55e" },
  { key: "generalAwareness", label: "GA", timeKey: "gaSelf", color: "#f59e0b" },
  { key: "mockTest", label: "Mock / Test", timeKey: "mockTest", color: "#ef4444" },
  { key: "revision", label: "Revision", timeKey: "revision", color: "#14b8a6" },
];

function formatDateShort(dateKey: string) {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatReportDate(dateKey: string) {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function getScoreBreakdown(mock: MockScore) {
  const totalMarks = mock.totalMarks ?? mock.totalQuestions ?? 0;
  const attempted = mock.attemptedQuestions ?? totalMarks;
  const wrong = Math.min(mock.wrongAnswers ?? 0, attempted);
  const correct = mock.correctAnswers ?? Math.max(0, attempted - wrong);
  const penalty = wrong * 0.25;
  const score = mock.score ?? correct - penalty;
  return {
    totalMarks,
    attempted,
    wrong,
    correct,
    score,
    penalty,
    accuracy: attempted > 0 ? (correct / attempted) * 100 : 0,
    scorePercent: totalMarks > 0 ? (score / totalMarks) * 100 : 0,
  };
}

function average(values: number[]) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

function round(value: number) {
  return Math.round(value);
}

function getTaskTotals(mission: DailyMission) {
  const tasks = getMissionTasks(mission, false);
  const done = getMissionTasks(mission, true);
  return { 
    total: tasks.length, 
    completed: tasks.length - done.length, 
    pending: done.length 
  };
}

/**
 * Transforms a daily mission into report rows for each subject.
 * Each row includes task lists and their completion status.
 * @param mission - The daily mission to transform
 * @returns Array of subject report rows with task breakdown
 */
function getTaskReportRows(mission: DailyMission) {
  const allTasks = getMissionTasks(mission, false);
  const incompleteTasks = getMissionTasks(mission, true);
  const doneKeys = new Set(mission.doneTasks ?? []);
  const log = mission.timeLog as Record<string, number> | undefined;
  
  return STUDY_SUBJECTS.map((subject) => {
    const subjectTasks = allTasks.filter((task) => task.subject === subject.key);
    const completedCount = subjectTasks.length - incompleteTasks.filter((t) => t.subject === subject.key).length;
    const total = subjectTasks.length;
    const pending = total - completedCount;
    
    return {
      subject: subject.label,
      completed: completedCount,
      pending,
      total,
      completionPct: total > 0 ? Math.round((completedCount / total) * 100) : 0,
      minutes: log?.[subject.timeKey as keyof typeof log] ?? 0,
      completedTasks: subjectTasks.filter((t) => doneKeys.has(`${t.subject}|||${t.item}`)).map((t) => t.item),
      pendingTasks: subjectTasks.filter((t) => !doneKeys.has(`${t.subject}|||${t.item}`)).map((t) => t.item),
      color: subject.color,
    };
  }).filter((row) => row.total > 0 || row.minutes > 0);
}

function filterByDateRange<T extends { date: string }>(items: T[] | undefined, range: TimeRange): T[] {
  if (!items || items.length === 0) return [];
  if (range === "all") return items;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - (range === "7d" ? 7 : 30));
  const cutoffStr = cutoff.toISOString().split("T")[0];
  return items.filter((item) => item.date >= cutoffStr);
}

function EmptyState({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description: string }) {
  return (
    <div className="h-full min-h-[200px] flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 dark:bg-muted/10 p-8 text-center">
      <div className="w-12 h-12 rounded-full bg-muted/50 dark:bg-muted/60 flex items-center justify-center mb-3">
        <Icon className="w-6 h-6 text-muted-foreground/60" />
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="text-[11px] text-muted-foreground mt-1 max-w-[200px]">{description}</p>
    </div>
  );
}

function StatPill({ icon, label, value, sub, tone = "slate" }: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  tone?: "slate" | "blue" | "emerald" | "amber" | "rose" | "violet";
}) {
  const tones: Record<string, string> = {
    slate: "bg-slate-50 dark:bg-slate-950/30 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800/50",
    blue: "bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/50",
    emerald: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50",
    amber: "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/50",
    rose: "bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50",
    violet: "bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400 border-violet-200 dark:border-violet-800/50",
  };
  return (
    <div className={cn("rounded-xl border p-4 transition-all duration-200 hover:shadow-sm", tones[tone])}>
      <div className="flex items-center gap-2.5 mb-2">
        <div className="w-7 h-7 rounded-md bg-white/60 dark:bg-white/10 flex items-center justify-center shrink-0">{icon}</div>
        <span className="text-[10px] font-bold uppercase tracking-wider opacity-70 hidden sm:inline">{label}</span>
      </div>
      <p className="text-xl font-bold tracking-tight leading-none">{value}</p>
      {sub && <p className="text-[10px] opacity-70 mt-1 font-medium hidden sm:block">{sub}</p>}
    </div>
  );
}

function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="text-[11px] font-semibold text-muted-foreground w-9 text-right tabular-nums">{value}h</span>
    </div>
  );
}

export default function Analytics() {
  const { data: mocks } = useGetMocks({ query: { queryKey: getGetMocksQueryKey() } });
  const { data: dailyMissions } = useGetDailyMissions({ query: { queryKey: getGetDailyMissionsQueryKey() } });
  const { data: studyHistory } = useGetStudyHistory({ query: { queryKey: getGetStudyHistoryQueryKey() } });
  const { data: reports } = useGetReports({ query: { queryKey: getGetReportsQueryKey() } });

  const [timeRange, setTimeRange] = useState<TimeRange>("30d");
  const [selectedSectionKey, setSelectedSectionKey] = useState<SectionKey>("reasoning");
  const [selectedTaskDate, setSelectedTaskDate] = useState(todayISO());
  const [selectedSubjectDate, setSelectedSubjectDate] = useState(todayISO());
  const [chartTab, setChartTab] = useState<"overview" | "subjects">("overview");

  const filteredMocks = useMemo(() => filterByDateRange(mocks, timeRange), [mocks, timeRange]);
  const filteredMissions = useMemo(() => filterByDateRange(dailyMissions, timeRange), [dailyMissions, timeRange]);

  const fullMocks = useMemo(() => filteredMocks.filter((m) => m.mockType === "full_mock"), [filteredMocks]);
  const sectionalMocks = useMemo(() => filteredMocks.filter((m) => m.mockType === "sectional"), [filteredMocks]);

  const summary = useMemo(() => {
    const breakdowns = filteredMocks.map(getScoreBreakdown);
    const total = filteredMocks.length;
    const full = fullMocks.length;
    const sectional = sectionalMocks.length;
    const avgScore = total > 0 ? round(average(breakdowns.map((b) => b.scorePercent))) : null;
    const avgAccuracy = total > 0 ? round(average(breakdowns.map((b) => b.accuracy))) : null;
    const avgPenalty = total > 0 ? Number(average(breakdowns.map((b) => b.penalty)).toFixed(2)) : null;
    const bestScore = total > 0 ? Math.max(...filteredMocks.map((m) => m.score)) : null;
    const worstScore = total > 0 ? Math.min(...filteredMocks.map((m) => m.score)) : null;
    return { total, full, sectional, avgScore, avgAccuracy, avgPenalty, bestScore, worstScore };
  }, [filteredMocks, fullMocks.length, sectionalMocks.length]);

  const selectedSection = SECTION_OPTIONS.find((s) => s.key === selectedSectionKey) ?? SECTION_OPTIONS[0];

  const selectedSectionTrend = useMemo(() => {
    return sectionalMocks
      .filter((mock) => mock.subject === selectedSectionKey)
      .slice()
      .reverse()
      .map((mock, index) => ({
        label: `#${index + 1}`,
        score: Number(getScoreBreakdown(mock).scorePercent.toFixed(1)),
        date: mock.date,
        title: mock.title,
      }));
  }, [sectionalMocks, selectedSectionKey]);

  const fullTrend = useMemo(() => {
    return fullMocks
      .slice()
      .reverse()
      .map((mock, index) => ({
        label: `#${index + 1}`,
        score: Number(getScoreBreakdown(mock).scorePercent.toFixed(1)),
        date: mock.date,
        title: mock.title,
      }));
  }, [fullMocks]);

  const dailyRows = useMemo(() => {
    const historyByDate = new Map<string, StudyHistoryPoint>((studyHistory ?? []).map((p) => [p.date, p]));
    const missionsByDate = new Map<string, DailyMission>((dailyMissions ?? []).map((m) => [m.date, m]));
    const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 30;
    return Array.from({ length: days }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (days - 1 - index));
      const dateKey = date.toISOString().split("T")[0];
      const mission = missionsByDate.get(dateKey);
      const history = historyByDate.get(dateKey);
      const minutes = history?.minutes ?? 0;
      let completed = 0;
      let pending = 0;
      let total = 0;
      if (mission) {
        const doneKeys = new Set(mission.doneTasks ?? []);
        Object.entries(mission.tasks ?? {}).forEach(([, raw]) => {
          if (!raw) return;
          raw.split(/;|,/).map((item) => item.trim()).filter(Boolean).forEach((item) => {
            total += 1;
            if (doneKeys.has(`${Object.keys(mission.tasks ?? {}).find(k => (mission.tasks as Record<string, string | undefined> | undefined)?.[k]?.includes(item)) ?? ""}|||${item}`)) completed += 1;
          });
        });
        pending = Math.max(0, total - completed);
      }
      return {
        label: new Date(dateKey).toLocaleDateString("en-IN", { weekday: "short", day: "numeric" }),
        date: dateKey,
        completed,
        pending,
        total,
        hours: Number((minutes / 60).toFixed(1)),
        minutes,
      };
    });
  }, [dailyMissions, studyHistory, timeRange]);

  const subjectRows = useMemo(() => {
    const mission = dailyMissions?.find((m) => m.date === selectedSubjectDate);
    const log = mission?.timeLog as Record<string, number> | undefined;
    return STUDY_SUBJECTS.map((subject) => ({
      subject: subject.label,
      minutes: log?.[subject.timeKey as keyof typeof log] ?? 0,
      hours: Number((((log?.[subject.timeKey as keyof typeof log] ?? 0) / 60).toFixed(1))),
      color: subject.color,
    }));
  }, [dailyMissions, selectedSubjectDate]);

  const weeklyStudyHours = Number(dailyRows.slice(-7).reduce((sum, row) => sum + row.hours, 0).toFixed(1));
  const weeklyTasksCompleted = dailyRows.slice(-7).reduce((sum, row) => sum + row.completed, 0);

  const insights = useMemo(() => {
    const items: { icon: React.ReactNode; text: string; tone: "emerald" | "amber" | "rose" | "blue" }[] = [];
    if (summary.avgAccuracy !== null && summary.avgAccuracy >= 80) {
      items.push({ icon: <TrendingUp className="w-4 h-4" />, text: `Accuracy is strong at ${summary.avgAccuracy}%`, tone: "emerald" });
    } else if (summary.avgAccuracy !== null && summary.avgAccuracy < 60) {
      items.push({ icon: <ArrowDownRight className="w-4 h-4" />, text: `Accuracy dropped to ${summary.avgAccuracy}%. Review mistakes.`, tone: "rose" });
    }
    if (summary.bestScore !== null && summary.avgScore !== null && summary.bestScore - summary.avgScore > 15) {
      items.push({ icon: <Trophy className="w-4 h-4" />, text: `Best score (${summary.bestScore}) is well above average (${summary.avgScore})`, tone: "amber" });
    }
    if (weeklyStudyHours >= 20) {
      items.push({ icon: <Flame className="w-4 h-4" />, text: `Great week! ${weeklyStudyHours}h of focused study`, tone: "emerald" });
    } else if (weeklyStudyHours < 5 && weeklyStudyHours > 0) {
      items.push({ icon: <Zap className="w-4 h-4" />, text: "Study time is low this week. Try to maintain consistency.", tone: "amber" });
    }
    if (summary.sectional > summary.full && summary.sectional > 3) {
      items.push({ icon: <BookOpen className="w-4 h-4" />, text: "More sectionals than full mocks. Consider adding full mocks.", tone: "blue" });
    }
    if (items.length === 0) {
      items.push({ icon: <Activity className="w-4 h-4" />, text: "Keep logging data to see personalized insights.", tone: "blue" });
    }
    return items;
  }, [summary, weeklyStudyHours]);

  function scoreBadge(score: number, total: number) {
    const pct = total > 0 ? (score / total) * 100 : 0;
    if (pct >= 80) return { label: `${Math.round(pct)}%`, cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    if (pct >= 60) return { label: `${Math.round(pct)}%`, cls: "bg-amber-50 text-amber-700 border-amber-200" };
    return { label: `${Math.round(pct)}%`, cls: "bg-red-50 text-red-700 border-red-200" };
  }

  function mockTypeBadge(mockType: string) {
    if (mockType === "full_mock") return "bg-blue-50 text-blue-700 border-blue-200";
    return "bg-purple-50 text-purple-700 border-purple-200";
  }

  function testTypeBadge(testType: string) {
    if (testType === "prelims") return "bg-orange-50 text-orange-700 border-orange-200";
    return "bg-teal-50 text-teal-700 border-teal-200";
  }

  const CustomTooltip = useCallback(({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="rounded-xl border border-border bg-card/95 dark:bg-card/90 px-4 py-3 shadow-lg backdrop-blur">
        <p className="text-[11px] font-semibold text-muted-foreground mb-1.5">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-[12px] text-muted-foreground">{entry.name}:</span>
            <span className="text-[12px] font-bold text-foreground">{typeof entry.value === "number" ? Number(entry.value).toFixed(1) : entry.value}</span>
          </div>
        ))}
      </div>
    );
  }, []);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
<div className="rounded-3xl border border-border/70 bg-gradient-to-br from-primary/10 via-background to-background p-5 sm:p-6 shadow-sm flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Analytics</h1>
            <p className="text-sm text-muted-foreground">Performance insights and progress tracking</p>
          </div>
          <div className="flex items-start gap-3">
            <Tabs value={timeRange} onValueChange={(v) => setTimeRange(v as TimeRange)}>
              <TabsList className="h-9 p-1 bg-muted/60 rounded-lg">
                <TabsTrigger value="7d" className="h-7 px-3 text-xs rounded-md">7D</TabsTrigger>
                <TabsTrigger value="30d" className="h-7 px-3 text-xs rounded-md">30D</TabsTrigger>
                <TabsTrigger value="all" className="h-7 px-3 text-xs rounded-md">All</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

       {/* Insights Carousel */}
{insights.length > 0 && (
           <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
             {insights.slice(0, 4).map((insight, idx) => (
               <div key={idx} className={cn(
                 "flex items-start gap-3 rounded-xl border p-3.5 transition-all duration-200 hover:shadow-sm",
                 insight.tone === "emerald" && "border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/60 dark:bg-emerald-950/20",
                 insight.tone === "amber" && "border-amber-200 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-950/20",
                 insight.tone === "rose" && "border-rose-200 dark:border-rose-800/50 bg-rose-50/60 dark:bg-rose-950/20",
                 insight.tone === "blue" && "border-blue-200 dark:border-blue-800/50 bg-blue-50/60 dark:bg-blue-950/20",
               )}>
                 <div className={cn(
                   "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                   insight.tone === "emerald" && "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400",
                   insight.tone === "amber" && "bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400",
                   insight.tone === "rose" && "bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400",
                   insight.tone === "blue" && "bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400",
                 )}>
                   {insight.icon}
                 </div>
                 <p className="text-[12px] font-medium leading-snug text-foreground/90">{insight.text}</p>
               </div>
             ))}
           </div>
         )}

        {/* Hero Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <StatPill icon={<Target className="w-4 h-4" />} label="Mocks" value={summary.total} tone="blue" />
          <StatPill icon={<TrendingUp className="w-4 h-4" />} label="Avg Score" value={summary.avgScore ?? "—"} sub={summary.avgScore ? `${summary.avgScore}%` : "No data"} tone="violet" />
          <StatPill icon={<CheckCircle2 className="w-4 h-4" />} label="Accuracy" value={summary.avgAccuracy ?? "—"} sub={summary.avgAccuracy ? `${summary.avgAccuracy}%` : "No data"} tone="emerald" />
          <StatPill icon={<XCircle className="w-4 h-4" />} label="Penalty" value={summary.avgPenalty ?? "—"} sub="Avg/mock" tone="rose" />
          <StatPill icon={<Trophy className="w-4 h-4" />} label="Best" value={summary.bestScore ?? "—"} sub={summary.worstScore !== null ? `worst ${summary.worstScore}` : "—"} tone="amber" />
          <StatPill icon={<Clock className="w-4 h-4" />} label="Study" value={`${weeklyStudyHours}h`} sub="Last 7d" tone="slate" />
        </div>

        {/* Charts Section Header */}
        <div>
          <HeroStrip
            icon={<BarChart3 className="w-6 h-6" />}
            title="Performance Trends"
            subtitle="Track your mock scores and sectional progress"
          />
        </div>

        {/* Main Charts Bento */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* Primary Chart */}
          <Card className="xl:col-span-2 border-border/70 shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <CardTitle className="text-base font-semibold tracking-tight">Performance Overview</CardTitle>
                <Tabs value={chartTab} onValueChange={(v) => setChartTab(v as "overview" | "subjects")}>
                  <TabsList className="h-8 p-1 bg-muted/60 rounded-lg">
                    <TabsTrigger value="overview" className="h-7 px-3 text-xs rounded-md">Overview</TabsTrigger>
                    <TabsTrigger value="subjects" className="h-7 px-3 text-xs rounded-md">Sectionals</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </CardHeader>
            <CardContent>
              {chartTab === "overview" && (
                fullTrend.length > 0 ? (
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={fullTrend} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} dy={8} />
                        <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} dx={-8} />
                        <Tooltip content={<CustomTooltip />} />
                        <Area type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={3} fill="url(#scoreGrad)" dot={{ r: 4, fill: "#6366f1", strokeWidth: 2, stroke: "#fff" }} activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }} name="Score %" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyState icon={BarChart3} title="No mock data yet" description="Add mock tests to see score trend" />
                )
              )}

              {chartTab === "subjects" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Select value={selectedSectionKey} onValueChange={(v) => setSelectedSectionKey(v as SectionKey)}>
                      <SelectTrigger className="w-40 h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SECTION_OPTIONS.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Badge variant="secondary" className="text-[10px] font-semibold">{sectionalMocks.filter(m => m.subject === selectedSectionKey).length} attempts</Badge>
                  </div>
                  {selectedSectionTrend.length > 0 ? (
                    <div className="h-[260px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={selectedSectionTrend} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id={`subjGrad-${selectedSectionKey}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={selectedSection.color} stopOpacity={0.25} />
                              <stop offset="95%" stopColor={selectedSection.color} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} dy={8} />
                          <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} dx={-8} />
                          <Tooltip content={<CustomTooltip />} />
                          <Area type="monotone" dataKey="score" stroke={selectedSection.color} strokeWidth={3} fill={`url(#subjGrad-${selectedSectionKey})`} dot={{ r: 4, fill: selectedSection.color, strokeWidth: 2, stroke: "#fff" }} name="Score %" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <EmptyState icon={Target} title="No sectional data" description="Log sectional mocks to track subject-wise progress" />
                  )}
                </div>
              )}

            </CardContent>
          </Card>

          {/* Week Summary Card */}
          <Card className="border-border/70 shadow-sm xl:col-span-1">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Week Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-xl border bg-gradient-to-br from-indigo-50 dark:from-indigo-950/30 via-white dark:via-background to-violet-50 dark:to-violet-950/30 border-blue-200 dark:border-blue-800/50 p-4">
                <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Study Time</p>
                <p className="text-3xl font-bold text-indigo-900 dark:text-indigo-300 mt-1 leading-none tracking-tight">{weeklyStudyHours}<span className="text-sm font-medium text-indigo-600 dark:text-indigo-400 ml-1">hrs</span></p>
                <p className="text-[11px] text-indigo-600/70 dark:text-indigo-400/70 mt-1 font-medium">{dailyRows.filter(r => r.hours > 0).length} active days</p>
              </div>
              <div className="rounded-xl border bg-gradient-to-br from-emerald-50 dark:from-emerald-950/30 via-white dark:via-background to-teal-50 dark:to-teal-950/30 border-emerald-200 dark:border-emerald-800/50 p-4">
                <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Tasks Done</p>
                <p className="text-3xl font-bold text-emerald-900 dark:text-emerald-300 mt-1 leading-none tracking-tight">{weeklyTasksCompleted}<span className="text-sm font-medium text-emerald-600 dark:text-emerald-400 ml-1">tasks</span></p>
                <p className="text-[11px] text-emerald-600/70 dark:text-emerald-400/70 mt-1 font-medium">{dailyRows.reduce((s, r) => s + r.total, 0)} planned</p>
              </div>
              <div className="rounded-xl border bg-gradient-to-br from-amber-50 dark:from-amber-950/30 via-white dark:via-background to-orange-50 dark:to-orange-950/30 border-amber-200 dark:border-amber-800/50 p-4">
                <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Mock Attempts</p>
                <p className="text-3xl font-bold text-amber-900 dark:text-amber-300 mt-1 leading-none tracking-tight">{summary.total}</p>
                <p className="text-[11px] text-amber-600/70 dark:text-amber-400/70 mt-1 font-medium">{summary.full} full · {summary.sectional} sectional</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Study Time Card */}
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold tracking-tight">Study Time</CardTitle>
          </CardHeader>
          <CardContent>
            {dailyRows.length > 0 && dailyRows.some((r) => r.hours > 0) ? (
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyRows} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} dy={8} />
                    <YAxis tickFormatter={(v) => `${v}h`} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} dx={-8} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="hours" fill="#6366f1" radius={[6, 6, 0, 0]} name="Hours" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState icon={Clock} title="No study time logged" description="Start study sessions to see your daily activity" />
            )}
          </CardContent>
        </Card>

        {/* Subject Performance */}
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <CardTitle className="text-base font-semibold tracking-tight">Subject Study Time</CardTitle>
              <Input type="date" value={selectedSubjectDate} onChange={(e) => setSelectedSubjectDate(e.target.value)} className="w-44 h-9 text-xs" />
            </div>
          </CardHeader>
          <CardContent>
            {subjectRows.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {subjectRows.map((row) => {
                  const maxHours = Math.max(...subjectRows.map((r) => r.hours), 0.1);
                  return (
                    <div key={row.subject} className="rounded-xl border border-border/60 bg-card p-4 hover:shadow-sm transition-all duration-200">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: row.color }} />
                          <span className="text-[13px] font-semibold">{row.subject}</span>
                        </div>
                        <Badge variant="outline" className="text-[10px] font-bold">{formatTimeMinutes(row.minutes)}</Badge>
                      </div>
                      <MiniBar value={row.hours} max={maxHours} color={row.color} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState icon={BookOpen} title="No subject time logged" description="Start study sessions to track time per subject" />
            )}
          </CardContent>
        </Card>

        {/* Task Completion Report */}
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <CardTitle className="text-base font-semibold tracking-tight">Task Completion Report</CardTitle>
              <Input type="date" value={selectedTaskDate} onChange={(e) => setSelectedTaskDate(e.target.value)} className="w-44 h-9 text-xs" />
            </div>
          </CardHeader>
          <CardContent>
{(() => {
               const mission = dailyMissions?.find((m) => m.date === selectedTaskDate);
               if (!mission) {
                 return <div className="rounded-lg border bg-muted/20 dark:bg-muted/30 p-6 text-sm text-muted-foreground text-center">No tasks planned for this date</div>;
               }
              const totals = getTaskTotals(mission);
              const rows = getTaskReportRows(mission);
              return (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{totals.completed} of {totals.total} tasks done</p>
                    <Badge variant={totals.completed === totals.total ? "default" : "secondary"} className="text-[11px] font-bold">
                      {totals.total ? Math.round((totals.completed / totals.total) * 100) : 0}%
                    </Badge>
                  </div>
                  <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${totals.total ? (totals.completed / totals.total) * 100 : 0}%` }} />
                  </div>
                  {rows.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {rows.map((row) => (
                        <div key={row.subject} className="rounded-xl border border-border/60 bg-muted/20 p-4">
                          <div className="flex items-center justify-between gap-3 mb-2">
                            <p className="text-sm font-semibold">{row.subject}</p>
                            <Badge variant="outline" className="text-[10px] font-bold">{row.completionPct}%</Badge>
                          </div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden mb-3">
                            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${row.total ? (row.completed / row.total) * 100 : 0}%` }} />
                          </div>
                          <div className="grid grid-cols-4 gap-2 text-center mb-3">
                            <div>
                              <p className="text-[10px] text-muted-foreground font-medium">Done</p>
                              <p className="text-sm font-bold text-emerald-600">{row.completed}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-muted-foreground font-medium">Pending</p>
                              <p className="text-sm font-bold text-amber-600">{row.pending}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-muted-foreground font-medium">Total</p>
                              <p className="text-sm font-bold">{row.total}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-muted-foreground font-medium">Time</p>
                              <p className="text-sm font-bold">{formatTimeMinutes(row.minutes)}</p>
                            </div>
                          </div>
                          {row.completedTasks.length > 0 && (
                            <p className="text-[11px] text-emerald-700/80 font-medium truncate">Done: {row.completedTasks.join(", ")}</p>
                          )}
                          {row.pendingTasks.length > 0 && (
                            <p className="text-[11px] text-amber-700/80 font-medium truncate mt-0.5">Pending: {row.pendingTasks.join(", ")}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg border bg-muted/20 p-4 text-sm text-muted-foreground text-center">No tasks recorded for this date</div>
                  )}
                </div>
              );
            })()}
          </CardContent>
        </Card>

        {/* Weekly Reports */}
        {reports && reports.length > 0 && (
          <Card className="border-border/70 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-semibold tracking-tight">Weekly Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto -mx-2 px-2">
                <div className="flex gap-3 min-w-[600px]">
                  {reports.slice(0, 8).map((report) => (
                    <div key={report.id} className="flex-1 min-w-[150px] rounded-xl border border-border/60 bg-card p-4 hover:shadow-sm transition-all">
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">{report.weekLabel}</p>
                      <p className="text-lg font-bold text-foreground mt-1.5">{report.totalHours ?? 0}<span className="text-[10px] text-muted-foreground ml-1">hrs</span></p>
                      <div className="flex items-center gap-2 mt-2.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-[11px] font-medium">{report.mocksAttempted ?? 0} mocks</span>
                      </div>
                      {report.notes && (
                        <p className="text-[10px] text-muted-foreground mt-2 line-clamp-2">{report.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

      </div>
    </AppLayout>
  );
}