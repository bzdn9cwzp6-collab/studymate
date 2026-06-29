export interface StudyStats {
  daysSpent: number;
  totalDays: number;
  hoursSpent: number;
  weeklyHours: number;
  fullMocks: number;
  sectionals: number;
  streak: number;
  avgScore?: number | null;
  bestScore?: number | null;
  lowScore?: number | null;
  avgAccuracy?: number | null;
  consistency?: number | null;
  examReadiness?: number | null;
  predictedScore?: number | null;
  accuracy?: number | null;
  weakestSubject?: string | null;
  strongestSubject?: string | null;
}

export interface StudyHistoryPoint {
  date: string;
  submitted: boolean;
  minutes: number;
  level: number;
}

export interface Progress {
  milestoneTarget: number;
  milestoneAchieved: number;
  selfRating: number;
  totalMistakes: number;
  weeklyMockCount?: number;
}

export interface MockChartPoint {
  date: string;
  score: number;
  mockType: string;
  title?: string;
}

export interface WeeklyReport {
  id: number;
  weekLabel: string;
  submittedAt: string;
  selfRating?: number | null;
  totalHours?: number | null;
  mocksAttempted?: number | null;
  notes?: string | null;
}

export interface WeeklyGoalSummary {
  id: number;
  weekStartDate: string;
  weekEndDate: string;
  totalHours: number;
  avgDailyHours: number;
  sessionCount: number;
  mocksAttempted: number;
  bestMockScore: number;
  avgAccuracy: number;
  goalCompletionRate: number;
  goalsAchieved: string[];
  goalsMissed: string[];
  generatedAt: string;
}

export type GetStrengthMapExam = typeof GetStrengthMapExam[keyof typeof GetStrengthMapExam];

export const GetStrengthMapExam = {
  prelims: 'prelims',
  mains: 'mains',
} as const;

export type GetStrengthMapParams = {
  exam?: GetStrengthMapExam;
};

export interface DeleteResult {
  success: boolean;
}

export interface SelfRatingInput {
  rating: number;
}