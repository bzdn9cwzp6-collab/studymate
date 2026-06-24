import React, { useState } from "react";
import {
  useGetGoals,
  useCreateGoal,
  useUpdateGoal,
  useDeleteGoal,
  useAddMilestone,
  useUpdateMilestone,
  useDeleteMilestone,
  useRefreshAllGoals,
  type Goal,
  type GoalCategory,
  type GoalPriority,
  type GoalStatus,
  type MilestoneType,
} from "@/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { getGetGoalsQueryKey, getGetWeeklyGoalSummaryQueryKey, getGetStatsQueryKey, getGetDailyMissionQueryKey } from "@/api-client/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Trophy,
  Target,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Trash2,
  MoreVertical,
  ChevronRight,
  Zap,
  Star,
  RefreshCw,
  X,
} from "lucide-react";
import { SectionHeader } from "@/components/ui/premium-components";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORY_COLORS: Record<GoalCategory, string> = {
  Exam: "bg-blue-500",
  Career: "bg-purple-500",
  Personal: "bg-emerald-500",
  Custom: "bg-orange-500",
};

const PRIORITY_COLORS: Record<GoalPriority, string> = {
  High: "text-red-500 bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800",
  Medium: "text-amber-500 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800",
  Low: "text-blue-500 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800",
};

