import { useMemo, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useGetStrengthMap, getGetStrengthMapQueryKey, useUpdateStrengthMap } from "@/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Target, TrendingUp, AlertCircle, CheckCircle2 } from "lucide-react";
import { STRENGTH_LEVELS, STRENGTH_LEVEL_CYCLE, type StrengthLevel } from "@/lib/constants";
import { HeroStrip } from "@/components/ui/premium-components";

type Level = StrengthLevel;
type Exam = "prelims" | "mains";

const SUBJECT_CONFIG = [
  { key: "reasoning",         label: "Reasoning",         dot: "bg-blue-500" },
  { key: "quant",             label: "Quant Aptitude",    dot: "bg-purple-500" },
  { key: "english",           label: "English",           dot: "bg-green-500" },
  { key: "general_awareness", label: "General Awareness", dot: "bg-amber-500" },
] as const;

type SubjectKey = typeof SUBJECT_CONFIG[number]["key"];

function levelScore(level: Level) {
  return level === "strong" ? 4 : level === "average" ? 3 : level === "needs_revision" ? 2 : 1;
}

function LevelPill({ level, onClick }: { level: Level; onClick: () => void }) {
  const cfg = STRENGTH_LEVELS[level];
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all hover:scale-[1.03] active:scale-[0.98]",
        cfg.color
      )}
      title={`Current: ${cfg.label}. Click to cycle.`}
    >
      {cfg.label}
    </button>
  );
}

