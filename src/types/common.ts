export interface HealthStatus {
  status: string;
}

export type GetStrengthMapParams = {
  exam?: GetStrengthMapExam;
};

export type GetStrengthMapExam = typeof GetStrengthMapExam[keyof typeof GetStrengthMapExam];

export const GetStrengthMapExam = {
  prelims: 'prelims',
  mains: 'mains',
} as const;
