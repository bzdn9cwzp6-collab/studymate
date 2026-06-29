import { useState, useEffect } from "react";
import { AppLayout } from "@/shared/layouts";
import {
  useGetStudyPlan, getGetStudyPlanQueryKey, useUpdatePlanDay, useCreatePlanDay,
  useGetBacklogs, getGetBacklogsQueryKey, useCreateBacklog, useDeleteBacklog,
  useCreateDailyMission, getGetDailyMissionQueryKey,
  type PlanDay,
  type BacklogInputSubject,
} from "@/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui";
import { Checkbox } from "@/shared/ui";
import { Button } from "@/shared/ui";
import { Badge } from "@/shared/ui";
import { Skeleton } from "@/shared/ui";
import { Textarea } from "@/shared/ui";
import { Input } from "@/shared/ui";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/shared/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";
import { useToast } from "@/shared/hooks";
import {
  Check, ChevronDown, Pencil, X, CalendarDays, Trophy, Plus, CheckCircle2, Timer, TrendingUp,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { HeroStrip, MiniMetric } from "@/shared/ui";
import { cn, todayISO, SUBJECT_COLORS } from "@/shared/utils";
import { SUBJECTS_CONFIG, PREDEFINED_TASKS, PRIORITY_COLORS, BACKLOG_SUBJECT_OPTIONS, type BacklogSubject } from "@/shared/utils";
import { parseTaskString, countDayTasks } from "@/shared/utils";

import { GoalsTab } from "@/features/goals";

type PlanTab = "today" | "backlog" | "goals";

function getDayProgress(selectedDateEntry: PlanDay | null): { total: number; done: number; pct: number; isStudyDay: boolean } {
  if (!selectedDateEntry) return { total: 0, done: 0, pct: 0, isStudyDay: false };
  const total = countDayTasks(selectedDateEntry);
  const done = 0;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return { total, done, pct, isStudyDay: total > 0 && pct >= 80 };
}

export default function Planner() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: plan, isLoading } = useGetStudyPlan({ query: { queryKey: getGetStudyPlanQueryKey() } });
  const { data: backlogs } = useGetBacklogs({ query: { queryKey: getGetBacklogsQueryKey() } });
  const updateDay = useUpdatePlanDay();
  const createPlanDay = useCreatePlanDay();
  const createBacklog = useCreateBacklog();
  const deleteBacklog = useDeleteBacklog();
  const createDailyMission = useCreateDailyMission();

  const today = todayISO();
  const [tab, setTab] = useState<PlanTab>("today");
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedDay, setSelectedDay] = useState<PlanDay | null>(null);
  const [editing, setEditing] = useState(false);
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [editExtras, setEditExtras] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [showBacklogForm, setShowBacklogForm] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const [backlogForm, setBacklogForm] = useState<{ missedTask: string; subject: BacklogInputSubject; priority: "high" | "medium" | "low"; date: string }>({ missedTask: "", subject: "reasoning", priority: "medium", date: "" });

  const initializeEditing = (day: PlanDay) => {
    const vals: Record<string, string> = {};
    SUBJECTS_CONFIG.forEach((s) => { vals[s.key] = ""; });
    vals.studentNotes = day.studentNotes || "";
    setEditValues(vals);
    const extras: Record<string, string[]> = {};
    SUBJECTS_CONFIG.forEach((s) => {
      const raw = (day[s.key as keyof PlanDay] as string) ?? "";
      if (!raw) extras[s.key] = [];
      else {
        const parts = raw.split(/;|,/).map((p) => p.trim()).filter(Boolean);
        extras[s.key] = parts;
      }
    });
    setEditExtras(extras);
    setEditing(true);
  };

  const createSelectedDay = () => {
    createPlanDay.mutate(
      { data: { date: selectedDate } },
      {
        onSuccess: (created) => {
          queryClient.invalidateQueries({ queryKey: getGetStudyPlanQueryKey() });
          setSelectedDay(created);
          initializeEditing(created);
          toast({
            title: "✓ Plan Created",
            description: `Plan created for ${new Date(selectedDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`,
          });
        },
        onError: () => {
          toast({
            title: "✗ Error",
            description: "Failed to create plan. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  useEffect(() => {
    if (plan?.length) {
      const selectedDateEntry = plan.find((d) => d.date === selectedDate);
      setSelectedDay(selectedDateEntry ?? null);
      setEditing(false);
      setEditValues({});
      setEditExtras({});
    } else {
      setSelectedDay(null);
      setEditing(false);
      setEditValues({});
      setEditExtras({});
    }
  }, [plan, selectedDate]);

  const selectedDateEntry = plan?.find((d) => d.date === selectedDate) ?? null;

  const startEditing = () => {
    if (!selectedDay) return;
    initializeEditing(selectedDay);
  };

  const cancelEditing = () => {
    setEditing(false);
    setEditValues({});
    setEditExtras({});
  };

  const saveEditing = () => {
    if (!selectedDay) return;
    setSaving(true);
    const payload: Record<string, any> = { ...editValues };
    SUBJECTS_CONFIG.forEach((s) => {
      const extras = editExtras[s.key] ?? [];
      payload[s.key] = extras.length > 0 ? extras.join("; ") : null;
    });
    updateDay.mutate(
      { dayNumber: selectedDay.dayNumber, data: payload as any },
      {
        onSuccess: async (updated) => {
          queryClient.invalidateQueries({ queryKey: getGetStudyPlanQueryKey() });
          setSelectedDay(updated as PlanDay);
          setEditing(false);
          setEditValues({});
          setEditExtras({});
          setSaving(false);
          toast({
            title: "✓ Plan Saved",
            description: "Your tasks have been updated successfully.",
          });
          if (selectedDate === today) {
            const tasksPayload: Record<string, string | null> = {};
            SUBJECTS_CONFIG.forEach((s) => { tasksPayload[s.key] = payload[s.key] as string | null; });
            try {
              await createDailyMission.mutateAsync({ data: { tasks: tasksPayload } });
              queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
              toast({
                title: "✓ Daily Mission Updated",
                description: "Your daily mission has been synced.",
              });
            } catch {
              toast({
                title: "✗ Error",
                description: "Failed to sync daily mission. Please try again.",
                variant: "destructive",
              });
            }
          }
        },
        onError: () => {
          setSaving(false);
          toast({
            title: "✗ Error",
            description: "Failed to save plan. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleAddBacklog = () => {
    if (!backlogForm.missedTask || !backlogForm.date) {
      toast({
        title: "⚠ Incomplete Form",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    createBacklog.mutate(
      { data: backlogForm },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetBacklogsQueryKey() });
          setBacklogForm({ missedTask: "", subject: "reasoning", priority: "medium", date: "" });
          setShowBacklogForm(false);
          toast({
            title: "✓ Backlog Added",
            description: `"${backlogForm.missedTask}" added to backlog.`,
          });
        },
        onError: () => {
          toast({
            title: "✗ Error",
            description: "Failed to add backlog. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleResolveBacklog = (id: number) => {
    deleteBacklog.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBacklogsQueryKey() });
        toast({
          title: "✓ Backlog Resolved",
          description: "Task moved to completed backlog.",
        });
      },
      onError: () => {
        toast({
          title: "✗ Error",
          description: "Failed to resolve backlog. Please try again.",
          variant: "destructive",
        });
      },
    });
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="rounded-3xl border border-border/70 bg-gradient-to-br from-primary/10 via-background to-background p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="secondary" className="rounded-full text-[11px] font-semibold">
                  {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
                </Badge>
              </div>
              <h1 className="text-3xl font-black tracking-tight text-foreground">My Plan</h1>
              <p className="text-sm text-muted-foreground mt-1">Open-ended daily planner — create any date as you go</p>
            </div>
            <div className="relative">
              <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-44 pl-9 h-9"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 p-1 bg-muted/50 rounded-lg w-fit overflow-x-auto max-w-full">
          {(["today", "backlog", "goals"] as PlanTab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "px-4 py-2 rounded-md text-[13px] font-medium transition-all capitalize",
                tab === t
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t}
              {t === "backlog" && backlogs && backlogs.length > 0 && (
                <span className="ml-1.5 text-[10px] bg-destructive/10 text-destructive px-1.5 py-0.5 rounded-full font-bold">
                  {backlogs.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {tab === "today" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="grid grid-cols-2 gap-3">
                <MiniMetric
                  icon={<CalendarDays className="w-4 h-4" />}
                  label="Tasks"
                  value={selectedDateEntry ? countDayTasks(selectedDateEntry).toString() : "0"}
                  hint="Planned for today"
                />
                <MiniMetric
                  icon={<TrendingUp className="w-4 h-4" />}
                  label="Progress"
                  value={selectedDateEntry ? `${getDayProgress(selectedDateEntry).pct}%` : "0%"}
                  hint="Completion rate"
                />
              </div>

              <div className="mb-5">
                <HeroStrip
                  icon={<CalendarDays className="w-6 h-6" />}
                  title="Today's Plan"
                  subtitle="Plan your daily tasks and track progress"
                />
              </div>
              {selectedDateEntry ? (
                <>
                  <Card className="border-border/60">
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <CardTitle className="text-sm font-semibold">
                            {(() => {
                              const dateObj = new Date(selectedDateEntry.date);
                              const dateStr = dateObj.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
                              const { done, total, pct } = getDayProgress(selectedDateEntry);
                              if (total > 0 && pct >= 80) {
                                return (
                                  <span className="flex items-center gap-2">
                                    <Trophy className="w-4 h-4 text-amber-500" />
                                    {dateStr} — Day {selectedDateEntry.dayNumber}
                                  </span>
                                );
                              }
                              return dateStr + " — Day " + selectedDateEntry.dayNumber;
                            })()}
                          </CardTitle>
                          {(() => {
                            const { done, total, pct, isStudyDay } = getDayProgress(selectedDateEntry);
                            if (total === 0) return null;
                            return isStudyDay ? (
                              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">Study Day ✓</Badge>
                            ) : (
                              <span className="text-[10px] text-muted-foreground">
                                {done}/{total} ({pct}%)
                              </span>
                            );
                          })()}
                        </div>
                        <div className="flex gap-2">
                          {!editing ? (
                            <Button variant="outline" size="sm" className="gap-1.5 h-8" onClick={startEditing}>
                              <Pencil className="w-3.5 h-3.5" /> Edit Tasks
                            </Button>
                          ) : (
                            <>
                              <Button size="sm" className="h-8 gap-1" onClick={saveEditing} disabled={saving}>
                                <Check className="w-3.5 h-3.5" /> Save
                              </Button>
                              <Button variant="ghost" size="sm" className="h-8" onClick={cancelEditing}>Cancel</Button>
                            </>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {SUBJECTS_CONFIG.map((s) => {
                        const val = editing ? (editValues[s.key] ?? "") : ((selectedDateEntry[s.key as keyof PlanDay] as string) ?? "");
                        return (
                          <div key={s.key}>
                            <label className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                              <span className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
                              {s.label}
                            </label>
                            {editing ? (
                              <div className="space-y-3">
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="outline" className="w-full justify-between h-9">
                                      <span className="text-left text-sm font-medium">
                                        {(editExtras[s.key] ?? []).length > 0
                                          ? `${(editExtras[s.key] ?? []).length} task${(editExtras[s.key] ?? []).length > 1 ? "s" : ""} selected`
                                          : "Select tasks..."}
                                      </span>
                                      <ChevronDown className="w-4 h-4 opacity-70" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-md max-h-[80vh]">
                                    <DialogHeader>
                                      <DialogTitle className="text-sm">{s.label} Tasks</DialogTitle>
                                      <DialogDescription>Select from popular tasks or add your own</DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-3 max-h-72 overflow-y-auto">
                                      {PREDEFINED_TASKS[s.key]?.map((task) => {
                                        const selected = (editExtras[s.key] ?? []).includes(task);
                                        return (
                                          <label key={task} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                                            <Checkbox
                                              checked={selected}
                                              onCheckedChange={(checked) => {
                                                setEditExtras((p) => {
                                                  const existing = p[s.key] ?? [];
                                                  if (checked) return { ...p, [s.key]: Array.from(new Set([...existing, task])) };
                                                  return { ...p, [s.key]: existing.filter((t) => t !== task) };
                                                });
                                              }}
                                            />
                                            <span className="text-sm">{task}</span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  </DialogContent>
                                </Dialog>

                                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                                  {(editExtras[s.key] ?? []).map((task) => (
                                    <Badge key={task} variant="secondary" className={`text-[11px] ${s.chip} pr-1 gap-1`}>
                                      <span className="truncate max-w-[180px]">{task}</span>
                                      <button
                                        onClick={() => setEditExtras((p) => ({ ...p, [s.key]: (p[s.key] ?? []).filter((t) => t !== task) }))}
                                        className="hover:text-destructive"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    </Badge>
                                  ))}
                                </div>

                                <div className="flex gap-2">
                                  <Input
                                    placeholder="Add a custom task..."
                                    value={editValues[`${s.key}-new`] ?? ""}
                                    onChange={(e) => setEditValues((p) => ({ ...p, [`${s.key}-new`]: e.target.value }))}
                                    className="h-9"
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        const v = (editValues[`${s.key}-new`] ?? "").trim();
                                        if (v) {
                                          setEditExtras((p) => ({ ...p, [s.key]: [...(p[s.key] ?? []), v] }));
                                          setEditValues((p) => ({ ...p, [`${s.key}-new`]: "" }));
                                        }
                                      }
                                    }}
                                  />
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      const v = (editValues[`${s.key}-new`] ?? "").trim();
                                      if (!v) return;
                                      setEditExtras((p) => ({ ...p, [s.key]: [...(p[s.key] ?? []), v] }));
                                      setEditValues((p) => ({ ...p, [`${s.key}-new`]: "" }));
                                    }}
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              </div>
                            ) : val ? (
                              <div className={`text-[13px] px-3.5 py-2.5 rounded-lg border ${s.chip} font-medium`}>
                                {val}
                              </div>
                            ) : (
                              <div className="text-[13px] px-3.5 py-2.5 rounded-lg border border-dashed text-muted-foreground/40 italic bg-muted/20">
                                Not planned
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </CardContent>
                    <CardContent>
                      <div className="mt-5 space-y-4">
                        <div>
                          <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
                            Student Notes
                          </label>
                          <Textarea
                            value={editValues.studentNotes ?? (selectedDateEntry?.studentNotes ?? "")}
                            onChange={(e) => setEditValues((p) => ({ ...p, studentNotes: e.target.value }))}
                            placeholder="Add your notes here..."
                            className="min-h-[100px] resize-none"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Card className="border-dashed border-2 bg-muted/10">
                  <CardContent className="p-8 text-center space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                      <CalendarDays className="w-7 h-7" />
                    </div>
                    <div>
                      <p className="text-base font-bold text-foreground">No plan found for this date</p>
                      <p className="text-sm text-muted-foreground mt-1">Create this day and set tasks whenever you need it.</p>
                    </div>
                    <Button onClick={createSelectedDay} disabled={createPlanDay.isPending} className="gap-2 rounded-xl">
                      {createPlanDay.isPending ? "Creating..." : "Create Plan for this Date"}
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="space-y-4">
              <Card className="border-border/60 shadow-sm">
                <CardContent className="p-5">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-4">Subject Overview</p>
                  <div className="space-y-3">
                    {SUBJECTS_CONFIG.map((s) => {
                      const hasPlan = !!(selectedDateEntry?.[s.key as keyof PlanDay]);
                      return (
                        <div key={s.key} className="flex items-center justify-between py-1">
                          <div className="flex items-center gap-3">
                            <span className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
                            <span className="text-[13px] font-medium">{s.label}</span>
                          </div>
                          {hasPlan ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <span className="w-4 h-4 rounded-full border-2 border-border/70" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {tab === "backlog" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-medium text-muted-foreground">
                {(backlogs?.length ?? 0) === 0 ? "All caught up — no pending backlogs" : `${backlogs!.length} task${backlogs!.length > 1 ? "s" : ""} to recover`}
              </p>
              <Dialog open={showBacklogForm} onOpenChange={setShowBacklogForm}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-2 shadow-sm">
                    <Plus className="w-3.5 h-3.5" /> Add Backlog
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Add Missed Task</DialogTitle>
                  </DialogHeader>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Task Description</label>
                      <Input
                        value={backlogForm.missedTask}
                        onChange={(e) => setBacklogForm((p) => ({ ...p, missedTask: e.target.value }))}
                        placeholder="e.g. Seating Arrangement"
                        className="h-9"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Date Missed</label>
                      <Input
                        type="date"
                        value={backlogForm.date}
                        onChange={(e) => setBacklogForm((p) => ({ ...p, date: e.target.value }))}
                        className="h-9"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Subject</label>
                      <Select value={backlogForm.subject} onValueChange={(v) => setBacklogForm((p) => ({ ...p, subject: v as BacklogInputSubject }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {BACKLOG_SUBJECT_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Priority</label>
                      <Select value={backlogForm.priority} onValueChange={(v) => setBacklogForm((p) => ({ ...p, priority: v as "high" | "medium" | "low" }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button size="sm" onClick={handleAddBacklog}>Add Backlog</Button>
                    <Button size="sm" variant="outline" onClick={() => setShowBacklogForm(false)}>Cancel</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {(backlogs?.length ?? 0) === 0 && !showBacklogForm ? (
              <Card className="border-dashed border-2">
                <CardContent className="p-12 text-center">
                  <div className="w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                  </div>
                  <p className="text-base font-bold text-foreground">All caught up!</p>
                  <p className="text-[12px] text-muted-foreground mt-1">No pending backlogs. Keep it up.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2.5">
                {backlogs?.map((bl) => (
                  <div key={bl.id} className="flex items-center gap-4 p-4 bg-card border border-border rounded-xl hover:border-primary/40 hover:shadow-sm transition-all duration-200 group">
                    <div className={`w-1 h-12 rounded-full ${bl.priority === "high" ? "bg-red-500" : bl.priority === "medium" ? "bg-amber-500" : "bg-green-500"}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-foreground">{bl.missedTask}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 capitalize">
                        {bl.subject.replace("_", " ")} · Missed {new Date(bl.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </p>
                    </div>
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border capitalize ${PRIORITY_COLORS[bl.priority]}`}>
                      {bl.priority}
                    </span>
                    <Dialog open={deleteConfirmId === bl.id} onOpenChange={(open) => setDeleteConfirmId(open ? bl.id : null)}>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="outline" className="gap-1.5 shrink-0 opacity-70 group-hover:opacity-100">
                          <Check className="w-3.5 h-3.5" /> Done
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-sm">
                        <DialogHeader>
                          <DialogTitle className="text-base">Mark as Complete?</DialogTitle>
                          <DialogDescription className="text-sm">
                            Are you sure you want to mark this task as complete? "{bl.missedTask}"
                          </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="gap-2">
                          <Button
                            variant="outline"
                            onClick={() => setDeleteConfirmId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={() => handleResolveBacklog(bl.id)}
                            disabled={deleteBacklog.isPending}
                          >
                            {deleteBacklog.isPending ? "Completing..." : "Mark Complete"}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {tab === "goals" && <GoalsTab />}
      </div>
    </AppLayout>
  );
}