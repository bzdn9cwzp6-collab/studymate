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
