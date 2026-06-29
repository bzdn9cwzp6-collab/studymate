import type {
  Backlog,
  PlanDay,
  MockScore,
  StrengthEntry,
  Mistake,
  Goal,
  DailyMission,
  WeeklyReport,
  User,
} from "@/types";

interface NextIdMap {
  dailyMission?: number;
  planDay?: number;
  backlog?: number;
  mock?: number;
  strengthEntry?: number;
  mistake?: number;
  weeklyReport?: number;
  goal?: number;
}

interface Db {
  user: User;
  dailyMissions: DailyMission[];
  planDays: PlanDay[];
  backlogs: Backlog[];
  mocks: MockScore[];
  strengthEntries: StrengthEntry[];
  mistakes: Mistake[];
  selfRating: number;
  weeklyReports: WeeklyReport[];
  goals: Goal[];
  nextId: NextIdMap;
}

const BACKUP_APP_NAME = "StudyMate";
const BACKUP_VERSION = "1.0.0";
const STORAGE_KEY = "study-mate:db:v1";
const HISTORY_KEY = "study-mate:backup-history";

export interface BackupMetadata {
  id: string;
  exportedAt: string;
  fileName: string;
  recordCount?: {
    mocks: number;
    backlogs: number;
    goals: number;
    mistakes: number;
    dailyMissions: number;
  };
}

export interface BackupData {
  app: string;
  version: string;
  exportedAt: string;
  data: Db;
}

export interface BackupHistory {
  lastExport: string | null;
  lastImport: string | null;
  backups: BackupMetadata[];
}

export function getBackupHistory(): BackupHistory {
  if (typeof window === "undefined") {
    return { lastExport: null, lastImport: null, backups: [] };
  }
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return { lastExport: null, lastImport: null, backups: [] };
    return JSON.parse(raw) as BackupHistory;
  } catch {
    return { lastExport: null, lastImport: null, backups: [] };
  }
}

export function saveBackupHistory(history: BackupHistory): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Silently fail - backup history is optional
  }
}

export function getCurrentData(): Db | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Db;
  } catch {
    return null;
  }
}

export function exportBackup(): BackupData | null {
  const data = getCurrentData();
  if (!data) return null;

  return {
    app: BACKUP_APP_NAME,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function downloadBackup(backup: BackupData): void {
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  
  const date = new Date().toISOString().split("T")[0];
  const fileName = `study-mate-backup-${date}.json`;
  
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function validateBackup(file: File): Promise<BackupData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const content = reader.result as string;
        const parsed = JSON.parse(content) as unknown;
        
        if (typeof parsed !== "object" || parsed === null) {
          reject(new Error("Invalid backup file. The file format is not recognized."));
          return;
        }

        const backup = parsed as Partial<BackupData>;
        
        if (backup.app !== BACKUP_APP_NAME) {
          reject(new Error("Invalid backup file. This is not a StudyMate backup."));
          return;
        }

        if (!backup.version) {
          reject(new Error("Backup version not recognized. The file may be corrupted."));
          return;
        }

        if (!backup.exportedAt) {
          reject(new Error("Invalid backup file. Missing export date."));
          return;
        }

        if (!backup.data || typeof backup.data !== "object") {
          reject(new Error("Invalid backup file. Missing data."));
          return;
        }

        resolve(backup as BackupData);
      } catch (e) {
        if (e instanceof Error && e.message.includes("JSON")) {
          reject(new Error("Invalid backup file. The file contains malformed JSON."));
        } else {
          reject(new Error("Invalid backup file. Please try another file."));
        }
      }
    };
    reader.onerror = () => {
      reject(new Error("Failed to read backup file. Please try again."));
    };
    reader.readAsText(file);
  });
}

export function importBackup(backup: BackupData): boolean {
  try {
    const migratedData = migrateBackupData(backup.data);
    const json = JSON.stringify(migratedData);
    
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, json);
    }
    return true;
  } catch {
    return false;
  }
}

function migrateBackupData(data: Partial<Db>): Db {
  return {
    user: data.user ?? {
      id: 1,
      name: "Student",
      email: "student@example.com",
      avatar: null,
      profileType: "full_exam_mode",
      planLabel: "Open-Ended Plan",
      planMonth: new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      teacherName: "Self Study",
    },
    dailyMissions: Array.isArray(data.dailyMissions) ? data.dailyMissions : [],
    planDays: Array.isArray(data.planDays) ? data.planDays : [],
    backlogs: Array.isArray(data.backlogs) ? data.backlogs : [],
    mocks: Array.isArray(data.mocks) ? data.mocks : [],
    strengthEntries: Array.isArray(data.strengthEntries) ? data.strengthEntries : [],
    mistakes: Array.isArray(data.mistakes) ? data.mistakes : [],
    selfRating: typeof data.selfRating === "number" ? data.selfRating : 5,
    weeklyReports: Array.isArray(data.weeklyReports) ? data.weeklyReports : [],
    goals: Array.isArray(data.goals) ? data.goals : [],
    nextId: data.nextId ?? {
      dailyMission: 1,
      planDay: 1,
      backlog: 1,
      mock: 1,
      strengthEntry: 1,
      mistake: 1,
      weeklyReport: 1,
      goal: 1,
    },
  };
}

export function createEmergencyBackup(): string | null {
  if (typeof window === "undefined") return null;
  const current = getCurrentData();
  if (!current) return null;
  return JSON.stringify({
    app: BACKUP_APP_NAME,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: current,
  });
}

export function restoreEmergencyBackup(backup: string): boolean {
  try {
    const parsed = JSON.parse(backup) as BackupData;
    const migrated = migrateBackupData(parsed.data);
    const json = JSON.stringify(migrated);
    
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, json);
    }
    return true;
  } catch {
    return false;
  }
}

export function updateBackupHistory(backup: BackupData, type: "export" | "import"): void {
  const history = getBackupHistory();
  const date = new Date().toISOString();
  
  if (type === "export") {
    history.lastExport = date;
    history.backups.unshift({
      id: Date.now().toString(),
      exportedAt: backup.exportedAt,
      fileName: `study-mate-backup-${backup.exportedAt.split("T")[0]}.json`,
      recordCount: {
        mocks: backup.data.mocks.length,
        backlogs: backup.data.backlogs.length,
        goals: backup.data.goals.length,
        mistakes: backup.data.mistakes.length,
        dailyMissions: backup.data.dailyMissions.length,
      },
    });
    history.backups = history.backups.slice(0, 10); // Keep last 10 backups
  } else {
    history.lastImport = date;
  }
  
  saveBackupHistory(history);
}

export async function fileToBackup(file: File): Promise<BackupData> {
  const backup = await validateBackup(file);
  return backup;
}

export function formatDateForDisplay(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}