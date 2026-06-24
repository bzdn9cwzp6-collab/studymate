import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  useGetMocks, getGetMocksQueryKey, useCreateMock, useUpdateMock, useDeleteMock,
  type MockScore,
} from "@/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Award, Target, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { MOCK_TYPES, EXAM_TYPES, BACKLOG_SUBJECT_OPTIONS } from "@/lib/constants";
import { HeroStrip } from "@/components/ui/premium-components";

function getSubjectLabel(subjectValue: string | undefined): string {
  if (!subjectValue) return "—";
  const option = BACKLOG_SUBJECT_OPTIONS.find((o) => o.value === subjectValue);
  return option?.label ?? subjectValue;
}

type MockType = typeof MOCK_TYPES[number]["value"];

type TestType = typeof EXAM_TYPES[number]["value"];

// Subject options for full mock (excluding mock test option)
const FULL_MOCK_SUBJECT_OPTIONS = BACKLOG_SUBJECT_OPTIONS.filter(
  (s) => s.value !== "mock"
);

type SectionDetail = {
  subject: string;
  totalMarks: number;
  correctAnswers: number;
  wrongAnswers: number;
  skippedQuestions: number;
};

type MockForm = {
  title: string;
  date: string;
  mockType: MockType;
  testType: TestType;
  subject: string;
  weak: string;
  mistake: string;
  improve: string;
  sectionDetails: SectionDetail[];
};

function createSectionDetail(subject = "reasoning"): SectionDetail {
  return {
    subject,
    totalMarks: 0,
    correctAnswers: 0,
    wrongAnswers: 0,
    skippedQuestions: 0,
  };
}

function createDefaultForm(): MockForm {
  return {
    title: "",
    date: new Date().toISOString().split("T")[0],
    mockType: "full_mock",
    testType: "prelims",
    subject: "reasoning",
    weak: "",
    mistake: "",
    improve: "",
    sectionDetails: [createSectionDetail()],
  };
}

function getMockSectionDetails(m: MockScore): SectionDetail[] {
  const sectionDetails = (m.sectionDetails ?? []).map((d) => ({
    subject: d.subject,
    totalMarks: d.totalMarks,
    correctAnswers: d.correctAnswers,
    wrongAnswers: d.wrongAnswers,
    skippedQuestions: d.skippedQuestions,
  }));

  if (sectionDetails.some((d) => (
    d.totalMarks > 0 || d.correctAnswers > 0 || d.wrongAnswers > 0 || d.skippedQuestions > 0
  ))) {
    return sectionDetails;
  }

  const totalMarks = m.totalMarks ?? m.totalQuestions ?? 0;
  const attemptedQuestions = m.attemptedQuestions ?? totalMarks;
  const wrongAnswers = m.wrongAnswers ?? 0;
  const correctAnswers = m.correctAnswers ?? Math.max(0, attemptedQuestions - wrongAnswers);
  const skippedQuestions = Math.max(0, attemptedQuestions - correctAnswers - wrongAnswers);

  return [{
    subject: m.subject ?? sectionDetails[0]?.subject ?? "reasoning",
    totalMarks,
    correctAnswers,
    wrongAnswers,
    skippedQuestions,
  }];
}

function mockToForm(m: MockScore): MockForm {
  const sectionDetails = getMockSectionDetails(m);
  return {
    title: m.title,
    date: m.date,
    mockType: m.mockType,
    testType: m.testType ?? "prelims",
    subject: m.subject ?? sectionDetails[0]?.subject ?? "reasoning",
    weak: m.weak ?? "",
    mistake: m.mistake ?? "",
    improve: m.improve ?? "",
    sectionDetails,
  };
}

function normalizeSectionDetail(detail: SectionDetail): SectionDetail {
  return {
    subject: detail.subject || "reasoning",
    totalMarks: Math.max(0, Number(detail.totalMarks) || 0),
    correctAnswers: Math.max(0, Number(detail.correctAnswers) || 0),
    wrongAnswers: Math.max(0, Number(detail.wrongAnswers) || 0),
    skippedQuestions: Math.max(0, Number(detail.skippedQuestions) || 0),
  };
}

function mockTypeBadge(mockType: MockType) {
  if (mockType === "full_mock") return "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/50";
  return "bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800/50";
}

function testTypeBadge(testType: TestType) {
  if (testType === "prelims") return "bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-800/50";
  return "bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 border-teal-200 dark:border-teal-800/50";
}