export function GoalsTab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: goals, isLoading } = useGetGoals();
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();
  const addMilestone = useAddMilestone();
  const updateMilestone = useUpdateMilestone();
  const deleteMilestone = useDeleteMilestone();
  const refreshGoals = useRefreshAllGoals();

  const [showGoalDialog, setShowGoalDialog] = useState(false);
  const [showMilestoneDialog, setShowMilestoneDialog] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState<number | null>(null);
  const [deleteConfirmGoalId, setDeleteConfirmGoalId] = useState<number | null>(null);
  const [deleteConfirmMilestoneId, setDeleteConfirmMilestoneId] = useState<string | null>(null);

  const [goalForm, setGoalForm] = useState({
    title: "",
    category: "Exam" as GoalCategory,
    priority: "Medium" as GoalPriority,
    targetDate: "",
    description: "",
    motivation: "",
    status: "Active" as GoalStatus,
  });

  const [milestoneForm, setMilestoneForm] = useState({
    title: "",
    type: "Other" as MilestoneType,
    targetValue: 0,
    unit: "",
  });

  const handleCreateGoal = () => {
    if (!goalForm.title) {
      toast({
        title: "⚠ Missing Title",
        description: "Please enter a goal title.",
        variant: "destructive",
      });
      return;
    }
    createGoal.mutate(
      { data: goalForm },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetWeeklyGoalSummaryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
          setShowGoalDialog(false);
          setGoalForm({
            title: "",
            category: "Exam",
            priority: "Medium",
            targetDate: "",
            description: "",
            motivation: "",
            status: "Active",
          });
          toast({
            title: "✓ Goal Created",
            description: `"${goalForm.title}" has been added to your goals.`,
          });
        },
        onError: () => {
          toast({
            title: "✗ Error",
            description: "Failed to create goal. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleAddMilestone = () => {
    if (!selectedGoalId || !milestoneForm.title) {
      toast({
        title: "⚠ Incomplete Form",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    addMilestone.mutate(
      { goalId: selectedGoalId, data: milestoneForm },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetWeeklyGoalSummaryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
          setShowMilestoneDialog(false);
          setMilestoneForm({
            title: "",
            type: "Other",
            targetValue: 0,
            unit: "",
          });
          toast({
            title: "✓ Milestone Added",
            description: `"${milestoneForm.title}" has been added.`,
          });
        },
        onError: () => {
          toast({
            title: "✗ Error",
            description: "Failed to add milestone. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleDeleteGoal = (id: number) => {
    deleteGoal.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWeeklyGoalSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
        setDeleteConfirmGoalId(null);
        toast({
          title: "✓ Goal Deleted",
          description: "The goal has been removed.",
        });
      },
      onError: () => {
        toast({
          title: "✗ Error",
          description: "Failed to delete goal. Please try again.",
          variant: "destructive",
        });
      },
    });
  };

  const handleRefresh = () => {
    refreshGoals.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWeeklyGoalSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
        toast({
          title: "✓ Progress Synced",
          description: "Your goals have been updated.",
        });
      },
      onError: () => {
        toast({
          title: "✗ Error",
          description: "Failed to sync progress. Please try again.",
          variant: "destructive",
        });
      },
    });
  };

  const handleUpdateMilestone = (goalId: number, milestoneId: string, updates: any) => {
    updateMilestone.mutate({ goalId, milestoneId, data: updates }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWeeklyGoalSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
        toast({
          title: "✓ Milestone Updated",
          description: "Your milestone has been updated.",
        });
      },
      onError: () => {
        toast({
          title: "✗ Error",
          description: "Failed to update milestone. Please try again.",
          variant: "destructive",
        });
      },
    });
  };

  const handleDeleteMilestone = (goalId: number, milestoneId: string) => {
    deleteMilestone.mutate({ goalId, milestoneId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetGoalsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWeeklyGoalSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDailyMissionQueryKey() });
        setDeleteConfirmMilestoneId(null);
        toast({
          title: "✓ Milestone Deleted",
          description: "The milestone has been removed.",
        });
      },
      onError: () => {
        toast({
          title: "✗ Error",
          description: "Failed to delete milestone. Please try again.",
          variant: "destructive",
        });
      },
    });
  };

  const getOverallProgress = (goal: Goal) => {
    if (goal.milestones.length === 0) return 0;
    const totalPercent = goal.milestones.reduce((sum, m) => {
      const pct = m.targetValue && m.targetValue > 0
        ? Math.min(100, (m.currentProgress / m.targetValue) * 100)
        : m.completed ? 100 : 0;
      return sum + pct;
    }, 0);
    return Math.round(totalPercent / goal.milestones.length);
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading goals...</div>;
  }

  return (
    <div className="space-y-6 pb-12">
      <SectionHeader
        icon={Target}
        title="Long-term Goals"
        description="Define your roadmap to success and track your journey"
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshGoals.isPending}>
              <RefreshCw className={cn("w-4 h-4 mr-2", refreshGoals.isPending && "animate-spin")} />
              Sync Progress
            </Button>
            <Button size="sm" onClick={() => setShowGoalDialog(true)}>
              <Plus className="w-4 h-4 mr-2" />
              New Goal
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <AnimatePresence>
          {goals?.map((goal) => (
            <motion.div
              key={goal.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <Card className="overflow-hidden border-border/60 hover:shadow-md transition-shadow">
                <div className={cn("h-1.5 w-full", CATEGORY_COLORS[goal.category])} />
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={cn("text-[10px] uppercase font-bold px-1.5 py-0", PRIORITY_COLORS[goal.priority])}>
                          {goal.priority}
                        </Badge>
                        <Badge className="text-[10px] uppercase font-bold px-1.5 py-0 bg-muted text-muted-foreground border-none">
                          {goal.category}
                        </Badge>
                      </div>
                      <CardTitle className="text-xl font-bold">{goal.title}</CardTitle>
                    </div>
                    <Dialog open={deleteConfirmGoalId === goal.id} onOpenChange={(open) => setDeleteConfirmGoalId(open ? goal.id : null)}>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-sm">
                        <DialogHeader>
                          <DialogTitle className="text-base">Delete Goal?</DialogTitle>
                          <DialogDescription className="text-sm">
                            Are you sure you want to delete "{goal.title}"? This action cannot be undone.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="outline"
                            onClick={() => setDeleteConfirmGoalId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            className="bg-destructive hover:bg-destructive/90 text-white"
                            onClick={() => handleDeleteGoal(goal.id)}
                            disabled={deleteGoal.isPending}
                          >
                            {deleteGoal.isPending ? "Deleting..." : "Delete"}
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  {goal.motivation && (
                    <div className="p-3 bg-primary/5 rounded-lg border border-primary/10 italic text-sm text-primary/80 relative">
                      <Star className="w-3 h-3 absolute -top-1.5 -right-1.5 text-amber-500 fill-amber-500" />
                      "{goal.motivation}"
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-muted-foreground">Overall Progress</span>
                      <span className="text-primary">{getOverallProgress(goal)}%</span>
                    </div>
                    <Progress value={getOverallProgress(goal)} className="h-2" />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-500" />
                        Milestones
                      </h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-[11px] font-bold text-primary hover:text-primary hover:bg-primary/10"
                        onClick={() => {
                          setSelectedGoalId(goal.id);
                          setShowMilestoneDialog(true);
                        }}
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Add
                      </Button>
                    </div>

                    {goal.milestones.length === 0 ? (
                      <div className="text-center py-6 border-2 border-dashed border-muted rounded-xl">
                        <p className="text-xs text-muted-foreground">No milestones yet. Break down your goal!</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {goal.milestones.map((ms) => (
                          <div key={ms.id} className="p-3 bg-muted/30 rounded-lg border border-border/40 group hover:border-primary/20 transition-colors">
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <div className="space-y-0.5">
                                <p className={cn("text-sm font-semibold", ms.completed && "line-through text-muted-foreground")}>
                                  {ms.title}
                                </p>
                                <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                                  {ms.type.replace(/([A-Z])/g, ' $1').trim()}
                                </p>
                              </div>
                              {ms.completed ? (
                                <div className="bg-emerald-500 rounded-full p-0.5">
                                  <CheckCircle2 className="w-4 h-4 text-white" />
                                </div>
                              ) : (
                                <div className="text-[10px] font-bold text-muted-foreground">
                                  {ms.currentProgress} / {ms.targetValue} {ms.unit}
                                </div>
                              )}
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Dialog open={deleteConfirmMilestoneId === ms.id} onOpenChange={(open) => setDeleteConfirmMilestoneId(open ? ms.id : null)}>
                                  <DialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive">
                                      <X className="w-3 h-3" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-sm">
                                    <DialogHeader>
                                      <DialogTitle className="text-base">Delete Milestone?</DialogTitle>
                                      <DialogDescription className="text-sm">
                                        Are you sure you want to delete "{ms.title}"? This action cannot be undone.
                                      </DialogDescription>
                                    </DialogHeader>
                                    <div className="flex gap-2 justify-end">
                                      <Button
                                        variant="outline"
                                        onClick={() => setDeleteConfirmMilestoneId(null)}
                                      >
                                        Cancel
                                      </Button>
                                      <Button
                                        className="bg-destructive hover:bg-destructive/90 text-white"
                                        onClick={() => handleDeleteMilestone(goal.id, ms.id)}
                                        disabled={deleteMilestone.isPending}
                                      >
                                        {deleteMilestone.isPending ? "Deleting..." : "Delete"}
                                      </Button>
                                    </div>
                                  </DialogContent>
                                </Dialog>
                              </div>
                            </div>
                            <Progress
                              value={(ms.currentProgress / ms.targetValue) * 100}
                              className={cn("h-1.5", ms.completed ? "bg-emerald-100" : "bg-muted")}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 flex items-center justify-between text-[11px] text-muted-foreground border-t border-border/40">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3 h-3" />
                      Target: {goal.targetDate ? new Date(goal.targetDate).toLocaleDateString("en-IN", { day: 'numeric', month: 'short', year: 'numeric' }) : 'No date'}
                    </div>
                    <div className="flex items-center gap-1.5 capitalize">
                      <span className={cn("w-1.5 h-1.5 rounded-full", goal.status === 'Active' ? "bg-emerald-500" : "bg-amber-500")} />
                      {goal.status}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>

        {goals?.length === 0 && (
          <div className="col-span-full py-20 text-center space-y-4 bg-muted/20 rounded-3xl border-2 border-dashed border-border/60">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <Trophy className="w-10 h-10 text-primary opacity-50" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold">No goals yet</h3>
              <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                Start by defining your primary objective. What do you want to achieve this year?
              </p>
            </div>
            <Button onClick={() => setShowGoalDialog(true)} className="rounded-full px-8">
              <Plus className="w-4 h-4 mr-2" />
              Create your first goal
            </Button>
          </div>
        )}
      </div>

      {/* New Goal Dialog */}
      <Dialog open={showGoalDialog} onOpenChange={setShowGoalDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create New Goal</DialogTitle>
            <DialogDescription>Define a major milestone for your journey.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Goal Title</label>
              <Input
                placeholder="e.g. Clear IBPS PO Exam"
                value={goalForm.title}
                onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Category</label>
                <Select value={goalForm.category} onValueChange={(v: GoalCategory) => setGoalForm({ ...goalForm, category: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Exam">Exam</SelectItem>
                    <SelectItem value="Career">Career</SelectItem>
                    <SelectItem value="Personal">Personal</SelectItem>
                    <SelectItem value="Custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Priority</label>
                <Select value={goalForm.priority} onValueChange={(v: GoalPriority) => setGoalForm({ ...goalForm, priority: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="Low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Target Date (Optional)</label>
              <Input
                type="date"
                value={goalForm.targetDate}
                onChange={(e) => setGoalForm({ ...goalForm, targetDate: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Motivation ("The Why")</label>
              <Input
                placeholder="What drives you to achieve this?"
                value={goalForm.motivation}
                onChange={(e) => setGoalForm({ ...goalForm, motivation: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Description</label>
              <Textarea
                placeholder="Any additional details..."
                value={goalForm.description}
                onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGoalDialog(false)}>Cancel</Button>
            <Button onClick={handleCreateGoal} disabled={!goalForm.title || createGoal.isPending}>
              Create Goal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Milestone Dialog */}
      <Dialog open={showMilestoneDialog} onOpenChange={setShowMilestoneDialog}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Add Milestone</DialogTitle>
            <DialogDescription>Break down your goal into smaller, measurable steps.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Milestone Title</label>
              <Input
                placeholder="e.g. Study 12 hours daily"
                value={milestoneForm.title}
                onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Type</label>
              <Select
                value={milestoneForm.type}
                onValueChange={(v: MilestoneType) => {
                  let unit = "";
                  switch(v) {
                    case "StudyHours": unit = "Hours/Day"; break;
                    case "WeeklyStudy": unit = "Hours/Week"; break;
                    case "MockScore": unit = "Marks"; break;
                    case "Accuracy": unit = " %"; break;
                    case "MocksAttempted": unit = "Count"; break;
                  }
                  setMilestoneForm({ ...milestoneForm, type: v, unit });
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="StudyHours">Daily Study Hours</SelectItem>
                  <SelectItem value="WeeklyStudy">Weekly Study Hours</SelectItem>
                  <SelectItem value="MockScore">Target Mock Score</SelectItem>
                  <SelectItem value="Accuracy">Target Accuracy (%)</SelectItem>
                  <SelectItem value="MocksAttempted">Mocks to Attempt</SelectItem>
                  <SelectItem value="Other">Other (Custom)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Target Value</label>
                <Input
                  type="number"
                  value={milestoneForm.targetValue}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, targetValue: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Unit</label>
                <Input
                  placeholder="e.g. Hours, Marks"
                  value={milestoneForm.unit}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, unit: e.target.value })}
                />
              </div>
            </div>
            {milestoneForm.type !== 'Other' && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg flex gap-3">
                <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                  This milestone will be tracked automatically based on your study sessions and mock results.
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMilestoneDialog(false)}>Cancel</Button>
            <Button onClick={handleAddMilestone} disabled={!milestoneForm.title || addMilestone.isPending}>
              Add Milestone
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
