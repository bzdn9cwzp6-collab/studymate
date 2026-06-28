export interface HealthStatus {
  status: string;
}

export interface Mistake {
  id: number;
  date: string;
  topic: string;
  /** @nullable */
  reason?: string | null;
  /** @nullable */
  approach?: string | null;
}

export interface MistakeInput {
  date: string;
  topic: string;
  reason?: string;
  approach?: string;
}

export interface DeleteResult {
  success: boolean;
}

export interface SelfRatingInput {
  rating: number;
}

export type GetStrengthMapParams = {
  exam?: GetStrengthMapExam;
};

export type GetStrengthMapExam = typeof GetStrengthMapExam[keyof typeof GetStrengthMapExam];

export const GetStrengthMapExam = {
  prelims: 'prelims',
  mains: 'mains',
} as const;
