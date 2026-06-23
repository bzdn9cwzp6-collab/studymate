import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  useGetStats, getGetStatsQueryKey,
  useCreateDailyMission, getGetDailyMissionQueryKey,
  useGetDailyMission,
} from "@/api-client";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2, Clock, Flame, ListTodo, Pause, Play,
  RotateCcw, Sparkles, Timer, TrendingUp,
} from "lucide-react";
import { SUBJECTS_CONFIG, SUBJECT_KEY_MAP } from "@/lib/constants";
import { makeTaskKey, getMissionTasks } from "@/lib/task-utils";
import { formatStopwatch } from "@/lib/time-utils";
import { cn } from "@/lib/utils";

type StudyTask = { subject: string; label: string; item: string };
type LoggedEntry = {
  id: string;
  subjectKey: string;
  subjectLabel: string;
  topic: string;
  durationSeconds: number;
};

// Default focus session goal (minutes) used to animate the progress ring.
const FOCUS_GOAL_MINUTES = 25;
const FOCUS_GOAL_SECONDS = FOCUS_GOAL_MINUTES * 60;

export default function Study() {
  const queryClient = useQueryClient();
  const { data: stats } = useGetStats({ query: { queryKey: getGetStatsQueryKey() } });
  const { data: mission } = useGetDailyMission({ query: { queryKey: getGetDailyMissionQueryKey() } });
  const saveMission = useCreateDailyMission();

  const [selectedTaskKey, setSelectedTaskKey] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionStartSecondsRef = useRef(0);

  const todayTasks = useMemo<StudyTask[]>(() => getMissionTasks(mission, true), [mission]);

  const taskSecondsFromLog = useCallback((task: StudyTask) => {
    return mission?.taskTimeLog?.[makeTaskKey(task.subject, task.item)] ?? 0;
  }, [mission?.taskTimeLog]);

  const selectedTask = todayTasks.find((task) => makeTaskKey(task.subject, task.item) === selectedTaskKey) ?? null;
  const selectedSubjectMeta = selectedTask
    ? SUBJECTS_CONFIG.find((s) => s.key === selectedTask.subject || s.label === selectedTask.subject)
    : null;

  const todayLogEntries = useMemo<LoggedEntry[]>(() => {
    if (!mission?.taskTimeLog) return [];
    return Object.entries(mission.taskTimeLog)
      .filter(([, seconds]) => Number(seconds) > 0)
      .map(([taskKey, seconds]) => {
        const [subject, item] = taskKey.split("|||");
        const subjectMeta = SUBJECTS_CONFIG.find((s) => s.key === subject || s.label === subject);
        return {
          id: taskKey,
          subjectKey: subjectMeta?.key ?? subject,
          subjectLabel: subjectMeta?.label ?? subject,
          topic: item,
          durationSeconds: Number(seconds),
        };
      })
      .sort((a, b) => b.durationSeconds - a.durationSeconds);
  }, [mission?.taskTimeLog]);

  const todayLoggedSeconds = todayLogEntries.reduce((sum, entry) => sum + entry.durationSeconds, 0);
  const loggedTaskCount = todayLogEntries.length;
  const pendingTaskCount = todayTasks.length;

  useEffect(() => {
    if (running) return;
    if (todayTasks.length === 0) {
      setSelectedTaskKey("");
      setElapsedSeconds(0);
      return;
    }
    const currentKeyExists = todayTasks.some((task) => makeTaskKey(task.subject, task.item) === selectedTaskKey);
    if (!currentKeyExists) {
      setSelectedTaskKey(makeTaskKey(todayTasks[0].subject, todayTasks[0].item));
      return;
    }
    const nextTask = todayTasks.find((task) => makeTaskKey(task.subject, task.item) === selectedTaskKey);
    const baseSeconds = nextTask ? taskSecondsFromLog(nextTask) : 0;
    setElapsedSeconds(baseSeconds);
    sessionStartSecondsRef.current = baseSeconds;
  }, [todayTasks, selectedTaskKey, taskSecondsFromLog, running]);

  const logSession = useCallback((task: StudyTask, deltaSeconds: number) => {
    if (!mission || deltaSeconds <= 0) return;
    const timeKey = SUBJECT_KEY_MAP[task.subject];
    if (!timeKey) return;
    const taskKey = makeTaskKey(task.subject, task.item);
    const currentTaskSeconds = mission.taskTimeLog?.[taskKey] ?? 0;
    const addedMinutes = Number((deltaSeconds / 60).toFixed(2));
    saveMission.mutate({
      data: {
        goal: mission.goal ?? undefined,
        timeLog: { [timeKey]: (mission.timeLog?.[timeKey as keyof typeof mission.timeLog] ?? 0) + addedMinutes },
        taskTimeLog: { [taskKey]: currentTaskSeconds + deltaSeconds },
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
      }
    });
  }, [mission, saveMission, queryClient]);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running]);

  const handleStart = () => {
    if (!selectedTask) return;
    sessionStartSecondsRef.current = elapsedSeconds;
    setRunning(true);
  };

  const handleStop = () => {
    if (!selectedTask) { setRunning(false); return; }
    setRunning(false);
    const deltaSeconds = Math.max(0, elapsedSeconds - sessionStartSecondsRef.current);
    if (deltaSeconds > 0) logSession(selectedTask, deltaSeconds);
    sessionStartSecondsRef.current = elapsedSeconds;
  };

  const handleReset = () => {
    setRunning(false);
    setElapsedSeconds(selectedTask ? taskSecondsFromLog(selectedTask) : 0);
    sessionStartSecondsRef.current = selectedTask ? taskSecondsFromLog(selectedTask) : 0;
  };

  // Progress for the ring: how far into a 25-min focus block since the
  // current run started. Loops every FOCUS_GOAL_SECONDS so it always animates.
  const sessionDelta = Math.max(0, elapsedSeconds - sessionStartSecondsRef.current);
  const ringProgress = Math.min(1, (sessionDelta % FOCUS_GOAL_SECONDS) / FOCUS_GOAL_SECONDS);

  const timerLabel = formatStopwatch(elapsedSeconds);
  const statusLabel = running
    ? "Focusing"
    : elapsedSeconds === 0
      ? "Ready when you are"
      : "Paused";

  const weeklyHours = stats?.weeklyHours ?? 0;
  const today = new Date();

  return (
    <AppLayout>
      <div className="space-y-6 pb-4">
        {/* ── Hero strip ─────────────────────────────────────────────── */}
        <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-primary/10 via-background to-background p-5 sm:p-6">
          <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {today.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
                </p>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Focus Studio</h1>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <HeroChip icon={<Clock className="w-3.5 h-3.5" />} label="This week" value={`${weeklyHours}h`} />
              <HeroChip icon={<Flame className="w-3.5 h-3.5" />} label="Today" value={formatStopwatch(todayLoggedSeconds)} />
              <HeroChip icon={<ListTodo className="w-3.5 h-3.5" />} label="Pending" value={pendingTaskCount} />
            </div>
          </div>
        </div>

        {/* ── Main grid: Timer + Sidebar ──────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Timer card */}
          <Card className="lg:col-span-7 border-border/60 shadow-sm overflow-hidden">
            <CardContent className="p-6 sm:p-8">
              <div className="flex flex-col items-center gap-8">
                <ProgressRing
                  progress={ringProgress}
                  active={running}
                  accentDot={selectedSubjectMeta?.dot}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-2">
                    {statusLabel}
                  </p>
                  <div className="text-[52px] sm:text-[68px] font-black tabular-nums tracking-tight leading-none">
                    {timerLabel}
                  </div>
                  <p className="text-xs text-muted-foreground mt-3 max-w-[220px] truncate">
                    {selectedTask ? `${selectedTask.label} · ${selectedTask.item}` : "No task selected"}
                  </p>
                </ProgressRing>

                {/* Controls */}
                <div className="flex flex-wrap gap-3 items-center justify-center">
                  <Button
                    size="lg"
                    onClick={running ? handleStop : handleStart}
                    className="px-10 gap-2 rounded-full shadow-md"
                    variant={running ? "destructive" : "default"}
                    disabled={!selectedTask}
                  >
                    {running
                      ? <><Pause className="w-4 h-4" /> Pause & Save</>
                      : <><Play className="w-4 h-4" /> Start Focus</>}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={handleReset}
                    className="gap-2 rounded-full"
                    disabled={running}
                  >
                    <RotateCcw className="w-4 h-4" /> Reset
                  </Button>
                </div>

                {/* Topic */}
                <div className="w-full max-w-md">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Topic note (optional)
                  </label>
                  <Input
                    value={selectedTopic}
                    onChange={(e) => setSelectedTopic(e.target.value)}
                    placeholder="e.g. Syllogism, DI sets, RC passage…"
                    disabled={running}
                    className="rounded-xl mt-1.5"
                  />
                </div>
              </div>

              {/* Task chips */}
              <div className="mt-8 border-t border-border/60 pt-6">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Pick today's task
                  </p>
                  {pendingTaskCount > 0 && (
                    <Badge variant="outline" className="rounded-full text-[10px]">
                      {pendingTaskCount} pending
                    </Badge>
                  )}
                </div>

                {todayTasks.length === 0 ? (
                  <EmptyTasksHint hasMission={!!mission} />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {todayTasks.map((task) => {
                      const key = makeTaskKey(task.subject, task.item);
                      const subjectMeta = SUBJECTS_CONFIG.find((s) => s.key === task.subject || s.label === task.subject);
                      const isSelected = key === selectedTaskKey;
                      const taskSeconds = taskSecondsFromLog(task);
                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={running}
                          onClick={() => setSelectedTaskKey(key)}
                          className={cn(
                            "group relative inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-all",
                            "disabled:opacity-60 disabled:cursor-not-allowed",
                            isSelected
                              ? "border-primary/60 bg-primary/10 text-foreground shadow-sm ring-2 ring-primary/20"
                              : "border-border/60 bg-background hover:border-primary/40 hover:bg-primary/5 text-muted-foreground"
                          )}
                        >
                          <span className={cn("w-2 h-2 rounded-full", subjectMeta?.dot ?? "bg-muted-foreground/50")} />
                          <span className="font-semibold text-foreground/90">{task.label}</span>
                          <span className="opacity-70 max-w-[160px] truncate">{task.item}</span>
                          {taskSeconds > 0 && (
                            <span className="ml-1 rounded-full bg-foreground/5 px-1.5 py-0.5 text-[10px] tabular-nums">
                              {formatStopwatch(taskSeconds)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Sidebar */}
          <div className="lg:col-span-5 space-y-5">
            {/* Quick stats */}
            <div className="grid grid-cols-2 gap-3">
              <MiniMetric
                icon={<TrendingUp className="w-4 h-4" />}
                label="Weekly"
                value={`${weeklyHours}h`}
                hint={weeklyHours >= 60 ? "Strong pace" : "Aim 60h+"}
              />
              <MiniMetric
                icon={<CheckCircle2 className="w-4 h-4" />}
                label="Logged today"
                value={`${loggedTaskCount}`}
                hint={loggedTaskCount > 0 ? "Keep going" : "Start first session"}
              />
            </div>

            {/* Session log */}
            <Card className="border-border/60 shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <Timer className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground leading-tight">Today's log</p>
                      <p className="text-[11px] text-muted-foreground">Auto-saved per task</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="rounded-full text-[10px] tabular-nums">
                    {formatStopwatch(todayLoggedSeconds)}
                  </Badge>
                </div>

                {todayLogEntries.length === 0 ? (
                  <div className="text-center py-10 border border-dashed border-border/60 rounded-2xl bg-muted/10">
                    <Timer className="w-8 h-8 text-muted-foreground/60 mx-auto mb-2" />
                    <p className="text-sm font-medium text-muted-foreground">No sessions yet today</p>
                    <p className="text-[11px] text-muted-foreground/70 mt-1">Hit Start to log your first block.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {todayLogEntries.map((entry) => {
                      const subjectMeta = SUBJECTS_CONFIG.find((s) => s.key === entry.subjectKey);
                      const pct = todayLoggedSeconds > 0
                        ? Math.round((entry.durationSeconds / todayLoggedSeconds) * 100)
                        : 0;
                      return (
                        <div
                          key={entry.id}
                          className="group relative overflow-hidden rounded-xl border border-border/50 bg-background hover:border-primary/30 transition-colors p-3"
                        >
                          <div
                            className={cn("absolute inset-y-0 left-0 w-1", subjectMeta?.dot ?? "bg-muted-foreground/40")}
                          />
                          <div className="flex items-start justify-between gap-3 pl-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                  {entry.subjectLabel}
                                </span>
                                <span className="text-[10px] text-muted-foreground/60">· {pct}%</span>
                              </div>
                              <p className="text-[13px] font-semibold text-foreground truncate">{entry.topic}</p>
                            </div>
                            <p className="text-sm font-bold text-primary tabular-nums shrink-0">
                              {formatStopwatch(entry.durationSeconds)}
                            </p>
                          </div>
                          <div className="mt-2 ml-2 h-1 rounded-full bg-muted/60 overflow-hidden">
                            <div
                              className={cn("h-full rounded-full", subjectMeta?.dot ?? "bg-primary")}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────

function HeroChip({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/70 backdrop-blur px-3 py-1.5 text-xs">
      <span className="text-primary">{icon}</span>
      <span className="text-muted-foreground">{label}</span>
      <span className="font-bold text-foreground tabular-nums">{value}</span>
    </div>
  );
}

function MiniMetric({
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

function EmptyTasksHint({ hasMission }: { hasMission: boolean }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/60 bg-muted/10 px-4 py-5 text-center">
      <ListTodo className="w-7 h-7 text-muted-foreground/60 mx-auto mb-2" />
      <p className="text-sm font-medium text-foreground">
        {hasMission ? "All planned tasks complete" : "No tasks for today"}
      </p>
      <p className="text-[11px] text-muted-foreground mt-1">
        Head to <span className="font-semibold text-foreground">Planner</span> to add today's work.
      </p>
    </div>
  );
}

/**
 * Circular progress ring that wraps the timer display.
 * Uses an inline SVG so it stays in sync with theme colors via currentColor.
 */
function ProgressRing({
  progress, active, accentDot, children,
}: {
  progress: number;
  active: boolean;
  accentDot?: string;
  children: React.ReactNode;
}) {
  const size = 260;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(1, Math.max(0, progress)));

  return (
    <div className="relative" style={{ width: size, height: size }}>
      {/* Soft glow */}
      <div
        className={cn(
          "absolute inset-2 rounded-full blur-2xl transition-opacity duration-500",
          active ? "bg-primary/25 opacity-100" : "bg-primary/10 opacity-70"
        )}
      />
      <svg width={size} height={size} className="relative -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={stroke}
          fill="none"
          className="text-muted/40"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={cn(
            "text-primary transition-[stroke-dashoffset] duration-700 ease-out",
            active && "drop-shadow-[0_0_8px_rgba(0,0,0,0.15)]"
          )}
        />
      </svg>

      {/* Accent dot marking current subject */}
      {accentDot && (
        <span
          className={cn(
            "absolute top-3 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full ring-4 ring-background",
            accentDot,
            active && "animate-pulse"
          )}
        />
      )}

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
        {children}
      </div>
    </div>
  );
}
