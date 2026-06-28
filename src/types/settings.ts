export interface StrengthMapInput {
  entries: StrengthEntryUpdate[];
}

export interface StrengthEntry {
  id: number;
  topic: string;
  subject: StrengthEntrySubject;
  level: StrengthEntryLevel;
  exam: StrengthEntryExam;
}

export interface StrengthEntryUpdate {
  topic: string;
  subject: StrengthEntryUpdateSubject;
  level: StrengthEntryUpdateLevel;
  exam: StrengthEntryUpdateExam;
}

export type StrengthEntrySubject = "reasoning" | "quant" | "english" | "general_awareness";
export type StrengthEntryLevel = "strong" | "average" | "weak" | "needs_revision";
export type StrengthEntryExam = "prelims" | "mains";

export type StrengthEntryUpdateSubject = StrengthEntrySubject;
export type StrengthEntryUpdateLevel = StrengthEntryLevel;
export type StrengthEntryUpdateExam = StrengthEntryExam;