import { useMemo, useState, useCallback, useEffect } from "react";
import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  useGetStats, getGetStatsQueryKey,
  useGetDailyMission, getGetDailyMissionQueryKey,
  useGetStrengthMap, getGetStrengthMapQueryKey,
  useCreateDailyMission,
  useGetBacklogs, getGetBacklogsQueryKey,
  useCreateBacklog,
  useGetMocks, getGetMocksQueryKey,
  type DailyMission,
} from "@/api-client";
import { useToast } from "@/hooks/use-toast";
import { formatStopwatch } from "@/lib/time-utils";
import { useQueryClient } from "@tanstack/react-query";
import {
  Clock, Zap, Calendar, Trophy, Target, ArrowRight, AlertCircle,
  TrendingUp, BookOpen, CheckCircle2, Circle, Flame, Sparkles, Lightbulb,
} from "lucide-react";
import { greetingFor, SUBJECT_COLORS } from "@/lib/utils";
import { SUBJECTS_CONFIG, MOTIVATIONAL_QUOTES, SUBJECT_TO_BACKLOG_MAP, type SubjectKey } from "@/lib/constants";
import { makeTaskKey, getMissionTasks, getTaskStats } from "@/lib/task-utils";
import { HeroStrip, ModernStatCard } from "@/components/ui/premium-components";
import { EmptyState } from "@/components/ui/empty-state-new";
import { GoalWidgets } from "@/components/dashboard/GoalWidgets";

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

