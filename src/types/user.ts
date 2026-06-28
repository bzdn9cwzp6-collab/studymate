export type UserProfileType = typeof UserProfileType[keyof typeof UserProfileType];

export const UserProfileType = {
  early_starters: 'early_starters',
  full_exam_mode: 'full_exam_mode',
  high_priority_plan: 'high_priority_plan',
} as const;

export interface User {
  id: number;
  name: string;
  email: string;
  avatar?: string | null;
  profileType: UserProfileType;
  planLabel?: string | null;
  planMonth?: string | null;
  teacherName?: string | null;
}

export interface SelfRatingInput {
  rating: number;
}
