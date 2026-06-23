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
import { Clock, Pause, Play, RotateCcw, Timer, Zap } from "lucide-react";
import { SectionHeader, MetricRow } from "@/components/ui/premium-components";
import { SUBJECTS_CONFIG, SUBJECT_KEY_MAP } from "@/lib/constants";
import { makeTaskKey, getMissionTasks } from "@/lib/task-utils";
import { formatSeconds, formatStopwatch } from "@/lib/time-utils";

type StudyTask = { subject: string; label: string; item: string };
type LoggedEntry = {
  id: string;
  subject: string;
  topic: string;
  minutes: number;
  time: string;
  durationLabel: string;
  durationSeconds: number;
};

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

  const doneKeys = useMemo(() => new Set(mission?.doneTasks ?? []), [mission?.doneTasks]);

  const todayTasks = useMemo<StudyTask[]>(() => {
    return getMissionTasks(mission, true);
  }, [mission]);

  const taskSecondsFromLog = useCallback((task: StudyTask) => {
    return mission?.taskTimeLog?.[makeTaskKey(task.subject, task.item)] ?? 0;
  }, [mission?.taskTimeLog]);

  const selectedTask = todayTasks.find((task) => makeTaskKey(task.subject, task.item) === selectedTaskKey) ?? null;

  const todayLogEntries = useMemo<LoggedEntry[]>(() => {
    if (!mission?.taskTimeLog || !mission?.tasks) return [];
    return Object.entries(mission.taskTimeLog)
      .filter(([, seconds]) => Number(seconds) > 0)
      .map(([taskKey, seconds]) => {
        const [subject, item] = taskKey.split("|||");
        const subjectMeta = SUBJECTS_CONFIG.find((s) => s.key === subject);
        return {
          id: taskKey,
          subject: subjectMeta?.label ?? subject,
          topic: item,
          minutes: Math.round(Number(seconds) / 60),
          time: new Date().toISOString().split("T")[0],
          durationLabel: formatSeconds(Number(seconds)),
          durationSeconds: Number(seconds),
        };
      })
      .sort((a, b) => b.durationSeconds - a.durationSeconds);
  }, [mission?.taskTimeLog, mission?.tasks]);

  const todayLogGroups = useMemo(() => {
    const groups = new Map<string, { label: string; entries: LoggedEntry[]; totalSeconds: number }>();
    todayLogEntries.forEach((entry) => {
      const group = groups.get(entry.subject) ?? { label: entry.subject, entries: [], totalSeconds: 0 };
      group.entries.push(entry);
      group.totalSeconds += entry.durationSeconds;
      groups.set(entry.subject, group);
    });
    return Array.from(groups.values()).sort((a, b) => b.totalSeconds - a.totalSeconds);
  }, [todayLogEntries]);

  const todayLoggedSeconds = todayLogEntries.reduce((sum, entry) => sum + entry.durationSeconds, 0);

  useEffect(() => {
    if (running) return;
    if (todayTasks.length === 0) {
      setSelectedTaskKey("");
      setElapsedSeconds(0);
      return;
    }

    const currentKeyExists = todayTasks.some((task) => makeTaskKey(task.subject, task.item) === selectedTaskKey);
    if (!currentKeyExists) {
      const nextKey = makeTaskKey(todayTasks[0].subject, todayTasks[0].item);
      setSelectedTaskKey(nextKey);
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
      intervalRef.current = setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);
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
    if (!selectedTask) {
      setRunning(false);
      return;
    }
    setRunning(false);
    const deltaSeconds = Math.max(0, elapsedSeconds - sessionStartSecondsRef.current);
    if (deltaSeconds > 0) {
      logSession(selectedTask, deltaSeconds);
    }
    sessionStartSecondsRef.current = elapsedSeconds;
  };

  const handleReset = () => {
    setRunning(false);
    setElapsedSeconds(0);
  };

  const timerLabel = formatStopwatch(elapsedSeconds);
  const pendingTaskCount = todayTasks.length;
  const loggedTaskCount = todayLogEntries.length;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="rounded-3xl border border-border/70 bg-gradient-to-br from-primary/10 via-background to-background p-5 sm:p-6 shadow-sm flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary" className="rounded-full text-[11px] font-semibold">
                {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
              </Badge>
              <Badge variant="outline" className="rounded-full text-[11px] font-semibold">
                {loggedTaskCount} logged task{loggedTaskCount === 1 ? "" : "s"}
              </Badge>
            </div>
            <h2 className="text-2xl font-bold tracking-tight">Study Session</h2>
            <p className="text-sm text-muted-foreground mt-1">Start the timer, choose a task, and today's logs stay scoped to this date.</p>
          </div>
          <LinklessStudyStats weeklyHours={stats?.weeklyHours ?? 0} pendingTaskCount={pendingTaskCount} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <div>
              <SectionHeader 
                icon={Timer}
                title="Study Session"
                description="Start the timer, select a task, and track your focus"
              />
            </div>
            <Card className="border-primary/20 shadow-sm">
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-col items-center gap-7">
                  <div className="relative">
                    <div className="absolute inset-0 rounded-full bg-primary/5 blur-2xl" />
                    <div className="relative rounded-3xl border border-primary/15 bg-gradient-to-br from-background to-primary/[0.04] p-7 shadow-sm">
                      <Timer className="w-6 h-6 text-primary mx-auto mb-3" />
                      <div className="text-[56px] sm:text-[72px] font-black tabular-nums tracking-tight text-foreground leading-none">
                        {timerLabel}
                      </div>
                      <p className="text-[12px] font-medium text-muted-foreground mt-3 text-center">
                        {running ? selectedTask?.label ?? "Studying" : elapsedSeconds === 0 ? "Ready to start" : "Paused"}
                      </p>
                    </div>
                  </div>

                  <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[12px] font-semibold text-muted-foreground">Select today's task</label>
                      {todayTasks.length === 0 ? (
                        <div className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground bg-muted/20">
                          {mission
                            ? "All planned tasks are complete. Add new tasks in Planner to continue logging."
                            : "No planner tasks available. Go to Planner to assign today's work."}
                        </div>
                      ) : (
                        <select
                          className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                          value={selectedTaskKey}
                          onChange={(e) => setSelectedTaskKey(e.target.value)}
                          disabled={running}
                        >
                          <option value="" disabled>Select a task</option>
                          {todayTasks.map((task) => (
                            <option key={makeTaskKey(task.subject, task.item)} value={makeTaskKey(task.subject, task.item)}>
                              {task.label}: {task.item}
                            </option>
                          ))}
                        </select>
                      )}
                      {selectedTask && (
                        <p className="text-[11px] text-muted-foreground">
                            Previously logged today: <span className="font-semibold text-foreground">{formatStopwatch(taskSecondsFromLog(selectedTask))}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label className="text-[12px] font-semibold text-muted-foreground">Topic (optional)</label>
                      <Input
                        value={selectedTopic}
                        onChange={(e) => setSelectedTopic(e.target.value)}
                        placeholder="e.g. Syllogism, DI sets..."
                        disabled={running}
                        className="rounded-xl"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Topic is saved with this session breakdown.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 items-center justify-center">
                    <Button
                      size="lg"
                      onClick={running ? handleStop : handleStart}
                      className="px-8 gap-2 rounded-xl"
                      variant={running ? "destructive" : "default"}
                      disabled={!selectedTask}
                    >
                      {running ? <><Pause className="w-4 h-4" /> Stop</> : <><Play className="w-4 h-4" /> Start</>}
                    </Button>
                    <Button size="lg" variant="outline" onClick={handleReset} className="gap-2 rounded-xl">
                      <RotateCcw className="w-4 h-4" /> Reset
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <MetricCard
                icon={<Clock className="w-4 h-4" />}
                label="This week"
                value={`${stats?.weeklyHours ?? 0}h`}
                hint={(stats?.weeklyHours ?? 0) >= 20 ? "Strong weekly pace" : "Aim for 20+ hours this week"}
              />
              <MetricCard
                icon={<Timer className="w-4 h-4" />}
                label="Today's logged"
                value={formatStopwatch(todayLoggedSeconds)}
                hint={loggedTaskCount > 0 ? "Only today's mission logs" : "No time logged yet"}
              />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div>
              <SectionHeader 
                icon={Zap}
                title="Session Log"
                description="Your today's work breakdown"
              />
            </div>
            <Card className="border-border/70 shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <p className="text-[12px] font-semibold text-foreground">Today's Session Breakdown</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Grouped by subject and task</p>
                  </div>
                    <Badge variant="outline" className="rounded-full text-[10px]">{formatStopwatch(todayLoggedSeconds)}</Badge>
                </div>
                {todayLogEntries.length === 0 ? (
                  <div className="text-center py-8 border border-dashed rounded-xl bg-muted/20">
                    <Timer className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm font-medium text-muted-foreground">No sessions logged today</p>
                    <p className="text-[11px] text-muted-foreground/80 mt-1">Start the timer to create today's log.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {todayLogGroups.map((group) => (
                      <div key={group.label} className="rounded-2xl border border-border/60 bg-muted/20 p-3">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-[12px] font-semibold text-foreground">{group.label}</p>
                            <Badge variant="secondary" className="text-[10px] rounded-full">{formatStopwatch(group.totalSeconds)}</Badge>
                        </div>
                        <div className="space-y-2">
                          {group.entries.map((entry) => (
                            <div key={entry.id} className="rounded-xl bg-background/70 border border-border/40 p-3">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="text-[12px] font-semibold text-foreground truncate">{entry.topic}</p>
                                  <p className="text-[10px] text-muted-foreground mt-0.5">{entry.time}</p>
                                </div>
                                <div className="text-right shrink-0">
                                    <p className="text-[12px] font-bold text-primary">{formatStopwatch(entry.durationSeconds)}</p>
                                  <p className="text-[10px] text-muted-foreground">{entry.durationLabel}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-sm">
              <CardContent className="p-5">
                <p className="text-[12px] font-semibold text-muted-foreground uppercase tracking-wider mb-4">Today's Focus</p>
                <div className="space-y-3">
                  <FocusRow label="Pending tasks" value={pendingTaskCount} tone={pendingTaskCount === 0 ? "good" : "neutral"} />
                  <FocusRow label="Logged tasks" value={loggedTaskCount} tone={loggedTaskCount > 0 ? "good" : "muted"} />
                  <FocusRow label="Selected task" value={selectedTask ? "Active" : "None"} tone={selectedTask ? "good" : "muted"} />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function LinklessStudyStats({ weeklyHours, pendingTaskCount }: { weeklyHours: number; pendingTaskCount: number }) {
  return (
    <div className="grid grid-cols-2 gap-2 min-w-[220px]">
      <div className="rounded-2xl border border-border/60 bg-card p-3">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">This week</p>
        <p className="text-xl font-bold mt-1">{weeklyHours}<span className="text-xs font-normal text-muted-foreground ml-0.5">h</span></p>
      </div>
      <div className="rounded-2xl border border-border/60 bg-card p-3">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Pending</p>
        <p className="text-xl font-bold mt-1">{pendingTaskCount}</p>
      </div>
    </div>
  );
}

function MetricCard({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <Card className="border-border/70 transition-all duration-200 hover:shadow-md">
      <CardContent className="p-4 flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold leading-none mt-1 truncate">{value}</p>
          <p className="text-[11px] text-muted-foreground mt-1 truncate">{hint}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function FocusRow({ label, value, tone }: { label: string; value: string | number; tone: "good" | "neutral" | "muted" }) {
  const toneClass = tone === "good"
    ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50"
    : tone === "neutral"
      ? "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50"
      : "bg-muted text-muted-foreground border-border/50";
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border/50 p-3 bg-muted/20">
      <span className="text-[12px] font-medium text-muted-foreground">{label}</span>
      <Badge variant="outline" className={`rounded-full text-[11px] ${toneClass}`}>{value}</Badge>
    </div>
  );
}