function TodayMocks() {
  const { data: mocks } = useGetMocks({ query: { queryKey: getGetMocksQueryKey() } });
  const today = new Date().toISOString().split("T")[0];
  const todays = (mocks ?? []).filter((m) => m.date === today);
  const fullCount = todays.filter((m) => m.mockType === "full_mock").length;
  const sectionalCount = todays.filter((m) => m.mockType === "sectional").length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-muted/30 rounded-2xl p-4 text-center">
          <p className="text-xl font-black">{fullCount}</p>
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wide">Full Mocks</p>
        </div>
        <div className="bg-muted/30 rounded-2xl p-4 text-center">
          <p className="text-xl font-black">{sectionalCount}</p>
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wide">Sectionals</p>
        </div>
      </div>

      {todays.length === 0 ? (
        <p className="text-sm text-muted-foreground">No mocks recorded for today.</p>
      ) : (
        <div className="space-y-2">
          {todays.map((m) => (
            <div key={m.id} className="flex items-center justify-between p-3 rounded-xl border border-border/50 bg-background">
              <div>
                <p className="font-semibold">{m.title || (m.mockType === "full_mock" ? "Full Mock" : "Sectional")}</p>
                <p className="text-[11px] text-muted-foreground">{m.mockType === "sectional" ? (m.subject ?? "") : "Full mock"}</p>
              </div>
              <div className="text-right">
                <p className="font-black">{m.score ?? "—"}</p>
                <p className="text-xs text-muted-foreground">{m.totalMarks ?? "—"} pts</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: stats } = useGetStats({ query: { queryKey: getGetStatsQueryKey() } });
  const { data: mission } = useGetDailyMission({ query: { queryKey: getGetDailyMissionQueryKey() } });
  const { data: strengthMap } = useGetStrengthMap(undefined, { query: { queryKey: getGetStrengthMapQueryKey() } });

  const saveMission = useCreateDailyMission();
  const createBacklog = useCreateBacklog();
  const { data: backlogs } = useGetBacklogs({ query: { queryKey: getGetBacklogsQueryKey() } });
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
      let pendingTasks = 0;
      SUBJECTS_CONFIG.forEach((s) => {
        const taskText = mission.tasks?.[s.key as keyof typeof mission.tasks];
        if (!taskText) return;
        taskText.split(/;|,/).map((item) => item.trim()).filter(Boolean).forEach((item) => {
          const taskKey = makeTaskKey(s.key, item);
          if (!doneKeys.has(taskKey)) {
            pendingTasks++;
            createBacklog.mutate(
              { data: { missedTask: item, subject: SUBJECT_TO_BACKLOG_MAP[s.key], priority: "high", date: new Date().toISOString().split("T")[0] } },
              {
                onSuccess: () => {
                  queryClient.invalidateQueries({ queryKey: getGetBacklogsQueryKey() });
                  queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
                  toast({
                    title: "⚠ Task Moved to Backlog",
                    description: `"${item}" has been added to your backlog.`,
                    variant: "destructive",
                  });
                },
              }
            );
          }
        });
      });
    }, timeUntilEnd > 0 ? timeUntilEnd : 0);

    return () => clearTimeout(timeout);
  }, [mission, createBacklog, queryClient, toast]);

  const handleCheck = useCallback((key: string, checked: boolean) => {
    setCheckedTasks((prev) => {
      const next = { ...prev, [key]: checked };
      const doneKeys = Object.entries(next).filter(([, v]) => v).map(([k]) => k);
      saveMission.mutate({ data: { doneTasks: doneKeys } }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
          if (checked) {
            toast({
              title: "✓ Task Complete",
              description: "Great job! Task marked as done.",
            });
          }
        },
        onError: () => {
          toast({
            title: "✗ Error",
            description: "Failed to update task. Please try again.",
            variant: "destructive",
          });
        },
      });
      return next;
    });
  }, [saveMission, queryClient, toast]);

  const taskStats = useMemo(() => getTaskStats(mission), [mission?.tasks, mission?.doneTasks]);
  const taskItems = useMemo(() => getMissionTasks(mission, false), [mission?.tasks]);
  const avgAccuracy = stats?.avgAccuracy ?? stats?.accuracy ?? 0;
  const predictedScore = stats?.predictedScore ?? "—";
  // derive today's logged seconds from per-task time log (taskTimeLog stores seconds)
  const todayLoggedSeconds = useMemo(() => {
    if (!mission?.taskTimeLog) return 0;
    return Object.values(mission.taskTimeLog).reduce((sum, v) => sum + (v ?? 0), 0);
  }, [mission?.taskTimeLog]);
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
      <div className="space-y-8 pb-10">
        {/* Header/Hero Section */}
        <div className="relative overflow-hidden rounded-3xl border border-primary/10 bg-gradient-to-br from-primary/5 via-background to-background p-6 sm:p-8 shadow-sm">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
          
          <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                <Calendar className="w-3.5 h-3.5" />
                {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
              </div>
              
              <div className="space-y-2">
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-foreground">
                  {greetingFor("Student")}<span className="text-primary">.</span>
                </h1>
                <p className="text-base sm:text-lg text-muted-foreground font-medium max-w-2xl">
                  {todayQuote}
                </p>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3">
              <Link href="/study">
                <Button size="lg" className="rounded-2xl shadow-lg shadow-primary/20 hover:shadow-xl hover:translate-y-[-2px] transition-all px-8 h-14">
                  Start Study Session <Sparkles className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Core Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <ModernStatCard
            icon={Target}
            label="Accuracy"
            value={Math.round(avgAccuracy)}
            unit="%"
            trend={avgAccuracyTrend ? { value: avgAccuracy >= 75 ? 12 : 5, isPositive: true, label: avgAccuracyTrend } : undefined}
            className="border-none shadow-md bg-white dark:bg-card"
          />
          <ModernStatCard
            icon={Trophy}
            label="Readiness"
            value={readiness}
            unit="%"
            trend={readinessTrend ? { value: readiness >= 70 ? 8 : 3, isPositive: true, label: readinessTrend } : undefined}
            className="border-none shadow-md bg-white dark:bg-card"
          />
          <ModernStatCard
            icon={TrendingUp}
            label="Predicted"
            value={typeof predictedScore === "number" ? predictedScore : 0}
            unit={typeof predictedScore === "number" ? "marks" : undefined}
            className="border-none shadow-md bg-white dark:bg-card"
          />
          <ModernStatCard
            icon={Clock}
            label="Today's Time"
            value={typeof todayLoggedSeconds === "number" ? formatStopwatch(todayLoggedSeconds) : "00:00:00"}
            unit={undefined}
            trend={todayLoggedSeconds >= 120 * 60 ? { value: 15, isPositive: true, label: "Focused" } : undefined}
            className="border-none shadow-md bg-white dark:bg-card"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          {/* Main Column */}
          <div className="xl:col-span-8 space-y-8">
            <section>
              <HeroStrip
                icon={<Zap className="w-6 h-6" />}
                title="Daily Mission"
                subtitle="Your personalized study tasks for today"
              />
              <Card className="border-none shadow-xl bg-white dark:bg-card/50 backdrop-blur-sm overflow-hidden rounded-[2rem] mt-6">
                <CardHeader className="bg-muted/30 p-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-xl font-bold">Progress Tracking</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">Consistency is the key to success.</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-foreground">
                          {taskStats.done}/{taskStats.total || SUBJECTS_CONFIG.length} Completed
                        </span>
                        <div className="w-32 bg-muted rounded-full h-3 overflow-hidden">
                          <div 
                            className="bg-primary h-full transition-all duration-500" 
                            style={{ width: `${taskStats.percentage}%` }}
                          />
                        </div>
                      </div>
                      <Badge variant="secondary" className="rounded-full bg-primary/10 text-primary border-none text-[10px] uppercase tracking-widest font-black">
                        {taskStats.percentage}% Done
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <TaskList tasks={taskItems} checkedTasks={checkedTasks} onCheck={handleCheck} />
                </CardContent>
              </Card>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-none shadow-lg bg-indigo-50/50 dark:bg-indigo-950/10 rounded-[1.5rem]">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20">
                      <Clock className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Weekly Study</p>
                      <p className="text-3xl font-black">{weeklyHours}<span className="text-sm font-medium ml-1">hours</span></p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Progress value={Math.min((weeklyHours / 60) * 100, 100)} className="h-2.5 bg-indigo-200 dark:bg-indigo-900/40" />
                    <p className="text-sm text-indigo-900/60 dark:text-indigo-300/60 font-medium">
                      {weeklyHours >= 60
                        ? "🎉 Amazing! You've hit your weekly target."
                        : `Keep going! ${Math.max(0, 60 - weeklyHours).toFixed(1)}h more to reach target.`}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-lg bg-emerald-50/50 dark:bg-emerald-950/10 rounded-[1.5rem]">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
                      <Flame className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Consistency</p>
                      <p className="text-3xl font-black">{stats?.consistency ?? 0}<span className="text-sm font-medium ml-1">%</span></p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                      <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= ((stats?.consistency ?? 0) / 100) * 7 ? "bg-emerald-500" : "bg-emerald-200 dark:bg-emerald-900/40"}`} />
                    ))}
                  </div>
                  <p className="text-sm text-emerald-900/60 dark:text-emerald-300/60 font-medium mt-3">
                    Your focus is currently <span className="text-emerald-600 dark:text-emerald-400 font-bold">Excellent</span>.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Sidebar Column */}
          <div className="xl:col-span-4 space-y-8">
                {(backlogs?.length ?? 0) > 0 && (
                  <Card className="border-none shadow-lg bg-red-50 dark:bg-red-950/20 rounded-3xl">
                    <CardContent className="p-5">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-red-500 text-white flex items-center justify-center shadow-lg shadow-red-500/20">
                          <AlertCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-red-600 dark:text-red-400 uppercase tracking-widest">Backlogs</p>
                          <p className="text-2xl font-black">{backlogs?.length ?? 0} Pending</p>
                        </div>
                      </div>
                      <div className="mt-5 space-y-3">
                        {backlogs?.slice(0, 3).map((bl) => (
                          <div key={bl.id} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/80 dark:bg-card/80 border border-border/60">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground truncate">{bl.missedTask}</p>
                              <p className="text-[11px] text-muted-foreground mt-1 capitalize">
                                {bl.subject.replace("_", " ")} · {new Date(bl.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                              </p>
                            </div>
                            <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-full ${bl.priority === "high" ? "bg-red-500/10 text-red-700" : bl.priority === "medium" ? "bg-amber-500/10 text-amber-700" : "bg-green-500/10 text-green-700"}`}>
                              {bl.priority}
                            </span>
                          </div>
                        ))}
                      </div>
                      <Link href="/planner">
                        <Button variant="ghost" className="w-full mt-4 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 text-xs font-bold uppercase tracking-widest">
                          View All Backlogs <ArrowRight className="ml-2 w-4 h-4" />
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                )}
            <GoalWidgets />

            <section>
          
              <div className="space-y-4">
                <Card className="border-none shadow-lg bg-white dark:bg-card/50 rounded-3xl overflow-hidden">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Today's Mocks</p>
                      <Badge variant="outline" className="rounded-full px-3 text-[10px]">Today</Badge>
                    </div>
                    <TodayMocks />
                  </CardContent>
                </Card>

                <Card className="border-none shadow-lg bg-white dark:bg-card/50 rounded-3xl">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-5">
                      <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Strength Map</p>
                      <div className="p-2 rounded-xl bg-primary/10 text-primary">
                        <Target className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      {strengthSummary.slice(0, 4).map((item) => (
                        <div key={item.key} className="flex items-center justify-between p-3 rounded-2xl bg-muted/20 border border-border/40">
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-2 rounded-full ${item.score >= 75 ? "bg-emerald-500" : item.score >= 50 ? "bg-amber-500" : "bg-red-500"}`} />
                            <span className="text-sm font-bold">{item.label}</span>
                          </div>
                          <span className="text-sm font-black">{item.score > 0 ? `${item.score}%` : "—"}</span>
                        </div>
                      ))}
                    </div>
                    {focusText && (
                      <div className="mt-5 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30">
                        <div className="flex items-center gap-2 mb-2 text-amber-700 dark:text-amber-400">
                          <Lightbulb className="w-4 h-4" />
                          <span className="text-xs font-black uppercase tracking-widest">Today's Focus</span>
                        </div>
                        <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                          {focusText}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </section>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}