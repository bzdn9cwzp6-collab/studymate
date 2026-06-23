import { useMemo, useState, useCallback, useEffect } from "react";
import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetStats, getGetStatsQueryKey,
  useGetDailyMission, getGetDailyMissionQueryKey,
  useGetStrengthMap, getGetStrengthMapQueryKey,
  useCreateDailyMission,
  useGetBacklogs, getGetBacklogsQueryKey,
  useCreateBacklog,
  type DailyMission,
} from "@/api-client";
import { useQueryClient } from "@tanstack/react-query";
import {
  Clock, Zap, Calendar, Trophy, Target, ArrowRight, AlertCircle,
  FileText, TrendingUp, BookOpen, CheckCircle2, Circle, Flame, Sparkles, Lightbulb,
} from "lucide-react";
import { greetingFor, SUBJECT_COLORS } from "@/lib/utils";
import { SUBJECTS_CONFIG, MOTIVATIONAL_QUOTES, SUBJECT_TO_BACKLOG_MAP, type SubjectKey } from "@/lib/constants";
import { makeTaskKey, sumTimeLog, getMissionTasks, getTaskStats } from "@/lib/task-utils";
import { 
  SectionHeader, 
  ModernStatCard, 
  InfoCard 
} from "@/components/ui/premium-components";
import { EmptyState } from "@/components/ui/empty-state-new";

// Old StatCard can be deprecated in favor of ModernStatCard
// Keeping a simple wrapper for compatibility during transition

