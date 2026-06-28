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
