export interface MockSectionDetail {
  subject: string;
  totalMarks: number;
  correctAnswers: number;
  wrongAnswers: number;
  skippedQuestions: number;
}

export type MockScoreMockType = "full_mock" | "sectional";
export type MockScoreTestType = "prelims" | "mains";
export type MockScoreInputMockType = typeof MockScoreInputMockType[keyof typeof MockScoreInputMockType];
export type MockScoreInputTestType = typeof MockScoreInputTestType[keyof typeof MockScoreInputTestType];

export const MockScoreMockType = {
  full_mock: 'full_mock',
  sectional: 'sectional',
} as const;

export const MockScoreTestType = {
  prelims: 'prelims',
  mains: 'mains',
} as const;

export const MockScoreInputMockType = {
  full_mock: 'full_mock',
  sectional: 'sectional',
} as const;

export const MockScoreInputTestType = {
  prelims: 'prelims',
  mains: 'mains',
} as const;

export interface MockScore {
  id: number;
  title: string;
  date: string;
  mockType: MockScoreMockType;
  testType?: MockScoreTestType;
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
  mockType: MockScoreMockType;
  testType?: MockScoreTestType;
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