export default function Mocks() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: mocks, isLoading } = useGetMocks({ query: { queryKey: getGetMocksQueryKey() } });
  const createMock = useCreateMock();
  const updateMock = useUpdateMock();
  const deleteMock = useDeleteMock();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [form, setForm] = useState<MockForm>(createDefaultForm());

  const allMocks = mocks ?? [];
  const fullMocks = allMocks.filter((m) => m.mockType === "full_mock");

  const totalMocks = allMocks.length;
  const avgScore = totalMocks > 0
    ? Math.round((allMocks.reduce((sum, m) => sum + m.score, 0) / totalMocks) * 10) / 10
    : null;
  const avgAccuracy = totalMocks > 0
    ? Math.round((allMocks.reduce((sum, m) => {
        const attempted = m.attemptedQuestions ?? m.totalMarks ?? 0;
        const correct = m.correctAnswers ?? Math.max(0, attempted - (m.wrongAnswers ?? 0));
        return sum + (attempted > 0 ? (correct / attempted) * 100 : 0);
      }, 0) / totalMocks) * 10) / 10
    : null;

  const handleSectionChange = (index: number, field: keyof SectionDetail, value: string) => {
    setForm((p) => {
      const current = p.sectionDetails[index];
      if (!current) return p;
      const details = [...p.sectionDetails];
      details[index] = field === "subject"
        ? { ...current, subject: value }
        : { ...current, [field]: Math.max(0, Number(value) || 0) };
      return { ...p, sectionDetails: details };
    });
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm(createDefaultForm());
    setDialogOpen(true);
  };

  const handleOpenEdit = (m: MockScore) => {
    setEditingId(m.id);
    setForm(mockToForm(m));
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!form.title.trim() || !form.date) {
      toast({
        title: "⚠ Incomplete Form",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    const sectionDetails = form.sectionDetails.map(normalizeSectionDetail);
    const aggregateTotalMarks = sectionDetails.reduce((sum, d) => sum + d.totalMarks, 0);
    const aggregateCorrect = sectionDetails.reduce((sum, d) => sum + d.correctAnswers, 0);
    const aggregateWrong = sectionDetails.reduce((sum, d) => sum + d.wrongAnswers, 0);
    const aggregateAttempted = aggregateCorrect + aggregateWrong;
    const aggregateScore = Number((aggregateCorrect - aggregateWrong * 0.25).toFixed(2));

    const payload = {
      title: form.title.trim(),
      date: form.date,
      mockType: form.mockType,
      testType: form.testType,
      totalMarks: aggregateTotalMarks,
      attemptedQuestions: aggregateAttempted,
      wrongAnswers: aggregateWrong,
      correctAnswers: aggregateCorrect,
      score: aggregateScore,
      weak: form.weak || undefined,
      mistake: form.mistake || undefined,
      improve: form.improve || undefined,
      subject: form.mockType === "sectional" ? form.subject || undefined : undefined,
      sectionDetails,
    };

    if (editingId) {
      updateMock.mutate(
        { id: editingId, data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetMocksQueryKey() });
            setDialogOpen(false);
            setEditingId(null);
            setForm(createDefaultForm());
            toast({
              title: "✓ Mock Updated",
              description: `"${form.title}" has been updated successfully.`,
            });
          },
          onError: () => {
            toast({
              title: "✗ Error",
              description: "Failed to update mock. Please try again.",
              variant: "destructive",
            });
          },
        }
      );
    } else {
      createMock.mutate(
        { data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetMocksQueryKey() });
            setDialogOpen(false);
            setForm(createDefaultForm());
            toast({
              title: "✓ Mock Saved",
              description: `"${form.title}" has been added successfully.`,
            });
          },
          onError: () => {
            toast({
              title: "✗ Error",
              description: "Failed to save mock. Please try again.",
              variant: "destructive",
            });
          },
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    deleteMock.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMocksQueryKey() });
          setDeleteConfirmId(null);
          toast({
            title: "✓ Mock Deleted",
            description: "The mock record has been removed.",
          });
        },
        onError: () => {
          toast({
            title: "✗ Error",
            description: "Failed to delete mock. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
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
        <HeroStrip
          icon={<BarChart3 className="w-6 h-6" />}
          title="Mocks"
          subtitle="Track and analyze your mock test performance"
          actions={
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-2 shadow-sm" onClick={handleOpenCreate}>
                  <Plus className="w-3.5 h-3.5" /> Add Mock
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader className="pb-4 border-b border-border/50">
                  <DialogTitle className="text-xl font-bold tracking-tight">{editingId ? "Edit Mock Score" : "Add Mock Score"}</DialogTitle>
                  <DialogDescription className="text-muted-foreground text-sm mt-1">Track your mock test performance with detailed analytics</DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-foreground/80 uppercase tracking-wider">Title</label>
                      <Input
                        value={form.title}
                        onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="e.g. Weekly Full Mock #1"
                        className="h-10 bg-background border-border/60 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-foreground/80 uppercase tracking-wider">Date</label>
                      <Input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="h-10 bg-background border-border/60 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all" />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-foreground/80 uppercase tracking-wider">Mock Type</label>
                      <Select value={form.mockType} onValueChange={(v) => setForm((p) => ({ ...p, mockType: v as MockType }))}>
                        <SelectTrigger className="w-40 h-9 bg-background border-border/60">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="full_mock">Full Mock</SelectItem>
                          <SelectItem value="sectional">Sectional Mock</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-foreground/80 uppercase tracking-wider">Test Type</label>
                      <Select value={form.testType} onValueChange={(v) => setForm((p) => ({ ...p, testType: v as TestType }))}>
                        <SelectTrigger className="w-40 h-9 bg-background border-border/60">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {EXAM_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    {form.mockType === "sectional" && (
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-foreground/80 uppercase tracking-wider">Subject</label>
                        <Select value={form.sectionDetails[0]?.subject || form.subject || "reasoning"} onValueChange={(v) => setForm((p) => ({ ...p, subject: v, sectionDetails: [{ ...(p.sectionDetails[0] ?? createSectionDetail(v)), subject: v }] }))}>
                          <SelectTrigger className="w-44 h-9 bg-background border-border/60">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {FULL_MOCK_SUBJECT_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>

                  <div className="bg-muted/20 rounded-xl border border-border/50 p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-semibold text-foreground">Score Breakdown</h3>
                      <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider bg-muted/50 px-2 py-1 rounded-full">Performance</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Total Marks</label>
                        <Input type="number" min={0} value={form.sectionDetails[0]?.totalMarks ?? 0} onChange={(e) => handleSectionChange(0, "totalMarks", e.target.value)} className="h-9 bg-background border-border/60 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all text-center font-medium" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider">Correct (+1)</label>
                        <Input type="number" min={0} value={form.sectionDetails[0]?.correctAnswers ?? 0} onChange={(e) => handleSectionChange(0, "correctAnswers", e.target.value)} className="h-9 bg-background border-emerald-50/50 border-emerald-200/50 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all text-center font-medium text-emerald-700" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold text-red-600 uppercase tracking-wider">Wrong (-0.25)</label>
                        <Input type="number" min={0} value={form.sectionDetails[0]?.wrongAnswers ?? 0} onChange={(e) => handleSectionChange(0, "wrongAnswers", e.target.value)} className="h-9 bg-background border-red-50/50 border-red-200/50 focus:border-red-400 focus:ring-2 focus:ring-red-100 transition-all text-center font-medium text-red-700" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Skipped</label>
                        <Input type="number" min={0} value={form.sectionDetails[0]?.skippedQuestions ?? 0} onChange={(e) => handleSectionChange(0, "skippedQuestions", e.target.value)} className="h-9 bg-background border-border/60 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all text-center font-medium" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Weak Area</label>
                      <Input value={form.weak} onChange={(e) => setForm((p) => ({ ...p, weak: e.target.value }))} placeholder="e.g. Puzzles" className="h-9 bg-background border-border/60 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Mistake Reason</label>
                      <Input value={form.mistake} onChange={(e) => setForm((p) => ({ ...p, mistake: e.target.value }))} placeholder="e.g. Silly calculation" className="h-9 bg-background border-border/60 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Improve</label>
                      <Input value={form.improve} onChange={(e) => setForm((p) => ({ ...p, improve: e.target.value }))} placeholder="e.g. Practice DI daily" className="h-9 bg-background border-border/60 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all" />
                    </div>
                  </div>
                </div>

                <DialogFooter className="pt-4 border-t border-border/50 gap-2">
                  <Button variant="ghost" onClick={() => setDialogOpen(false)} className="h-9 px-4 text-sm font-medium">Cancel</Button>
                  <Button onClick={handleSubmit} disabled={!form.title.trim() || !form.date} className="h-9 px-6 text-sm font-semibold shadow-sm">{editingId ? "Update Mock" : "Save Mock"}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          }
        />

        {totalMocks === 0 ? (
          <Card className="border-dashed border-2">
            <CardContent className="p-12 text-center">
              <div className="w-14 h-14 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                <Award className="w-6 h-6 text-muted-foreground/60" />
              </div>
              <p className="text-sm font-semibold text-foreground">No mocks logged yet</p>
              <p className="text-[11px] text-muted-foreground mt-1">Add your first mock test to start tracking performance</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-border/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Award className="w-4 h-4 text-amber-500" />
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase">Total Mocks</span>
                  </div>
                  <p className="text-2xl font-bold">{totalMocks}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">Full: {fullMocks.length} · Sectional: {allMocks.filter((m) => m.mockType === "sectional").length}</p>
                </CardContent>
              </Card>
              <Card className="border-border/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-4 h-4 text-blue-500" />
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase">Avg Score</span>
                  </div>
                  <p className="text-2xl font-bold">{avgScore ?? "—"}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">Avg accuracy: {avgAccuracy ?? 0}%</p>
                </CardContent>
              </Card>
              <Card className="border-border/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <BarChart3 className="w-4 h-4 text-emerald-500" />
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase">Best Score</span>
                  </div>
                  <p className="text-2xl font-bold">{Math.max(...allMocks.map((m) => m.score))}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">Out of {Math.max(...allMocks.map((m) => m.totalMarks))}</p>
                </CardContent>
              </Card>
            </div>

            {/* Mock Records Table */}
            <Card className="border-border/60">
              <CardHeader className="pb-4">
                <CardTitle className="text-sm font-semibold">Mock Records</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                        <th className="pb-3 pr-4 font-medium">Title</th>
                        <th className="pb-3 pr-4 font-medium">Date</th>
                        <th className="pb-3 pr-4 font-medium">Type</th>
                        <th className="pb-3 pr-4 font-medium">Test Type</th>
                        <th className="pb-3 pr-4 font-medium">Subject</th>
                        <th className="pb-3 pr-4 font-medium text-right">Score</th>
                        <th className="pb-3 pr-4 font-medium text-right">Accuracy</th>
                        <th className="pb-3 pr-4 font-medium text-right">Total</th>
                        <th className="pb-3 font-medium text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {allMocks.map((m) => {
                        return (
                          <tr key={m.id} className="group hover:bg-muted/20 transition-colors">
                            <td className="py-3 pr-4 font-medium text-foreground">{m.title}</td>
                            <td className="py-3 pr-4 text-muted-foreground">
                              {new Date(m.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                            </td>
                            <td className="py-3 pr-4">
                              <span className={cn("text-[11px] font-bold px-2.5 py-1 rounded-full border", mockTypeBadge(m.mockType))}>
                                {m.mockType === "full_mock" ? "Full" : "Sectional"}
                              </span>
                            </td>
                            <td className="py-3 pr-4">
                              {m.testType ? (
                                <span className={cn("text-[11px] font-bold px-2.5 py-1 rounded-full border", testTypeBadge(m.testType))}>
                                  {m.testType === "prelims" ? "Prelims" : "Mains"}
                                </span>
                              ) : (
                                <span className="text-[11px] text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="py-3 pr-4 text-muted-foreground text-[12px]">
                              {m.mockType === "sectional" ? getSubjectLabel(m.subject || m.sectionDetails?.[0]?.subject) : "—"}
                            </td>
                            <td className="py-3 pr-4 text-right font-bold">{m.score}</td>
                            <td className="py-3 pr-4 text-right text-muted-foreground">
                              {(() => {
                                const attempted = m.attemptedQuestions ?? m.totalMarks ?? 0;
                                const correct = m.correctAnswers ?? Math.max(0, attempted - (m.wrongAnswers ?? 0));
                                const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
                                return `${accuracy}%`;
                              })()}
                            </td>
                            <td className="py-3 pr-4 text-right text-muted-foreground">{m.totalMarks}</td>
                            <td className="py-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0 opacity-60 group-hover:opacity-100"
                                  onClick={() => handleOpenEdit(m)}
                                >
                                  <Pencil className="w-3.5 h-3.5 text-blue-600" />
                                </Button>
                                <Dialog open={deleteConfirmId === m.id} onOpenChange={(open) => setDeleteConfirmId(open ? m.id : null)}>
                                  <DialogTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-8 w-8 p-0 opacity-60 group-hover:opacity-100"
                                    >
                                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-sm">
                                    <DialogHeader>
                                      <DialogTitle className="text-base">Delete Mock?</DialogTitle>
                                      <DialogDescription className="text-sm">
                                        Are you sure you want to delete this mock? This action cannot be undone.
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
                                        className="bg-destructive hover:bg-destructive/90 text-white"
                                        onClick={() => handleDelete(m.id)}
                                        disabled={deleteMock.isPending}
                                      >
                                        {deleteMock.isPending ? "Deleting..." : "Delete"}
                                      </Button>
                                    </DialogFooter>
                                  </DialogContent>
                                </Dialog>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}