function TaskList({
  tasks,
  checkedTasks,
  onCheck,
}: {
  tasks: { subject: SubjectKey; label: string; item: string }[];
  checkedTasks: Record<string, boolean>;
  onCheck: (key: string, checked: boolean) => void;
}) {
  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No tasks planned for today"
        description="Open Planner and assign work for today to get started."
        action={{
          label: "Open Planner",
          onClick: () => {},
          href: "/planner",
        }}
      />
    );
  }

  return (
    <div className="space-y-3">
      {tasks.map((task) => {
        const taskKey = makeTaskKey(task.subject, task.item);
        const checked = !!checkedTasks[taskKey];
        const colors = SUBJECT_COLORS[task.subject];
        return (
          <label
            key={taskKey}
            htmlFor={taskKey}
            className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all duration-200 cursor-pointer group
              ${checked
                ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/50"
                : "bg-card border-border/70 hover:border-primary/40 hover:shadow-sm"
              }`}
          >
            <Checkbox
              id={taskKey}
              checked={checked}
              onCheckedChange={(v) => onCheck(taskKey, !!v)}
              className="mt-0.5 rounded-full"
              aria-label={`Mark ${task.label}: ${task.item} as ${checked ? 'incomplete' : 'complete'}`}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[10px] font-black uppercase tracking-wider ${colors.text}`}>
                  {task.label}
                </span>
              <Badge 
                variant={checked ? "secondary" : "outline"} 
                className={`h-5 rounded-full text-[10px] ${checked ? "bg-emerald-100 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50" : ""}`}
                role="img"
                aria-label={`Task status: ${checked ? 'completed' : 'pending'}`}
              >
                {checked ? "✓ Done" : "○ Pending"}
                </Badge>
              </div>
              <p className={`text-sm mt-1.5 leading-snug break-words ${checked ? "line-through text-muted-foreground" : "text-foreground font-medium"}`}>
                {task.item}
              </p>
            </div>
            {checked ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Circle className="w-4 h-4 text-muted-foreground/30 shrink-0 mt-1" />
            )}
          </label>
        );
      })}
    </div>
  );
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: stats } = useGetStats({ query: { queryKey: getGetStatsQueryKey() } });
  const { data: mission } = useGetDailyMission({ query: { queryKey: getGetDailyMissionQueryKey() } });
  const { data: strengthMap } = useGetStrengthMap(undefined, { query: { queryKey: getGetStrengthMapQueryKey() } });

  const saveMission = useCreateDailyMission();
  const createBacklog = useCreateBacklog();
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});
  const todayQuote = MOTIVATIONAL_QUOTES[new Date().getDate() % MOTIVATIONAL_QUOTES.length];

  useEffect(() => {
    const doneKeys = mission?.doneTasks ?? [];
    setCheckedTasks(doneKeys.reduce((acc, key) => ({ ...acc, [key]: true }), {} as Record<string, boolean>));
  }, [mission?.doneTasks]);

  useEffect(() => {
    if (!mission || !mission.tasks) return;
    const now = new Date();
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);
    const timeUntilEnd = endOfDay.getTime() - now.getTime();

    const timeout = setTimeout(() => {
      const doneKeys = new Set(mission.doneTasks ?? []);
      SUBJECTS_CONFIG.forEach((s) => {
        const taskText = mission.tasks?.[s.key as keyof typeof mission.tasks];
        if (!taskText) return;
        taskText.split(/;|,/).map((item) => item.trim()).filter(Boolean).forEach((item) => {
          const taskKey = makeTaskKey(s.key, item);
          if (!doneKeys.has(taskKey)) {
            createBacklog.mutate(
              { data: { missedTask: item, subject: SUBJECT_TO_BACKLOG_MAP[s.key], priority: "medium", date: new Date().toISOString().split("T")[0] } },
              { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetBacklogsQueryKey() }) }
            );
          }
        });
      });
    }, timeUntilEnd > 0 ? timeUntilEnd : 0);

    return () => clearTimeout(timeout);
  }, [mission, createBacklog, queryClient]);

  const handleCheck = useCallback((key: string, checked: boolean) => {
    setCheckedTasks((prev) => {
      const next = { ...prev, [key]: checked };
      const doneKeys = Object.entries(next).filter(([, v]) => v).map(([k]) => k);
      saveMission.mutate({ data: { doneTasks: doneKeys } }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        },
      });
      return next;
    });
  }, [saveMission, queryClient]);

  const taskStats = useMemo(() => getTaskStats(mission), [mission?.tasks, mission?.doneTasks]);
  const taskItems = useMemo(() => getMissionTasks(mission, false), [mission?.tasks]);
  const avgAccuracy = stats?.avgAccuracy ?? stats?.accuracy ?? 0;
  const predictedScore = stats?.predictedScore ?? "—";
  const todayLoggedMinutes = sumTimeLog(mission?.timeLog);
  const weeklyHours = stats?.weeklyHours ?? 0;
  const avgAccuracyTrend = avgAccuracy >= 75 ? "Strong" : avgAccuracy >= 60 ? "Steady" : undefined;
  const readiness = stats?.examReadiness ?? 0;
  const readinessTrend = readiness >= 70 ? "Great" : readiness >= 45 ? "Building" : undefined;

  const strengthSummary = useMemo(() => {
    const entries = strengthMap ?? [];
    return SUBJECTS_CONFIG
      .filter((s) => s.key !== "mockTest" && s.key !== "revision")
      .map((s) => {
        const subjectKey = s.key === "quantAptitude" ? "quant" : s.key === "generalAwareness" ? "general_awareness" : s.key;
        const subjectEntries = entries.filter((e) => e.subject === subjectKey);
        if (!subjectEntries.length) return { ...s, score: 0, weak: 0 };
        const score = Math.round((subjectEntries.reduce((sum, e) => sum + (e.level === "strong" ? 4 : e.level === "average" ? 3 : e.level === "needs_revision" ? 2 : 1), 0) / (subjectEntries.length * 4)) * 100);
        const weak = subjectEntries.filter((e) => e.level === "weak" || e.level === "needs_revision").length;
        return { ...s, score, weak };
      });
  }, [strengthMap]);

  const focusText = useMemo(() => {
    if (!strengthMap?.length) return null;
    const weak = strengthMap.filter((e) => e.level === "weak").slice(0, 3).map((e) => e.topic);
    if (weak.length) return weak.join(", ");
    const revision = strengthMap.filter((e) => e.level === "needs_revision").slice(0, 3).map((e) => e.topic);
    return revision.length ? revision.join(", ") : "Keep strong topics warm with light practice";
  }, [strengthMap]);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="rounded-3xl border border-border/70 bg-gradient-to-br from-primary/10 via-background to-background p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                <Calendar className="w-4 h-4" />
                {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                {greetingFor("Student")}
              </h1>
              <p className="text-sm text-muted-foreground italic max-w-2xl">"{todayQuote}"</p>
            </div>
            <Link href="/study">
              <Button size="default" className="gap-2 rounded-xl shadow-sm hover:shadow-md transition-all">
                Start Studying <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <ModernStatCard
            icon={Target}
            label="Accuracy"
            value={Math.round(avgAccuracy)}
            unit="%"
            trend={avgAccuracyTrend ? { value: avgAccuracy >= 75 ? 12 : 5, isPositive: true, label: avgAccuracyTrend } : undefined}
          />
          <ModernStatCard
            icon={Trophy}
            label="Readiness"
            value={readiness}
            unit="%"
            trend={readinessTrend ? { value: readiness >= 70 ? 8 : 3, isPositive: true, label: readinessTrend } : undefined}
          />
          <ModernStatCard
            icon={TrendingUp}
            label="Predicted"
            value={typeof predictedScore === "number" ? predictedScore : 0}
            unit={typeof predictedScore === "number" ? "marks" : undefined}
          />
          <ModernStatCard
            icon={Clock}
            label="Today Logged"
            value={todayLoggedMinutes}
            unit="min"
            trend={todayLoggedMinutes >= 120 ? { value: 15, isPositive: true, label: "Focused" } : undefined}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <SectionHeader 
                icon={Zap}
                title="Today's Tasks"
                description="Complete your planned work to build momentum"
              />
            </div>
            <Card className="shadow-sm overflow-hidden">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-bold">Progress</CardTitle>
                    <p className="text-[11px] text-muted-foreground mt-1">Check off tasks as you complete them, or uncheck to move them back.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      {taskStats.done}/{taskStats.total || SUBJECTS_CONFIG.length} done
                    </span>
                    <div className="w-24">
                      <Progress value={taskStats.percentage} className="h-2" />
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <TaskList tasks={taskItems} checkedTasks={checkedTasks} onCheck={handleCheck} />
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">This week</p>
                      <p className="text-2xl font-black leading-none">{weeklyHours}<span className="text-sm font-semibold text-muted-foreground ml-1">hours</span></p>
                    </div>
                  </div>
                  <p className="text-[12px] text-muted-foreground">
                    {weeklyHours >= 20 ? "You are above the weekly target." : "Target 20+ hours before the week closes."}
                  </p>
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                      <Zap className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Consistency</p>
                      <p className="text-2xl font-black leading-none">{stats?.consistency ?? 0}<span className="text-sm font-semibold text-muted-foreground ml-1">%</span></p>
                    </div>
                  </div>
                  <p className="text-[12px] text-muted-foreground">Open-ended progress across your active study days.</p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div>
              <SectionHeader 
                icon={Target}
                title="Overview"
                description="Your daily progress snapshot"
              />
            </div>
            <Card className="shadow-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-5">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Today's Progress</p>
                  <Badge variant="secondary" className="text-[10px] rounded-full">{taskStats.percentage}%</Badge>
                </div>
                <div className="relative inline-flex items-center justify-center w-full">
                  <svg className="w-36 h-36 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" fill="none" strokeWidth="7" className="stroke-muted" />
                    <circle
                      cx="50" cy="50" r="42" fill="none" strokeWidth="7"
                      className="stroke-primary transition-all duration-700 ease-out"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      strokeDashoffset={`${2 * Math.PI * 42 * (1 - taskStats.percentage / 100)}`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute text-center">
                    <p className="text-3xl font-black text-foreground tracking-tight">{taskStats.percentage}%</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 font-semibold uppercase tracking-wide">complete</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-6 pt-5 border-t border-border/50">
                  <div className="rounded-2xl bg-muted/40 p-3 text-center">
                    <p className="text-lg font-black">{stats?.fullMocks ?? 0}</p>
                    <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide">Full Mocks</p>
                  </div>
                  <div className="rounded-2xl bg-muted/40 p-3 text-center">
                    <p className="text-lg font-black">{stats?.sectionals ?? 0}</p>
                    <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide">Sectionals</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Strength Map</p>
                  <Target className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {strengthSummary.map((item) => (
                    <div key={item.key} className="rounded-2xl border border-border/60 bg-muted/20 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[12px] font-semibold text-foreground truncate">{item.label}</p>
                        <span className={`w-2 h-2 rounded-full ${item.score >= 75 ? "bg-emerald-500" : item.score >= 50 ? "bg-amber-500" : "bg-red-500"}`} />
                      </div>
                      <p className="text-2xl font-black mt-2">{item.score > 0 ? `${item.score}%` : "—"}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{item.weak} needs attention</p>
                    </div>
                  ))}
                </div>
                {focusText && (
                  <p className="rounded-2xl bg-primary/5 dark:bg-primary/10 border border-primary/10 p-3 text-[12px] text-muted-foreground leading-relaxed">
                    <span className="font-semibold text-foreground">Focus:</span> {focusText}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Performance</p>
                  <FileText className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1">Total Mocks</p>
                    <p className="text-2xl font-black text-foreground leading-none">
                      {(stats?.fullMocks ?? 0) + (stats?.sectionals ?? 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide mb-1">Best Score</p>
                    <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 leading-none">
                      {stats?.bestScore ?? "—"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {(mission?.backlogs ?? 0) > 0 && (
              <Card className="border-destructive/20 bg-destructive/[0.03] dark:bg-destructive/10 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-2xl bg-destructive/10 flex items-center justify-center shrink-0">
                      <AlertCircle className="w-4 h-4 text-destructive" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-foreground">
                        {mission!.backlogs} pending backlog{mission!.backlogs! > 1 ? "s" : ""}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Recover these before they pile up.</p>
                      <Link href="/planner">
                        <button className="text-[11px] text-primary font-bold mt-2 hover:underline">
                          Recover now →
                        </button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}