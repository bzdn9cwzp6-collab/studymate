import { useCallback, useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/shared/layouts";
import { Card, CardContent } from "@/shared/ui";
import { Button } from "@/shared/ui";
import { Input } from "@/shared/ui";
import { Badge } from "@/shared/ui";
import { Checkbox } from "@/shared/ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui";
import { Label } from "@/shared/ui";
import {
  useGetStats, getGetStatsQueryKey,
  useCreateDailyMission, getGetDailyMissionQueryKey,
  useGetDailyMission,
} from "@/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/shared/hooks";
import {
  CheckCircle2, Circle, Clock, Flame, ListTodo, Pause, Play,
  RotateCcw, Sparkles, Timer, TrendingUp, Plus, Trash2,
} from "lucide-react";
import { SUBJECTS_CONFIG, SUBJECT_KEY_MAP } from "@/shared/utils";
import { makeTaskKey, getMissionTasks } from "@/shared/utils";
import { formatStopwatch } from "@/shared/utils";
import { cn } from "@/shared/utils";
import { useTimer } from "@/shared/hooks";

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
  const { toast } = useToast();
  const { data: stats } = useGetStats({ query: { queryKey: getGetStatsQueryKey() } });
  const { data: mission } = useGetDailyMission({ query: { queryKey: getGetDailyMissionQueryKey() } });
  const saveMission = useCreateDailyMission();

  // Task completion state
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});

  // Sync task completion state with mission doneTasks
  useEffect(() => {
    const doneKeys = mission?.doneTasks ?? [];
    setCheckedTasks(doneKeys.reduce((acc, key) => ({ ...acc, [key]: true }), {} as Record<string, boolean>));
  }, [mission?.doneTasks]);

  // Handle task completion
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

  // Timer from context (persists across navigation)
  const {
    isRunning,
    elapsedSeconds,
    selectedTaskKey,
    sessionStartSecondsRef,
    startTimer,
    stopTimer,
    resetTimer,
    setSelectedTask,
    setElapsedSeconds,
  } = useTimer();

  // Local state for modal and manual time
  const [selectedTopic, setSelectedTopic] = useState("");
  const [showManualLog, setShowManualLog] = useState(false);
  const [manualHours, setManualHours] = useState("00");
  const [manualMinutes, setManualMinutes] = useState("00");
  const [manualSeconds, setManualSeconds] = useState("00");
  const [manualTimeError, setManualTimeError] = useState("");
  const [deleteConfirmChunkId, setDeleteConfirmChunkId] = useState<string | null>(null);

  useEffect(() => {
    if (showManualLog) {
      setManualHours("00");
      setManualMinutes("00");
      setManualSeconds("00");
      setManualTimeError("");
    }
  }, [showManualLog]);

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

  const selectedTaskChunks = selectedTaskKey ? mission?.taskTimeChunks?.[selectedTaskKey] ?? [] : [];
  const selectedTaskTotalSeconds = selectedTask ? taskSecondsFromLog(selectedTask) : 0;
  const todayLoggedSeconds = todayLogEntries.reduce((sum, entry) => sum + entry.durationSeconds, 0);
  const loggedTaskCount = todayLogEntries.length;
  const pendingTaskCount = todayTasks.length;

  // Sync selected task with available tasks
  useEffect(() => {
    if (isRunning) return;
    if (todayTasks.length === 0) {
      setSelectedTask("");
      setElapsedSeconds(0);
      sessionStartSecondsRef.current = 0;
      return;
    }
    const currentKeyExists = todayTasks.some((task) => makeTaskKey(task.subject, task.item) === selectedTaskKey);
    if (!currentKeyExists && todayTasks.length > 0) {
      const firstTaskKey = makeTaskKey(todayTasks[0].subject, todayTasks[0].item);
      setSelectedTask(firstTaskKey);
      setElapsedSeconds(0);
      sessionStartSecondsRef.current = 0;
    }
  }, [todayTasks, selectedTaskKey, isRunning, setSelectedTask, setElapsedSeconds, sessionStartSecondsRef]);

  const handleSelectTask = (taskKey: string) => {
    if (isRunning) return;
    setSelectedTask(taskKey);
    setElapsedSeconds(0);
    sessionStartSecondsRef.current = 0;
  };

  // Reset timer to 00:00:00 whenever the selected task changes
  useEffect(() => {
    if (isRunning || !selectedTask) return;
    setElapsedSeconds(0);
    sessionStartSecondsRef.current = 0;
  }, [selectedTaskKey, selectedTask, isRunning]);

  const logSession = useCallback((task: StudyTask, deltaSeconds: number) => {
    if (!mission || deltaSeconds <= 0) return;
    const timeKey = SUBJECT_KEY_MAP[task.subject];
    if (!timeKey) return;
    const taskKey = makeTaskKey(task.subject, task.item);
    const currentTaskSeconds = mission.taskTimeLog?.[taskKey] ?? 0;
    const currentChunks = mission.taskTimeChunks?.[taskKey] ?? [];
    const addedMinutes = Number((deltaSeconds / 60).toFixed(2));
    const chunk = {
      id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      seconds: deltaSeconds,
      createdAt: new Date().toISOString(),
    };

    saveMission.mutate({
      data: {
        goal: mission.goal ?? undefined,
        timeLog: { [timeKey]: (mission.timeLog?.[timeKey as keyof typeof mission.timeLog] ?? 0) + addedMinutes },
        taskTimeLog: { [taskKey]: currentTaskSeconds + deltaSeconds },
        taskTimeChunks: { [taskKey]: [...currentChunks, chunk] },
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        toast({
          title: "✓ Study Time Logged",
          description: `${addedMinutes}m logged for ${task.label}.`,
        });
      },
      onError: () => {
        toast({
          title: "✗ Error",
          description: "Failed to log study time. Please try again.",
          variant: "destructive",
        });
      }
    });
  }, [mission, saveMission, queryClient]);

  const handleStart = () => {
    if (!selectedTask) return;
    startTimer(selectedTaskKey);
  };

  const handleStop = () => {
    if (!selectedTask) return;
    stopTimer(selectedTaskKey, (taskKey, deltaSeconds) => {
      const task = todayTasks.find((t) => makeTaskKey(t.subject, t.item) === taskKey);
      if (task) {
        logSession(task, deltaSeconds);
      }
    });
  };

  const handleReset = () => {
    resetTimer();
    setElapsedSeconds(0);
    sessionStartSecondsRef.current = 0;
  };

  const handleDeleteTaskChunk = (chunkId: string) => {
    if (!mission || !selectedTask) return;
    const taskKey = selectedTaskKey;
    const timeKey = SUBJECT_KEY_MAP[selectedTask.subject];
    if (!timeKey) return;

    const chunks = mission.taskTimeChunks?.[taskKey] ?? [];
    const chunkToDelete = chunks.find((chunk) => chunk.id === chunkId);
    if (!chunkToDelete) return;

    const newChunks = chunks.filter((chunk) => chunk.id !== chunkId);
    const newTaskSeconds = Math.max(0, (mission.taskTimeLog?.[taskKey] ?? 0) - chunkToDelete.seconds);
    const currentSubjectMinutes = mission.timeLog?.[timeKey as keyof typeof mission.timeLog] ?? 0;
    const updatedSubjectMinutes = Number(Math.max(0, currentSubjectMinutes - Number((chunkToDelete.seconds / 60).toFixed(2))).toFixed(2));

    saveMission.mutate({
      data: {
        goal: mission.goal ?? undefined,
        timeLog: { [timeKey]: updatedSubjectMinutes },
        taskTimeLog: { [taskKey]: newTaskSeconds },
        taskTimeChunks: { [taskKey]: newChunks },
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        setDeleteConfirmChunkId(null);
        toast({
          title: "✓ Session Deleted",
          description: "Study session has been removed.",
        });
      },
      onError: () => {
        toast({
          title: "✗ Error",
          description: "Failed to delete session. Please try again.",
          variant: "destructive",
        });
      }
    });
  };

  const handleAddTimeManually = () => {
    setManualTimeError("");
    if (!selectedTask) {
      toast({
        title: "⚠ No Task Selected",
        description: "Please select a task first.",
        variant: "destructive",
      });
      return;
    }

    const normalizeTimePart = (value: string) => value.replace(/[^0-9]/g, "").slice(0, 2).padStart(2, "0");
    const hoursValue = normalizeTimePart(manualHours);
    const minutesValue = normalizeTimePart(manualMinutes);
    const secondsValue = normalizeTimePart(manualSeconds);

    const parseManualTime = (): number => {
      if (!/^[0-9]{2}$/.test(hoursValue) || !/^[0-9]{2}$/.test(minutesValue) || !/^[0-9]{2}$/.test(secondsValue)) {
        return -1;
      }

      const hours = parseInt(hoursValue, 10);
      const minutes = parseInt(minutesValue, 10);
      const seconds = parseInt(secondsValue, 10);

      if (
        hours < 0 || minutes < 0 || seconds < 0 ||
        minutes > 59 || seconds > 59
      ) {
        return -1;
      }

      setManualHours(hoursValue);
      setManualMinutes(minutesValue);
      setManualSeconds(secondsValue);

      return hours * 3600 + minutes * 60 + seconds;
    };

    const seconds = parseManualTime();
    if (seconds < 0) {
      setManualTimeError("Invalid time. Enter HH:MM:SS with two digits each.");
      toast({
        title: "✗ Invalid Time Format",
        description: "Please enter valid time as HH:MM:SS.",
        variant: "destructive",
      });
      return;
    }

    if (seconds === 0) {
      setManualTimeError("Time must be greater than 00:00:00");
      toast({
        title: "✗ Time Must Be Greater Than Zero",
        description: "Please enter a time greater than 00:00:00.",
        variant: "destructive",
      });
      return;
    }

    // Add the time to the current task
    logSession(selectedTask, seconds);
    setManualHours("00");
    setManualMinutes("00");
    setManualSeconds("00");
    setShowManualLog(false);
  };

  // Progress for the ring: how far into a 25-min focus block since the
  // current run started. Loops every FOCUS_GOAL_SECONDS so it always animates.
  const sessionDelta = elapsedSeconds;
  const ringProgress = 0
      // Math.min(1, (sessionDelta % FOCUS_GOAL_SECONDS) / FOCUS_GOAL_SECONDS);

  const timerLabel = formatStopwatch(elapsedSeconds);
  const statusLabel = isRunning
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
                  active={isRunning}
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
                    onClick={isRunning ? handleStop : handleStart}
                    className="px-10 gap-2 rounded-full shadow-md"
                    variant={isRunning ? "destructive" : "default"}
                    disabled={!selectedTask}
                  >
                    {isRunning
                      ? <><Pause className="w-4 h-4" /> Pause & Save</>
                      : <><Play className="w-4 h-4" /> Start Focus</>}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={handleReset}
                    className="gap-2 rounded-full"
                    disabled={isRunning}
                  >
                    <RotateCcw className="w-4 h-4" /> Reset
                  </Button>
                  <Dialog open={showManualLog} onOpenChange={setShowManualLog}>
                    <DialogTrigger asChild>
                      <Button
                        size="lg"
                        variant="outline"
                        className="gap-2 rounded-full"
                        disabled={isRunning || !selectedTask}
                      >
                        <Plus className="w-4 h-4" /> Add Time
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[400px]">
                      <DialogHeader>
                        <DialogTitle>Add Time Manually</DialogTitle>
                        <DialogDescription>
                          Log time for {selectedTask?.label}: {selectedTask?.item}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="manual-time">Time</Label>
                          <div className="mt-2 flex items-center gap-2">
                            <Input
                              id="manual-hours"
                              value={manualHours || "00"}
                              placeholder="00"
                              inputMode="numeric"
                              maxLength={2}
                              onChange={(e) => {
                                const value = e.target.value.replace(/[^0-9]/g, "").slice(0, 2);
                                setManualHours(value);
                                setManualTimeError("");
                              }}
                              onBlur={() => setManualHours((value) => value.padStart(2, "0"))}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleAddTimeManually();
                              }}
                              className="w-16 text-center font-mono text-lg"
                            />
                            <span className="text-xl font-semibold">:</span>
                            <Input
                              id="manual-minutes"
                              value={manualMinutes || "00"}
                              placeholder="00"
                              inputMode="numeric"
                              maxLength={2}
                              onChange={(e) => {
                                const value = e.target.value.replace(/[^0-9]/g, "").slice(0, 2);
                                setManualMinutes(value);
                                setManualTimeError("");
                              }}
                              onBlur={() => setManualMinutes((value) => value.padStart(2, "0"))}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleAddTimeManually();
                              }}
                              className="w-16 text-center font-mono text-lg"
                            />
                            <span className="text-xl font-semibold">:</span>
                            <Input
                              id="manual-seconds"
                              value={manualSeconds || "00"}
                              placeholder="00"
                              inputMode="numeric"
                              maxLength={2}
                              onChange={(e) => {
                                const value = e.target.value.replace(/[^0-9]/g, "").slice(0, 2);
                                setManualSeconds(value);
                                setManualTimeError("");
                              }}
                              onBlur={() => setManualSeconds((value) => value.padStart(2, "0"))}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleAddTimeManually();
                              }}
                              className="w-16 text-center font-mono text-lg"
                            />
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            Enter each value as two digits: HH, MM, SS.
                          </p>
                          {manualTimeError && (
                            <p className="text-xs text-destructive mt-2">{manualTimeError}</p>
                          )}
                        </div>
                        <div className="flex gap-3 justify-end">
                          <Button
                            variant="outline"
                            onClick={() => {
                              setShowManualLog(false);
                              setManualHours("00");
                              setManualMinutes("00");
                              setManualSeconds("00");
                              setManualTimeError("");
                            }}
                          >
                            Cancel
                          </Button>
                          <Button onClick={handleAddTimeManually}>
                            Add Time
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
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
                    disabled={isRunning}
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
                          disabled={isRunning}
                          onClick={() => handleSelectTask(key)}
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

            {/* Selected task details */}
            <Card className="border-border/60 shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <ListTodo className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground leading-tight">Selected task</p>
                      <p className="text-[11px] text-muted-foreground">Reset timer on task selection</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="rounded-full text-[10px] tabular-nums">
                    {formatStopwatch(selectedTaskTotalSeconds)}
                  </Badge>
                </div>

                {selectedTask ? (
                  <div className="space-y-3">
                    <p className="text-xs text-muted-foreground">{selectedTask.label} · {selectedTask.item}</p>
                    {selectedTaskChunks.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-border/60 bg-muted/10 p-4 text-center text-sm text-muted-foreground">
                        No saved chunks yet. Stop or add time to log your first session.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {selectedTaskChunks.map((chunk) => (
                          <div key={chunk.id} className="group relative overflow-hidden rounded-xl border border-border/50 bg-background p-3">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-foreground">{formatStopwatch(chunk.seconds)}</p>
                                <p className="text-[11px] text-muted-foreground">{new Date(chunk.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p>
                              </div>
                              <Dialog open={deleteConfirmChunkId === chunk.id} onOpenChange={(open) => setDeleteConfirmChunkId(open ? chunk.id : null)}>
                                <DialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-destructive"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-sm">
                                  <DialogHeader>
                                    <DialogTitle className="text-base">Delete Session?</DialogTitle>
                                    <DialogDescription className="text-sm">
                                      Are you sure you want to delete this study session? ({formatStopwatch(chunk.seconds)}) This action cannot be undone.
                                    </DialogDescription>
                                  </DialogHeader>
                                  <div className="flex gap-2 justify-end">
                                    <Button
                                      variant="outline"
                                      onClick={() => setDeleteConfirmChunkId(null)}
                                    >
                                      Cancel
                                    </Button>
                                    <Button
                                      className="bg-destructive hover:bg-destructive/90 text-white"
                                      onClick={() => handleDeleteTaskChunk(chunk.id)}
                                      disabled={saveMission.isPending}
                                    >
                                      {saveMission.isPending ? "Deleting..." : "Delete"}
                                    </Button>
                                  </div>
                                </DialogContent>
                              </Dialog>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-border/60 bg-muted/10 p-4 text-center text-sm text-muted-foreground">
                    Select a task to see total and chunked time details.
                  </div>
                )}
              </CardContent>
            </Card>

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

            {/* Daily Mission Tasks */}
            <Card className="border-border/60 shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground leading-tight">Daily Mission</p>
                      <p className="text-[11px] text-muted-foreground">Mark tasks as complete</p>
                    </div>
                  </div>
                </div>

                {todayTasks.length === 0 ? (
                  <div className="text-center py-8 border border-dashed border-border/60 rounded-xl bg-muted/10">
                    <ListTodo className="w-7 h-7 text-muted-foreground/60 mx-auto mb-2" />
                    <p className="text-sm font-medium text-muted-foreground">No tasks planned</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {todayTasks.map((task) => {
                      const taskKey = makeTaskKey(task.subject, task.item);
                      const checked = !!checkedTasks[taskKey];
                      const subjectMeta = SUBJECTS_CONFIG.find((s) => s.key === task.subject || s.label === task.subject);
                      return (
                        <label
                          key={taskKey}
                          htmlFor={`task-${taskKey}`}
                          className={`flex items-start gap-3 rounded-lg border p-3 transition-all duration-200 cursor-pointer group
                            ${
                              checked
                                ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/50"
                                : "bg-background border-border/70 hover:border-primary/40 hover:shadow-sm"
                            }`}
                        >
                          <Checkbox
                            id={`task-${taskKey}`}
                            checked={checked}
                            onCheckedChange={(v) => handleCheck(taskKey, !!v)}
                            className="mt-0.5 rounded-full"
                            aria-label={`Mark ${task.label}: ${task.item} as ${checked ? 'incomplete' : 'complete'}`}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge
                                variant="outline"
                                className={`h-5 rounded-full text-[10px] font-semibold border ${subjectMeta?.chip ?? "bg-muted/50 text-muted-foreground border-border/60"}`}
                              >
                                {task.label}
                              </Badge>
                              <Badge
                                variant={checked ? "secondary" : "outline"}
                                className={`h-5 rounded-full text-[10px] ${
                                  checked
                                    ? "bg-emerald-100 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50"
                                    : ""
                                }`}
                                role="img"
                                aria-label={`Task status: ${checked ? 'completed' : 'pending'}`}
                              >
                                {checked ? "✓ Done" : "○ Pending"}
                              </Badge>
                            </div>
                            <p
                              className={`text-sm mt-1.5 leading-snug break-words ${
                                checked
                                  ? "line-through text-muted-foreground"
                                  : "text-foreground font-medium"
                              }`}
                            >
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
