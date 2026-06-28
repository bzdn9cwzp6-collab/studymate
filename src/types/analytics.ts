export interface WeeklyReport {
  id: number;
  weekLabel: string;
  submittedAt: string;
  selfRating?: number | null;
  totalHours?: number | null;
  mocksAttempted?: number | null;
  notes?: string | null;
}

export interface DeleteResult {
  success: boolean;
}
