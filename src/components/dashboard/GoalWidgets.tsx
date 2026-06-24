import React from "react";
import {
  useGetGoals,
  useGetWeeklyGoalSummary,
  useGetDailyMission,
  useGetStats,
  type Goal,
  type WeeklyGoalSummary,
} from "@/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Trophy,
  Target,
  Calendar,
  Zap,
  Star,
  ArrowRight,
  TrendingUp,
  Award,
  Clock,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { cn, todayISO } from "@/lib/utils";
import { Link } from "wouter";
import { motion } from "framer-motion";

export function GoalWidgets() {
  const { data: goals } = useGetGoals();
  const { data: summary } = useGetWeeklyGoalSummary();
  const today = todayISO();
  const { data: mission } = useGetDailyMission();
  const { data: stats } = useGetStats();

  const mainGoal = goals?.find(g => g.priority === 'High' && g.status === 'Active') || goals?.[0];

  if (!goals || goals.length === 0) {
    return (
      <Card className="bg-gradient-to-br from-primary/5 to-background border-dashed border-2">
        <CardContent className="p-8 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
            <Target className="w-8 h-8 text-primary opacity-40" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold">No Goals Defined</h3>
            <p className="text-sm text-muted-foreground">Set your long-term goals to track progress and stay motivated.</p>
          </div>
          <Link href="/planner">
            <Button size="sm" className="rounded-full">Set Goals Now</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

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

  const getDaysRemaining = (targetDate: string | null | undefined) => {
    if (!targetDate) return null;
    const diff = new Date(targetDate).getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days > 0 ? days : 0;
  };

  const daysRemaining = mainGoal ? getDaysRemaining(mainGoal.targetDate) : null;
  const progress = mainGoal ? getOverallProgress(mainGoal) : 0;

  // Find specific milestones for today
  const dailyStudyGoal = goals.flatMap(g => g.milestones).find(m => m.type === 'StudyHours');
  const mockGoal = goals.flatMap(g => g.milestones).find(m => m.type === 'MockScore');

  return (
    <div className="space-y-6">
      {/* Main Goal Highlight */}
      {mainGoal && (
        <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/10 via-background to-background relative group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Trophy className="w-24 h-24 text-primary" />
          </div>
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
              <Badge className="bg-primary text-primary-foreground font-bold uppercase tracking-wider text-[10px]">
                Main Focus
              </Badge>
              {daysRemaining !== null && (
                <div className="text-[11px] font-black text-primary uppercase">
                  {daysRemaining} Days Left
                </div>
              )}
            </div>
            <CardTitle className="text-2xl font-black mt-2">{mainGoal.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {mainGoal.motivation && (
              <p className="text-sm italic text-muted-foreground line-clamp-2">
                "{mainGoal.motivation}"
              </p>
            )}
            
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span>Journey Progress</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2.5" />
            </div>

            <div className="flex items-center gap-4 pt-2">
              <div className="flex -space-x-2">
                {mainGoal.milestones.slice(0, 3).map((m, i) => (
                  <div key={i} className={cn(
                    "w-8 h-8 rounded-full border-2 border-background flex items-center justify-center text-[10px] font-bold",
                    m.completed ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"
                  )}>
                    {m.completed ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                  </div>
                ))}
                {mainGoal.milestones.length > 3 && (
                  <div className="w-8 h-8 rounded-full border-2 border-background bg-muted text-muted-foreground flex items-center justify-center text-[10px] font-bold">
                    +{mainGoal.milestones.length - 3}
                  </div>
                )}
              </div>
              <span className="text-[11px] font-medium text-muted-foreground">
                {mainGoal.milestones.filter(m => m.completed).length} of {mainGoal.milestones.length} milestones reached
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Progress Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Daily Study Progress */}
        {dailyStudyGoal && (
          <Card className="bg-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6 text-orange-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-end mb-1">
                  <span className="text-xs font-bold text-muted-foreground uppercase">Today's Study</span>
                  <span className="text-xs font-black">{dailyStudyGoal.currentProgress} / {dailyStudyGoal.targetValue}h</span>
                </div>
                <Progress value={(dailyStudyGoal.currentProgress / dailyStudyGoal.targetValue) * 100} className="h-1.5" />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Mock Goal Progress */}
        {mockGoal && (
          <Card className="bg-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-950/30 flex items-center justify-center shrink-0">
                <TrendingUp className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-end mb-1">
                  <span className="text-xs font-bold text-muted-foreground uppercase">Target Score</span>
                  <span className="text-xs font-black">{mockGoal.currentProgress} / {mockGoal.targetValue}</span>
                </div>
                <Progress value={(mockGoal.currentProgress / mockGoal.targetValue) * 100} className="h-1.5" />
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Motivational Widget */}
      <div className="p-5 bg-gradient-to-r from-primary to-primary/80 rounded-2xl text-primary-foreground shadow-lg shadow-primary/20 relative overflow-hidden">
        <Sparkles className="absolute -bottom-2 -right-2 w-20 h-20 opacity-20 rotate-12" />
        <div className="flex items-center gap-4 relative">
          <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-sm">
              {progress >= 100 ? "Goal Achieved!" : "Keep Pushing!"}
            </h4>
            <p className="text-xs opacity-90 leading-relaxed max-w-[200px]">
              {progress >= 100 
                ? "Incredible work! You've reached your target." 
                : daysRemaining !== null 
                  ? `Only ${daysRemaining} days left until your target date. Every hour counts!`
                  : "Consistency is key. You're making progress every day."}
            </p>
          </div>
        </div>
      </div>

      {/* Weekly Summary (if Sunday/Monday) */}
      {summary && (
        <Card className="border-emerald-200 bg-emerald-50/30 dark:bg-emerald-950/10">
          <CardHeader className="py-3 px-4 flex flex-row items-center justify-between border-b border-emerald-100 dark:border-emerald-900/50">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-emerald-600 fill-emerald-600" />
              <CardTitle className="text-xs font-black uppercase tracking-wider text-emerald-700">Weekly Achievement</CardTitle>
            </div>
            <span className="text-[10px] font-bold text-emerald-600/70">WEEELY SUMMARY</span>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Total Study</p>
                  <p className="text-lg font-black">{summary.totalHours}h</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Best Mock</p>
                  <p className="text-lg font-black">{summary.bestMockScore}</p>
                </div>
             </div>
             
             {summary.goalsAchieved.length > 0 && (
               <div className="space-y-2">
                 <p className="text-[10px] font-bold text-muted-foreground uppercase">Achievements</p>
                 <div className="flex flex-wrap gap-2">
                    {summary.goalsAchieved.slice(0, 2).map((ach: string, i: number) => (
                      <Badge key={i} variant="secondary" className="bg-emerald-100 text-emerald-700 border-emerald-200 text-[10px]">
                        {ach}
                      </Badge>
                    ))}
                    {summary.goalsAchieved.length > 2 && <span className="text-[10px] font-bold text-muted-foreground">+{summary.goalsAchieved.length - 2} more</span>}
                 </div>
               </div>
             )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
