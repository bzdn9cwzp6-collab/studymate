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

export type StrengthEntrySubject = typeof StrengthEntrySubject[keyof typeof StrengthEntrySubject];
export const StrengthEntrySubject = {
  reasoning: 'reasoning',
  quant: 'quant',
  english: 'english',
  general_awareness: 'general_awareness',
} as const;

export type StrengthEntryLevel = typeof StrengthEntryLevel[keyof typeof StrengthEntryLevel];
export const StrengthEntryLevel = {
  strong: 'strong',
  average: 'average',
  weak: 'weak',
  needs_revision: 'needs_revision',
} as const;

export type StrengthEntryExam = typeof StrengthEntryExam[keyof typeof StrengthEntryExam];
export const StrengthEntryExam = {
  prelims: 'prelims',
  mains: 'mains',
} as const;

export type StrengthEntryUpdateSubject = typeof StrengthEntryUpdateSubject[keyof typeof StrengthEntryUpdateSubject];
export const StrengthEntryUpdateSubject = {
  reasoning: 'reasoning',
  quant: 'quant',
  english: 'english',
  general_awareness: 'general_awareness',
} as const;

export type StrengthEntryUpdateLevel = typeof StrengthEntryUpdateLevel[keyof typeof StrengthEntryUpdateLevel];
export const StrengthEntryUpdateLevel = {
  strong: 'strong',
  average: 'average',
  weak: 'weak',
  needs_revision: 'needs_revision',
} as const;

export type StrengthEntryUpdateExam = typeof StrengthEntryUpdateExam[keyof typeof StrengthEntryUpdateExam];
export const StrengthEntryUpdateExam = {
  prelims: 'prelims',
  mains: 'mains',
} as const;
