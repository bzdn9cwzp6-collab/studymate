export type GoalCategory = 'Exam' | 'Career' | 'Personal' | 'Custom';
export type GoalPriority = 'High' | 'Medium' | 'Low';
export type GoalStatus = 'Active' | 'Completed' | 'Paused';
export type MilestoneType = 'StudyHours' | 'WeeklyStudy' | 'MockScore' | 'Accuracy' | 'MocksAttempted' | 'Other';

export interface Milestone {
  id: string;
  title: string;
  type: MilestoneType;
  targetValue: number;
  currentProgress: number;
  unit: string;
  completed: boolean;
  lastUpdated?: string;
}

export interface Goal {
  id: number;
  title: string;
  category: GoalCategory;
  targetDate?: string | null;
  priority: GoalPriority;
  description?: string | null;
  motivation?: string | null;
  status: GoalStatus;
  milestones: Milestone[];
  createdAt: string;
  updatedAt: string;
}

export interface GoalInput {
  title: string;
  category: GoalCategory;
  targetDate?: string | null;
  priority: GoalPriority;
  description?: string;
  motivation?: string;
  status: GoalStatus;
}

export interface MilestoneInput {
  title: string;
  type: MilestoneType;
  targetValue: number;
  unit: string;
}

export interface WeeklyGoalSummary {
  id: number;
  weekStartDate: string;
  weekEndDate: string;
  totalHours: number;
  avgDailyHours: number;
  sessionCount: number;
  mocksAttempted: number;
  bestMockScore: number;
  avgAccuracy: number;
  goalCompletionRate: number;
  goalsAchieved: string[];
  goalsMissed: string[];
  generatedAt: string;
}