function SubjectLegend() {
  return (
    <div className="flex flex-wrap gap-3">
      {Object.entries(STRENGTH_LEVELS).map(([key, cfg]) => (
        <div key={key} className="flex items-center gap-2 rounded-full border border-border/60 bg-background px-3 py-1.5">
          <div className={`w-2.5 h-2.5 rounded-full ${cfg.dot}`} />
          <span className="text-[12px] font-medium text-muted-foreground">{cfg.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function StrengthMap() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [exam, setExam] = useState<Exam>("prelims");
  const { data: strengths, isLoading } = useGetStrengthMap(
    { exam },
    { query: { queryKey: [...getGetStrengthMapQueryKey(), exam] } }
  );
  const updateMap = useUpdateStrengthMap();

  const handleLevelChange = (topic: string, subject: SubjectKey, currentLevel: Level) => {
    const nextIndex = (STRENGTH_LEVEL_CYCLE.indexOf(currentLevel) + 1) % STRENGTH_LEVEL_CYCLE.length;
    const nextLevel = STRENGTH_LEVEL_CYCLE[nextIndex];
    updateMap.mutate(
      { data: { entries: [{ topic, subject, level: nextLevel, exam }] } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetStrengthMapQueryKey() });
          const nextCfg = STRENGTH_LEVELS[nextLevel];
          // toast({
          //   title: "✓ Level Updated",
          //   description: `"${topic}" is now ${nextCfg.label}.`,
          // });
        },
        onError: () => {
          toast({
            title: "✗ Error",
            description: "Failed to update strength level. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const subjectSummaries = useMemo(() => {
    const entries = strengths ?? [];
    return SUBJECT_CONFIG.map((subject) => {
      const subjectEntries = entries.filter((entry) => entry.subject === subject.key);
      if (!subjectEntries.length) {
        return { ...subject, score: 0, strong: 0, attention: 0, total: 0 };
      }
      const score = Math.round((subjectEntries.reduce((sum, entry) => sum + levelScore(entry.level as Level), 0) / (subjectEntries.length * 4)) * 100);
      return {
        ...subject,
        score,
        strong: subjectEntries.filter((entry) => entry.level === "strong").length,
        attention: subjectEntries.filter((entry) => entry.level === "weak" || entry.level === "needs_revision").length,
        total: subjectEntries.length,
      };
    });
  }, [strengths]);

  const attentionTopics = useMemo(() => {
    return (strengths ?? [])
      .filter((entry) => entry.level === "weak" || entry.level === "needs_revision")
      .map((entry) => `${entry.topic} (${entry.subject.replace("_", " ")})`);
  }, [strengths]);

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-4">
          <Skeleton className="h-8 w-56" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Skeleton className="h-40 lg:col-span-2" />
            <Skeleton className="h-40" />
          </div>
          <Skeleton className="h-96" />
        </div>
      </AppLayout>
    );
  }

  const getSubjectEntries = (subjectKey: SubjectKey) =>
    (strengths ?? []).filter((e) => e.subject === subjectKey);

  const averageMastery = subjectSummaries.length
    ? Math.round(subjectSummaries.reduce((sum, item) => sum + item.score, 0) / subjectSummaries.length)
    : 0;
  const totalTopics = subjectSummaries.reduce((sum, item) => sum + item.total, 0);
  const strongTopics = subjectSummaries.reduce((sum, item) => sum + item.strong, 0);
  const attentionCount = subjectSummaries.reduce((sum, item) => sum + item.attention, 0);

  return (
    <AppLayout>
      <div className="space-y-6">
        <HeroStrip
          icon={<Target className="w-6 h-6" />}
          title="Strength Map"
          subtitle="Topic mastery map"
          actions={
            <div className="flex gap-1 bg-muted/60 p-1 rounded-2xl border border-border shrink-0">
              {(["prelims", "mains"] as Exam[]).map((examKey) => (
                <button
                  key={examKey}
                  type="button"
                  onClick={() => setExam(examKey)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-[13px] font-bold transition-all capitalize",
                    exam === examKey ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {examKey}
                </button>
              ))}
            </div>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2 border-border/70 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Overall Mastery</p>
                  <p className="text-3xl font-black mt-1">{averageMastery > 0 ? `${averageMastery}%` : "—"}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-primary" />
              </div>
              <Progress value={averageMastery} className="h-3" />
              <div className="grid grid-cols-3 gap-3 mt-5">
                <div className="rounded-2xl bg-muted/30 dark:bg-muted/20 p-3">
                  <p className="text-lg font-black">{totalTopics}</p>
                  <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wide">Topics</p>
                </div>
                <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800/50 p-3">
                  <p className="text-lg font-black text-emerald-700 dark:text-emerald-400">{strongTopics}</p>
                  <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80 font-semibold uppercase tracking-wide">Strong</p>
                </div>
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-800/50 p-3">
                  <p className="text-lg font-black text-amber-700 dark:text-amber-400">{attentionCount}</p>
                  <p className="text-[10px] text-amber-700/80 dark:text-amber-400/80 font-semibold uppercase tracking-wide">Attention</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold">Next Focus</CardTitle>
            </CardHeader>
            <CardContent className="max-h-50 overflow-y-auto">
              {attentionTopics.length === 0 ? (
                <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800/50 p-4">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mb-2" />
                  <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">No weak topics flagged</p>
                  <p className="text-[12px] text-emerald-700 dark:text-emerald-400 mt-1">Keep strong topics warm with light revision.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {attentionTopics.map((topic) => (
                    <div key={topic} className="flex items-start gap-2 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-800/50 p-3">
                      <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                      <p className="text-[12px] font-medium text-amber-900 dark:text-amber-300">{topic}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex items-center justify-between gap-4 flex-wrap">
          <SubjectLegend />
          <p className="text-[11px] font-medium text-muted-foreground">Click a level pill to cycle: Strong → Average → Needs Revision → Weak</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {SUBJECT_CONFIG.filter((subj) => exam === "mains" || subj.key !== "general_awareness").map((subj) => {
            const entries = getSubjectEntries(subj.key);
            const summary = subjectSummaries.find((item) => item.key === subj.key);
            return (
              <Card key={subj.key} className="border-border/70 shadow-sm overflow-hidden">
                <CardHeader className="pb-3 border-b border-border/50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full ${subj.dot}`} />
                      <CardTitle className="text-sm font-bold">{subj.label}</CardTitle>
                    </div>
                    <Badge variant="outline" className="rounded-full text-[10px]">
                      {summary?.score ?? 0}%
                    </Badge>
                  </div>
                  <div className="mt-3">
                    <Progress value={summary?.score ?? 0} className="h-2" />
                  </div>
                </CardHeader>
                <CardContent className="divide-y divide-border/50">
                  {entries.length === 0 ? (
                    <p className="text-[12px] text-muted-foreground py-5 text-center">No topics yet</p>
                  ) : (
                    entries.map((entry) => {
                      const level = entry.level as Level;
                      const cfg = STRENGTH_LEVELS[level] ?? STRENGTH_LEVELS.average;
                      return (
                        <div key={entry.id} className="flex items-center justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-foreground truncate">{entry.topic}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">Click the pill to update mastery</p>
                          </div>
                          <LevelPill
                            level={level}
                            onClick={() => handleLevelChange(entry.topic, subj.key, level)}
                          />
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
