export interface TaskTimeChunk {
  id: string;
  seconds: number;
  createdAt: string;
}

export interface TimeLog {
  reasoningSupport?: number;
  reasoningSelf?: number;
  quantSupport?: number;
  quantSelf?: number;
  englishSupport?: number;
  englishSelf?: number;
  gaSupport?: number;
  gaSelf?: number;
}

export type DailyMissionTasks = {
  reasoning?: string | null;
  quantAptitude?: string | null;
  english?: string | null;
  generalAwareness?: string | null;
  mockTest?: string | null;
  revision?: string | null;
};

export interface DailyMission {
  id: number;
  date: string;
  goal?: string | null;
  submitted: boolean;
  timeLog?: TimeLog;
  tasks?: DailyMissionTasks;
  taskTimeLog?: Record<string, number> | null;
  taskTimeChunks?: Record<string, TaskTimeChunk[]> | null;
  doneTasks?: string[] | null;
  backlogs?: number;
}

export interface DailyMissionInput {
  goal?: string;
  timeLog?: TimeLog;
  tasks?: DailyMissionTasks;
  taskTimeLog?: Record<string, number> | null;
  taskTimeChunks?: Record<string, TaskTimeChunk[]> | null;
  doneTasks?: string[] | null;
}

export interface SubmitMissionInput {
  date: string;
  timeLog?: TimeLog;
}

export type BacklogInputSubject = "reasoning" | "quant" | "english" | "general_awareness" | "mock";
export type BacklogInputPriority = "high" | "medium" | "low";
export type BacklogSubject = typeof BacklogSubject[keyof typeof BacklogSubject];
export type BacklogPriority = typeof BacklogPriority[keyof typeof BacklogPriority];

export const BacklogSubject = {
  reasoning: 'reasoning',
  quant: 'quant',
  english: 'english',
  general_awareness: 'general_awareness',
  mock: 'mock',
} as const;

export const BacklogPriority = {
  high: 'high',
  medium: 'medium',
  low: 'low',
} as const;

export interface Backlog {
  id: number;
  missedTask: string;
  subject: BacklogInputSubject;
  priority: BacklogInputPriority;
  date: string;
  resolved?: boolean;
}

export interface BacklogInput {
  missedTask: string;
  subject: BacklogInputSubject;
  priority: BacklogInputPriority;
  date: string;
}

export interface PlanDay {
  id: number;
  dayNumber: number;
  date: string;
  weekNumber: number;
  reasoning?: string | null;
  quantAptitude?: string | null;
  english?: string | null;
  generalAwareness?: string | null;
  mockTest?: string | null;
  revision?: string | null;
  studentNotes?: string | null;
}

export interface PlanDayInput {
  reasoning?: string;
  quantAptitude?: string;
  english?: string;
  generalAwareness?: string;
  mockTest?: string;
  revision?: string;
  studentNotes?: string;
}

export interface StudyPlanInput {
  days: PlanDayInput[];
}