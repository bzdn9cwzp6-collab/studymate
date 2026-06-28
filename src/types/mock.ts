export interface MockSectionDetail {
  subject: string;
  totalMarks: number;
  correctAnswers: number;
  wrongAnswers: number;
  skippedQuestions: number;
}

export interface MockScore {
  id: number;
  title: string;
  date: string;
  mockType: "full_mock" | "sectional";
  testType?: "prelims" | "mains";
  totalMarks: number;
  attemptedQuestions: number;
  wrongAnswers: number;
  correctAnswers: number;
  score: number;
  accuracy?: number | null;
  totalQuestions?: number | null;
  weak?: string | null;
  mistake?: string | null;
  improve?: string | null;
  subject?: string | null;
  sectionDetails?: MockSectionDetail[] | null;
}

export interface MockScoreInput {
  title: string;
  date: string;
  mockType: "full_mock" | "sectional";
  testType?: "prelims" | "mains";
  totalMarks: number;
  attemptedQuestions: number;
  wrongAnswers: number;
  correctAnswers: number;
  score: number;
  accuracy?: number;
  weak?: string;
  mistake?: string;
  improve?: string;
  subject?: string;
  sectionDetails?: MockSectionDetail[];
}