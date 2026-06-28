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
  mockType: MockScoreInputMockType;
  testType?: MockScoreInputTestType;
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

export interface MockChartPoint {
  date: string;
  score: number;
  mockType: string;
  title?: string;
}

export type MockScoreMockType = typeof MockScoreMockType[keyof typeof MockScoreMockType];
export const MockScoreMockType = {
  full_mock: 'full_mock',
  sectional: 'sectional',
} as const;

export type MockScoreTestType = typeof MockScoreTestType[keyof typeof MockScoreTestType];
export const MockScoreTestType = {
  prelims: 'prelims',
  mains: 'mains',
} as const;

export type MockScoreInputMockType = typeof MockScoreInputMockType[keyof typeof MockScoreInputMockType];
export const MockScoreInputMockType = {
  full_mock: 'full_mock',
  sectional: 'sectional',
} as const;

export type MockScoreInputTestType = typeof MockScoreInputTestType[keyof typeof MockScoreInputTestType];
export const MockScoreInputTestType = {
  prelims: 'prelims',
  mains: 'mains',
} as const;
