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

export interface Mistake {
  id: number;
  date: string;
  topic: string;
  reason?: string | null;
  approach?: string | null;
}

export interface MistakeInput {
  date: string;
  topic: string;
  reason?: string;
  approach?: string;
}