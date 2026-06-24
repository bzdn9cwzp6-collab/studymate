/**
 * local-store.ts
 *
 * This app's data lives entirely in the browser's localStorage — there is
 * no backend server. This file owns the storage schema, seed data, and a
 * small set of CRUD helpers. `api.ts` calls into these helpers instead of
 * making network requests, but keeps the exact same exported function and
 * hook names as before, so no other file in the project needed to change.
 */
import type {
  Backlog,
  BacklogInput,
  BacklogPriority,
  BacklogSubject,
  DailyMission,
  DailyMissionInput,
  DeleteResult,
  Goal,
  GoalInput,
  Mistake,
  MistakeInput,
  MockChartPoint,
  MockScore,
  MockScoreInput,
  MockSectionDetail,
  PlanDay,
  PlanDayInput,
  Progress,
  StrengthEntry,
  StrengthEntryUpdate,
  StudyHistoryPoint,
  StudyStats,
  SubmitMissionInput,
  TimeLog,
  User,
  WeeklyReport,
  Milestone,
  MilestoneInput,
  WeeklyGoalSummary,
} from "./api.schemas";
import { SUBJECT_TO_BACKLOG_MAP, type SubjectKey } from "@/lib/constants";
import {
  syncAllBacklogs,
  removeTaskFromBacklog,
  getIncompleteTasksFromMission,
  mapSubjectToBacklog,
} from "@/lib/backlog-utils";

const STORAGE_KEY = "study-mate:db:v1";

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
  nextId: Record<string, number>;
}

const PLAN_INITIAL_DAYS = 365;

function todayISO(): string {
  // Use local date components to avoid UTC offset issues (toISOString uses UTC)
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function parseTaskString(taskString: string | null | undefined): string[] {
  if (!taskString) return [];
  return taskString
    .split(/;|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function createBacklogIfMissing(
  db: Db,
  missedTask: string,
  subject: BacklogSubject,
  priority: BacklogPriority,
  date: string
): void {
  const exists = db.backlogs.some((b) =>
    !b.resolved &&
    b.missedTask === missedTask &&
    b.subject === subject &&
    b.date === date
  );
  if (exists) return;

  db.backlogs.push({
    id: nextId(db, "backlog"),
    missedTask,
    subject,
    priority,
    date,
    resolved: false,
  });
}

function createBacklogsForMission(db: Db, mission: DailyMission): void {
  if (!mission?.tasks) return;
  const doneKeys = new Set(mission.doneTasks ?? []);
  Object.entries(mission.tasks ?? {}).forEach(([subject, raw]) => {
    if (!raw) return;
    parseTaskString(raw).forEach((item) => {
      const taskKey = `${subject}|||${item}`;
      if (!doneKeys.has(taskKey)) {
        const backlogSubject = SUBJECT_TO_BACKLOG_MAP[subject as SubjectKey] ?? "reasoning";
        createBacklogIfMissing(db, item, backlogSubject, "high", mission.date);
      }
    });
  });
}

function rolloverPendingTasks(db: Db): void {
  const today = todayISO();
  db.dailyMissions
    .filter((mission) => mission.date < today && mission.tasks)
    .forEach((mission) => createBacklogsForMission(db, mission));
}

const REASONING_PRELIMS_TOPICS = [
  "Puzzle",
  "Seating Arrangement",
  "Syllogism",
  "Inequality",
  "Blood Relation",
  "Direction Sense",
  "Coding-Decoding",
  "Alphanumeric Series",
  "Miscellaneous",
];

const REASONING_MAINS_TOPICS = [
  ...REASONING_PRELIMS_TOPICS,
  "Data Sufficiency",
  "Machine Input",
  "Critical Reasoning",
];

const QUANT_PRELIMS_TOPICS = [
  "Simplification",
  "Approximation",
  "Number Series",
  "Quadratic Equation",
  "Arithmetic",
  "Data Interpretation",
  "Quantity Comparison",
  "Caselet DI",
];

const QUANT_MAINS_TOPICS = [
  ...QUANT_PRELIMS_TOPICS,
  "Missing DI",
  "Data Sufficiency",
  "Data Analysis",
];

const ENGLISH_PRELIMS_TOPICS = [
  "Reading Comprehension",
  "Cloze Test",
  "Error Detection",
  "Phrase Replacement",
  "Para Jumbles",
  "Fillers",
  "Word Usage",
  "Vocabulary Revision",
  "Grammar",
];

const ENGLISH_MAINS_TOPICS = [
  ...ENGLISH_PRELIMS_TOPICS,
  "Sentence Improvement",
  "Sentence Connectors",
];

const GENERAL_AWARENESS_TOPICS = [
  "Current Affairs",
  "Banking/Financial Awareness",
  "Static GK",
];

function buildSeedDb(): Db {
  const start = todayISO();
  const planDays: PlanDay[] = Array.from({ length: PLAN_INITIAL_DAYS }, (_, i) => ({
    id: i + 1,
    dayNumber: i + 1,
    date: addDays(start, i),
    weekNumber: Math.floor(i / 7) + 1,
    reasoning: null,
    quantAptitude: null,
    english: null,
    generalAwareness: null,
    mockTest: null,
    revision: null,
    studentNotes: null,
  }));

  const strengthEntries: StrengthEntry[] = [];
  let strengthEntryId = 1;
  const strengthSubjects = [
    { subject: "reasoning" as const, topics: (exam: "prelims" | "mains") => (exam === "prelims" ? REASONING_PRELIMS_TOPICS : REASONING_MAINS_TOPICS) },
    { subject: "quant" as const, topics: (exam: "prelims" | "mains") => (exam === "prelims" ? QUANT_PRELIMS_TOPICS : QUANT_MAINS_TOPICS) },
    { subject: "english" as const, topics: (exam: "prelims" | "mains") => (exam === "prelims" ? ENGLISH_PRELIMS_TOPICS : ENGLISH_MAINS_TOPICS) },
    { subject: "general_awareness" as const, topics: () => GENERAL_AWARENESS_TOPICS },
  ];

  for (const exam of ["prelims", "mains"] as const) {
    for (const { subject, topics } of strengthSubjects) {
      for (const topic of topics(exam)) {
        strengthEntries.push({
          id: strengthEntryId++,
          topic,
          subject,
          level: "average" as const,
          exam,
        });
      }
    }
  }

  return {
    user: {
      id: 1,
      name: "Student",
      email: "student@example.com",
      avatar: null,
      profileType: "full_exam_mode",
      planLabel: "Open-Ended Plan",
      planMonth: new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      teacherName: "Self Study",
    },
    dailyMissions: [],
    planDays,
    backlogs: [],
    mocks: [],
    strengthEntries,
    mistakes: [],
    selfRating: 5,
    weeklyReports: [],
    goals: [],
    nextId: {
      dailyMission: 1,
      planDay: 1,
      backlog: 1,
      mock: 1,
      strengthEntry: strengthEntries.length + 1,
      mistake: 1,
      weeklyReport: 1,
      goal: 1,
    },
  };
}

function getStrengthTopics(subject: "reasoning" | "quant" | "english" | "general_awareness", exam: "prelims" | "mains") {
  switch (subject) {
    case "reasoning":
      return exam === "prelims" ? REASONING_PRELIMS_TOPICS : REASONING_MAINS_TOPICS;
    case "quant":
      return exam === "prelims" ? QUANT_PRELIMS_TOPICS : QUANT_MAINS_TOPICS;
    case "english":
      return exam === "prelims" ? ENGLISH_PRELIMS_TOPICS : ENGLISH_MAINS_TOPICS;
    case "general_awareness":
      return exam === "prelims" ? [] : GENERAL_AWARENESS_TOPICS;
  }
}

function migrateStrengthEntries(db: Db): boolean {
  const strengthSubjects = [
    "reasoning",
    "quant",
    "english",
    "general_awareness",
  ] as const;

  let added = false;
  for (const exam of ["prelims", "mains"] as const) {
    for (const subject of strengthSubjects) {
      const topics = getStrengthTopics(subject, exam);
      for (const topic of topics) {
        const exists = db.strengthEntries.some(
          (entry) => entry.topic === topic && entry.subject === subject && entry.exam === exam
        );
        if (!exists) {
          db.strengthEntries.push({
            id: nextId(db, "strengthEntry"),
            topic,
            subject,
            level: "average" as const,
            exam,
          });
          added = true;
        }
      }
    }
  }

  return added;
}

function normalizeMockSectionDetail(detail: MockSectionDetail): MockSectionDetail {
  return {
    subject: detail.subject || "reasoning",
    totalMarks: Math.max(0, Number(detail.totalMarks) || 0),
    correctAnswers: Math.max(0, Number(detail.correctAnswers) || 0),
    wrongAnswers: Math.max(0, Number(detail.wrongAnswers) || 0),
    skippedQuestions: Math.max(0, Number(detail.skippedQuestions) || 0),
  };
}

function normalizeMockSectionDetails(sectionDetails: unknown): MockSectionDetail[] | null {
  if (!Array.isArray(sectionDetails)) return null;
  const details = sectionDetails
    .map((detail) => {
      if (!detail || typeof detail !== "object") return null;
      const item = detail as Partial<MockSectionDetail>;
      return normalizeMockSectionDetail({
        subject: item.subject ?? "reasoning",
        totalMarks: item.totalMarks ?? 0,
        correctAnswers: item.correctAnswers ?? 0,
        wrongAnswers: item.wrongAnswers ?? 0,
        skippedQuestions: item.skippedQuestions ?? 0,
      });
    })
    .filter((detail): detail is MockSectionDetail => !!detail && !!detail.subject);
  return details.length > 0 ? details : null;
}

function migrateMocks(db: Db): boolean {
  let changed = false;
  db.mocks = db.mocks.map((mock) => {
    const totalMarks = typeof mock.totalMarks === "number"
      ? mock.totalMarks
      : typeof mock.totalQuestions === "number"
        ? mock.totalQuestions
        : 0;
    const attemptedQuestions = typeof mock.attemptedQuestions === "number"
      ? mock.attemptedQuestions
      : totalMarks;
    const wrongAnswers = typeof mock.wrongAnswers === "number"
      ? Math.min(mock.wrongAnswers, attemptedQuestions)
      : 0;
    const correctAnswers = typeof mock.correctAnswers === "number"
      ? mock.correctAnswers
      : Math.max(0, attemptedQuestions - wrongAnswers);
    const score = typeof mock.score === "number"
      ? mock.score
      : correctAnswers - wrongAnswers * 0.25;
    const sectionDetails = normalizeMockSectionDetails(mock.sectionDetails);
    const migrated = {
      ...mock,
      totalMarks,
      totalQuestions: totalMarks || null,
      attemptedQuestions,
      wrongAnswers,
      correctAnswers,
      score,
      sectionDetails,
    };
    changed = changed || JSON.stringify(migrated) !== JSON.stringify(mock);
    return migrated;
  });
  return changed;
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

let memoryDb: Db | null = null;

function readDb(): Db {
  if (!isBrowser()) {
    if (!memoryDb) memoryDb = buildSeedDb();
    return memoryDb;
  }
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const seeded = buildSeedDb();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
  try {
    const db = JSON.parse(raw) as Db;
    let changed = false;
    if (migrateStrengthEntries(db)) changed = true;
    if (migrateMocks(db)) changed = true;

    // Synchronize backlogs: automatically create backlog entries for incomplete past tasks
    const today = todayISO();
    const backlogs = syncAllBacklogs(
      db.dailyMissions,
      db.backlogs,
      today,
      (missedTask, subject, priority, date) => {
        const backlog: Backlog = {
          id: nextId(db, "backlog"),
          missedTask,
          subject,
          priority,
          date,
          resolved: false,
        };
        db.backlogs.push(backlog);
      }
    );
    if (backlogs > 0) changed = true;

    if (changed) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    }
    return db;
  } catch {
    const seeded = buildSeedDb();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
}

function writeDb(db: Db): void {
  if (!isBrowser()) {
    memoryDb = db;
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function nextId(db: Db, kind: keyof Db["nextId"]): number {
  const id = db.nextId[kind] ?? 1;
  db.nextId[kind] = id + 1;
  return id;
}

// A tiny artificial delay keeps the loading states (skeletons, disabled
// buttons, spinners) feeling natural instead of flashing instantly.
function settle<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), 120));
}

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------

/**
 * Retrieves the current user profile.
 * @returns The user object
 */
export async function dbGetMe(): Promise<User> {
  return settle(readDb().user);
}

// ---------------------------------------------------------------------------
// Daily Mission
// ---------------------------------------------------------------------------

/**
 * Creates an empty time log with all time values set to zero.
 * @returns Empty time log object
 */
function emptyTimeLog(): Required<TimeLog> {
  return {
    reasoningSupport: 0, reasoningSelf: 0,
    quantSupport: 0, quantSelf: 0,
    englishSupport: 0, englishSelf: 0,
    gaSupport: 0, gaSelf: 0,
  };
}

function sumTimeLog(log?: TimeLog): number {
  if (!log) return 0;
  return Object.values(log).reduce((a, b) => a + (b ?? 0), 0);
}

function getTaskTotals(mission: DailyMission) {
  const doneKeys = new Set(mission.doneTasks ?? []);
  let total = 0;
  let completed = 0;

  Object.entries(mission.tasks ?? {}).forEach(([subject, raw]) => {
    if (!raw) return;
    raw.split(/;|,/).map((item) => item.trim()).filter(Boolean).forEach((item) => {
      total += 1;
      if (doneKeys.has(`${subject}|||${item}`)) completed += 1;
    });
  });

  return { total, completed, pending: Math.max(0, total - completed) };
}

function isStudyDay(mission: DailyMission): boolean {
  const totals = getTaskTotals(mission);
  return totals.total > 0 && totals.completed / totals.total >= 0.8;
}

function getOrCreateTodayMission(db: Db): DailyMission {
  rolloverPendingTasks(db);
  const date = todayISO();
  let mission = db.dailyMissions.find((m) => m.date === date);
  if (!mission) {
    mission = {
      id: nextId(db, "dailyMission"),
      date,
      goal: null,
      submitted: false,
      timeLog: emptyTimeLog(),
      tasks: {},
      taskTimeLog: {},
      taskTimeChunks: {},
      doneTasks: [],
      backlogs: db.backlogs.filter((b) => !b.resolved).length,
    };
    db.dailyMissions.push(mission);
  } else {
    mission.backlogs = db.backlogs.filter((b) => !b.resolved).length;
  }
  return mission;
}

/**
 * Retrieves the current day's daily mission, creating it if needed.
 * @returns The daily mission for today
 */
export async function dbGetDailyMission(): Promise<DailyMission> {
  const db = readDb();
  const mission = getOrCreateTodayMission(db);
  writeDb(db);
  return settle(mission);
}

/**
 * Retrieves all daily missions.
 * @returns Array of all daily missions
 */
export async function dbGetDailyMissions(): Promise<DailyMission[]> {
  const db = readDb();
  return settle([...db.dailyMissions].sort((a, b) => (a.date < b.date ? -1 : 1)));
}

/**
 * Creates or updates a daily mission.
 * Automatically:
 * - Creates backlogs for incomplete past tasks (via rolloverPendingTasks)
 * - Removes backlogs when tasks are marked as complete
 *
 * @param input - Daily mission input data
 * @returns The created or updated daily mission
 */
export async function dbCreateDailyMission(input: DailyMissionInput): Promise<DailyMission> {
  const db = readDb();
  const mission = getOrCreateTodayMission(db);
  
  // Track old doneTasks to detect newly completed tasks
  const oldDoneTasks = new Set(mission.doneTasks ?? []);
  
  if (input.goal !== undefined) mission.goal = input.goal;
  if (input.timeLog) mission.timeLog = { ...mission.timeLog, ...input.timeLog };
  if (input.tasks) mission.tasks = { ...mission.tasks, ...input.tasks };
  if (input.taskTimeLog) mission.taskTimeLog = { ...(mission.taskTimeLog ?? {}), ...input.taskTimeLog };
  if (input.taskTimeChunks) mission.taskTimeChunks = { ...(mission.taskTimeChunks ?? {}), ...input.taskTimeChunks };
  if (input.doneTasks !== undefined) mission.doneTasks = input.doneTasks;
  
  // Handle backlog removal for newly completed tasks
  if (input.doneTasks !== undefined) {
    const newDoneTasks = new Set(input.doneTasks);
    const newlyCompleted: { subject: SubjectKey; taskItem: string }[] = [];
    
    // Find tasks that are now complete but weren't before
    newDoneTasks.forEach((taskKey) => {
      if (!oldDoneTasks.has(taskKey)) {
        // Parse taskKey format: "subject|||taskItem"
        const parts = taskKey.split("|||");
        if (parts.length === 2) {
          newlyCompleted.push({
            subject: parts[0] as SubjectKey,
            taskItem: parts[1],
          });
        }
      }
    });
    
    // Remove corresponding backlogs for newly completed tasks
    newlyCompleted.forEach(({ subject, taskItem }) => {
      removeTaskFromBacklog(
        mission,
        subject,
        taskItem,
        db.backlogs,
        (backlogId) => {
          const backlog = db.backlogs.find((b) => b.id === backlogId);
          if (backlog) backlog.resolved = true;
        }
      );
    });
  }
  
  writeDb(db);
  return settle(mission);
}

/**
 * Submits a daily mission and marks it as completed.
 * Automatically creates backlogs for any incomplete tasks on this date.
 *
 * @param input - Mission submission data including time logs and goal
 * @returns The submitted daily mission
 */
export async function dbSubmitDailyMission(input: SubmitMissionInput): Promise<DailyMission> {
  const db = readDb();
  let mission = db.dailyMissions.find((m) => m.date === input.date);
  if (!mission) {
    mission = {
      id: nextId(db, "dailyMission"),
      date: input.date,
      goal: null,
      submitted: false,
      timeLog: emptyTimeLog(),
      tasks: {},
      backlogs: 0,
    };
    db.dailyMissions.push(mission);
  }
  if (input.timeLog) mission.timeLog = { ...mission.timeLog, ...input.timeLog };
  mission.submitted = true;
  // Create backlogs for any incomplete tasks on this date immediately
  createBacklogsForMission(db, mission);
  writeDb(db);
  return settle(mission);
}

// ---------------------------------------------------------------------------
// Study Plan
// ---------------------------------------------------------------------------

/**
 * Retrieves the entire study plan (all planned days).
 * @returns Array of planned study days
 */
export async function dbGetStudyPlan(): Promise<PlanDay[]> {
  const db = readDb();
  return settle([...db.planDays].sort((a, b) => a.dayNumber - b.dayNumber));
}

/**
 * Updates a specific plan day in the study plan.
 * @param dayNumber - The day number (1-based index) to update
 * @param input - Updated plan day data
 * @returns The updated plan day
 */
export async function dbUpdatePlanDay(dayNumber: number, input: PlanDayInput): Promise<PlanDay> {
  const db = readDb();
  const day = db.planDays.find((d) => d.dayNumber === dayNumber);
  if (!day) throw new Error(`Plan day ${dayNumber} not found`);
  Object.assign(day, input);
  writeDb(db);
  return settle(day);
}

/**
 * Creates a new plan day in the study plan.
 * @param input - Contains the date for the new plan day
 * @returns The created plan day
 */
export async function dbCreatePlanDay(input: { date: string }): Promise<PlanDay> {
  const db = readDb();
  const existing = db.planDays.find((d) => d.date === input.date);
  if (existing) return settle(existing);

  const nextDayNumber = db.planDays.length ? Math.max(...db.planDays.map((d) => d.dayNumber)) + 1 : 1;
  const day: PlanDay = {
    id: nextId(db, "planDay"),
    dayNumber: nextDayNumber,
    date: input.date,
    weekNumber: Math.floor((nextDayNumber - 1) / 7) + 1,
    reasoning: null,
    quantAptitude: null,
    english: null,
    generalAwareness: null,
    mockTest: null,
    revision: null,
    studentNotes: null,
  };
  db.planDays.push(day);
  writeDb(db);
  return settle(day);
}

// ---------------------------------------------------------------------------
// Backlogs
// ---------------------------------------------------------------------------

/**
 * Retrieves all backlog items.
 * @returns Array of backlog items
 */
export async function dbGetBacklogs(): Promise<Backlog[]> {
  const db = readDb();
  return settle(
    [...db.backlogs]
      .filter((b) => !b.resolved)
      .sort((a, b) => (a.date < b.date ? -1 : 1))
  );
}

/**
 * Creates a new backlog item.
 * @param input - Backlog item data
 * @returns The created backlog item
 */
export async function dbCreateBacklog(input: BacklogInput): Promise<Backlog> {
  const db = readDb();
  const backlog: Backlog = {
    id: nextId(db, "backlog"),
    missedTask: input.missedTask,
    subject: input.subject,
    priority: input.priority,
    date: input.date,
    resolved: false,
  };
  db.backlogs.push(backlog);
  writeDb(db);
  return settle(backlog);
}

/**
 * Deletes a backlog item by ID.
 * @param id - The backlog item ID to delete
 * @returns Result object indicating success
 */
export async function dbDeleteBacklog(id: number): Promise<{ success: boolean }> {
  const db = readDb();
  const backlog = db.backlogs.find((b) => b.id === id);
  if (backlog) backlog.resolved = true;
  writeDb(db);
  return settle({ success: !!backlog });
}

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

/**
 * Retrieves all mock test scores.
 * @returns Array of mock test scores
 */
export async function dbGetMocks(): Promise<MockScore[]> {
  const db = readDb();
  return settle([...db.mocks].sort((a, b) => (a.date < b.date ? 1 : -1)));
}

/**
 * Creates a new mock test score record.
 * @param input - Mock test score input data
 * @returns The created mock score
 */
export async function dbCreateMock(input: MockScoreInput): Promise<MockScore> {
  const db = readDb();
  const wrongAnswers = Math.min(input.wrongAnswers, input.attemptedQuestions);
  const correctAnswers = Math.max(0, input.attemptedQuestions - wrongAnswers);
  const score = Number((correctAnswers - wrongAnswers * 0.25).toFixed(2));
  const sectionDetails = normalizeMockSectionDetails(input.sectionDetails);
  const mock: MockScore = {
    id: nextId(db, "mock"),
    title: input.title,
    date: input.date,
    mockType: input.mockType,
    testType: input.testType,
    totalMarks: input.totalMarks,
    attemptedQuestions: input.attemptedQuestions,
    wrongAnswers,
    correctAnswers,
    score,
    totalQuestions: input.totalMarks,
    weak: input.weak ?? null,
    mistake: input.mistake ?? null,
    improve: input.improve ?? null,
    subject: input.subject ?? null,
    sectionDetails,
  };
  db.mocks.push(mock);
  writeDb(db);
  return settle(mock);
}

/**
 * Deletes a mock test score by ID.
 * @param id - The mock test ID to delete
 * @returns Result object indicating success
 */
export async function dbDeleteMock(id: number): Promise<{ success: boolean }> {
  const db = readDb();
  const before = db.mocks.length;
  db.mocks = db.mocks.filter((m) => m.id !== id);
  writeDb(db);
  return settle({ success: db.mocks.length < before });
}

/**
 * Updates an existing mock test score record.
 * @param id - The mock test ID to update
 * @param input - Updated mock test score data
 * @returns The updated mock score
 */
export async function dbUpdateMock(id: number, input: MockScoreInput): Promise<MockScore> {
  const db = readDb();
  const wrongAnswers = Math.min(input.wrongAnswers, input.attemptedQuestions);
  const correctAnswers = Math.max(0, input.attemptedQuestions - wrongAnswers);
  const score = Number((correctAnswers - wrongAnswers * 0.25).toFixed(2));
  const sectionDetails = normalizeMockSectionDetails(input.sectionDetails);
  const index = db.mocks.findIndex((m) => m.id === id);
  if (index === -1) throw new Error(`Mock #${id} not found`);
  const updated: MockScore = {
    ...db.mocks[index],
    title: input.title,
    date: input.date,
    mockType: input.mockType,
    testType: input.testType,
    totalMarks: input.totalMarks,
    attemptedQuestions: input.attemptedQuestions,
    wrongAnswers,
    correctAnswers,
    score,
    totalQuestions: input.totalMarks,
    weak: input.weak ?? null,
    mistake: input.mistake ?? null,
    improve: input.improve ?? null,
    subject: input.subject ?? null,
    sectionDetails,
  };
  db.mocks[index] = updated;
  writeDb(db);
  return settle(updated);
}

/**
 * Retrieves mock test scores formatted for chart visualization.
 * @returns Array of mock chart data points
 */
export async function dbGetMocksChart(): Promise<MockChartPoint[]> {
  const db = readDb();
  return settle(
    [...db.mocks]
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .map((m) => ({ date: m.date, score: m.score, mockType: m.mockType, title: m.title }))
  );
}

// ---------------------------------------------------------------------------
// Strength Map
// ---------------------------------------------------------------------------

/**
 * Retrieves the strength map entries for a specific exam.
 * @param exam - Optional exam type filter ('prelims' or 'mains')
 * @returns Array of strength entries
 */
export async function dbGetStrengthMap(exam?: "prelims" | "mains"): Promise<StrengthEntry[]> {
  const db = readDb();
  const entries = exam ? db.strengthEntries.filter((e) => e.exam === exam) : db.strengthEntries;
  return settle([...entries]);
}

/**
 * Updates multiple strength map entries.
 * @param entries - Array of strength entries to update
 * @returns Updated strength entries
 */
export async function dbUpdateStrengthMap(entries: StrengthEntryUpdate[]): Promise<StrengthEntry[]> {
  const db = readDb();
  for (const update of entries) {
    const existing = db.strengthEntries.find(
      (e) => e.topic === update.topic && e.subject === update.subject && e.exam === update.exam
    );
    if (existing) {
      existing.level = update.level;
    } else {
      db.strengthEntries.push({ id: nextId(db, "strengthEntry"), ...update });
    }
  }
  writeDb(db);
  return settle([...db.strengthEntries]);
}

// ---------------------------------------------------------------------------
// Mistakes
// ---------------------------------------------------------------------------

/**
 * Retrieves all recorded mistakes.
 * @returns Array of mistakes
 */
export async function dbGetMistakes(): Promise<Mistake[]> {
  const db = readDb();
  return settle([...db.mistakes].sort((a, b) => (a.date < b.date ? 1 : -1)));
}

/**
 * Creates a new mistake record.
 * @param input - Mistake data
 * @returns The created mistake
 */
export async function dbCreateMistake(input: MistakeInput): Promise<Mistake> {
  const db = readDb();
  const mistake: Mistake = {
    id: nextId(db, "mistake"),
    date: input.date,
    topic: input.topic,
    reason: input.reason ?? null,
    approach: input.approach ?? null,
  };
  db.mistakes.push(mistake);
  writeDb(db);
  return settle(mistake);
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

/**
 * Retrieves overall study progress data.
 * @returns Progress metrics including completion percentages and study streaks
 */
export async function dbGetProgress(): Promise<Progress> {
  const db = readDb();
  const weeklyMockCount = db.mocks.filter((m) => {
    const d = new Date(m.date);
    const now = new Date();
    const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays < 7;
  }).length;

  return settle({
    milestoneTarget: 30,
    milestoneAchieved: db.mocks.filter((m) => m.mockType === "full_mock").length,
    selfRating: db.selfRating,
    totalMistakes: db.mistakes.length,
    weeklyMockCount,
  });
}

/**
 * Updates the user's daily self-rating.
 * @param rating - Self rating value
 * @returns Updated progress metrics
 */
export async function dbUpdateSelfRating(rating: number): Promise<Progress> {
  const db = readDb();
  db.selfRating = rating;
  writeDb(db);
  return dbGetProgress();
}

// ---------------------------------------------------------------------------
// Stats & History
// ---------------------------------------------------------------------------

/**
 * Retrieves comprehensive study statistics.
 * @returns Study statistics including total hours, accuracy, and subject breakdowns
 */
export async function dbGetStats(): Promise<StudyStats> {
  const db = readDb();
  // Count days where user logged any time (minutes > 0)
  const daysWithTime = db.dailyMissions.filter((m) => sumTimeLog(m.timeLog) > 0);
  const daysSpent = daysWithTime.length;
  const totalMinutesAll = db.dailyMissions.reduce((sum, m) => sum + sumTimeLog(m.timeLog), 0);
  const hoursSpent = Math.round((totalMinutesAll / 60) * 10) / 10;

  // Week runs Monday -> next Monday. Compute start of current week (Monday 00:00).
  const now = new Date();
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dow = weekStart.getDay(); // 0=Sun..6=Sat
  const daysSinceMonday = (dow + 6) % 7; // Mon->0, Sun->6
  weekStart.setDate(weekStart.getDate() - daysSinceMonday);
  const weeklyMinutes = db.dailyMissions
    .filter((m) => new Date(m.date) >= weekStart)
    .reduce((sum, m) => sum + sumTimeLog(m.timeLog), 0);

  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = addDays(todayISO(), -i);
    const mission = db.dailyMissions.find((m) => m.date === d);
    if (mission && isStudyDay(mission)) streak++;
    else break;
  }

  const fullMocks = db.mocks.filter((m) => m.mockType === "full_mock").length;
  const sectionals = db.mocks.filter((m) => m.mockType === "sectional").length;
  const totalMocks = db.mocks.length;

  const mockScores = db.mocks.map((m) => m.score);
  const avgScore = mockScores.length
    ? Math.round((mockScores.reduce((a, b) => a + b, 0) / mockScores.length) * 10) / 10
    : null;
  const bestScore = mockScores.length ? Math.max(...mockScores) : null;
  const lowScore = mockScores.length ? Math.min(...mockScores) : null;

  const accuracies = db.mocks.map((m) => {
    const attempted = m.attemptedQuestions ?? m.totalMarks ?? m.totalQuestions ?? 0;
    const correct = m.correctAnswers ?? Math.max(0, attempted - (m.wrongAnswers ?? 0));
    return attempted > 0 ? (correct / attempted) * 100 : 0;
  });
  const avgAccuracy = accuracies.length
    ? Math.round((accuracies.reduce((a, b) => a + b, 0) / accuracies.length) * 10) / 10
    : null;
  const accuracy = avgAccuracy;

  const trackedDays = db.dailyMissions.filter((m) => m.date <= todayISO()).length || Math.max(1, daysSpent);
  const consistency = Math.round((daysSpent / trackedDays) * 100);

  const examReadiness = Math.round(
    ((avgAccuracy ?? 0) * 0.4) +
    (consistency * 0.3) +
    (Math.min(streak, 7) / 7 * 20) +
    (Math.min(totalMocks, 5) / 5 * 10)
  );

  const predictedScore = avgScore !== null
    ? Math.round(avgScore * 0.7 + (avgAccuracy ?? 0) * 0.3)
    : null;

  const bySubject: Record<string, number[]> = {};
  for (const e of db.strengthEntries) {
    const score = e.level === "strong" ? 3 : e.level === "average" ? 2 : e.level === "needs_revision" ? 1 : 0;
    (bySubject[e.subject] ??= []).push(score);
  }
  const subjectAverages = Object.entries(bySubject).map(([subject, scores]) => ({
    subject,
    avg: scores.reduce((a, b) => a + b, 0) / scores.length,
  }));
  const weakest = subjectAverages.length ? subjectAverages.reduce((a, b) => (a.avg < b.avg ? a : b)) : null;
  const strongest = subjectAverages.length ? subjectAverages.reduce((a, b) => (a.avg > b.avg ? a : b)) : null;

  const labelFor = (s: string) =>
    s === "reasoning" ? "Reasoning" : s === "quant" ? "Quant Aptitude" : s === "english" ? "English" : "General Awareness";

  return settle({
    daysSpent,
    totalDays: db.planDays.length,
    hoursSpent,
    weeklyHours: Math.round((weeklyMinutes / 60) * 10) / 10,
    fullMocks,
    sectionals,
    totalMocks,
    streak,
    avgScore,
    bestScore,
    lowScore,
    avgAccuracy,
    consistency,
    examReadiness,
    predictedScore,
    accuracy,
    weakestSubject: weakest ? labelFor(weakest.subject) : null,
    strongestSubject: strongest ? labelFor(strongest.subject) : null,
  });
}

/**
 * Retrieves study history data points for visualization.
 * @returns Array of study history points
 */
export async function dbGetStudyHistory(): Promise<StudyHistoryPoint[]> {
  const db = readDb();
  return settle(
    db.dailyMissions.map((m) => {
      const minutes = sumTimeLog(m.timeLog);
      const level = minutes <= 0 ? 0 : minutes < 60 ? 1 : minutes < 120 ? 2 : minutes < 240 ? 3 : 4;
      return { date: m.date, submitted: m.submitted, minutes, level };
    })
  );
}

// ---------------------------------------------------------------------------
// Weekly Reports
// ---------------------------------------------------------------------------

/**
 * Retrieves all weekly performance reports.
 * @returns Array of weekly reports
 */
/**
 * Retrieves all weekly performance reports.
 * @returns Array of weekly reports
 */
export async function dbGetReports(): Promise<WeeklyReport[]> {
  const db = readDb();

  // Weekly reports are derived from submitted daily missions, grouped by
  // ISO week, so the page always reflects real activity without requiring
  // a separate "submit report" step.
  const submitted = db.dailyMissions.filter((m) => m.submitted);
  const weeks = new Map<string, DailyMission[]>();
  for (const m of submitted) {
    const d = new Date(m.date);
    const day = d.getDay() === 0 ? 7 : d.getDay();
    const monday = addDays(m.date, 1 - day);
    const arr = weeks.get(monday) ?? [];
    arr.push(m);
    weeks.set(monday, arr);
  }

  const reports: WeeklyReport[] = Array.from(weeks.entries())
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([monday, missions], i) => {
      const totalMinutes = missions.reduce((sum, m) => sum + sumTimeLog(m.timeLog), 0);
      const mocksInWeek = db.mocks.filter((mk) => {
        const sunday = addDays(monday, 6);
        return mk.date >= monday && mk.date <= sunday;
      }).length;
      return {
        id: i + 1,
        weekLabel: `Week of ${new Date(monday).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`,
        submittedAt: missions[missions.length - 1].date,
        selfRating: db.selfRating,
        totalHours: Math.round((totalMinutes / 60) * 10) / 10,
        mocksAttempted: mocksInWeek,
        notes: null,
      };
    });

  return settle(reports);
}

// ---------------------------------------------------------------------------
// Goals
// ---------------------------------------------------------------------------

/**
 * Retrieves all user goals.
 * @returns Array of goals
 */
export async function dbGetGoals(): Promise<Goal[]> {
  const db = readDb();
  return settle([...db.goals].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)));
}

/**
 * Creates a new goal.
 * @param input - Goal data
 * @returns The created goal
 */
export async function dbCreateGoal(input: GoalInput): Promise<Goal> {
  const db = readDb();
  const now = new Date().toISOString();
  const goal: Goal = {
    id: nextId(db, "goal"),
    title: input.title,
    category: input.category,
    targetDate: input.targetDate ?? null,
    priority: input.priority,
    description: input.description ?? null,
    motivation: input.motivation ?? null,
    status: input.status,
    milestones: [],
    createdAt: now,
    updatedAt: now,
  };
  db.goals.push(goal);
  writeDb(db);
  return settle(goal);
}

/**
 * Updates an existing goal.
 * @param id - The goal ID to update
 * @param input - Updated goal data
 * @returns The updated goal
 */
export async function dbUpdateGoal(id: number, input: GoalInput): Promise<Goal> {
  const db = readDb();
  const goal = db.goals.find((g) => g.id === id);
  if (!goal) throw new Error(`Goal #${id} not found`);
  
  goal.title = input.title;
  goal.category = input.category;
  goal.targetDate = input.targetDate ?? null;
  goal.priority = input.priority;
  goal.description = input.description ?? null;
  goal.motivation = input.motivation ?? null;
  goal.status = input.status;
  goal.updatedAt = new Date().toISOString();
  
  writeDb(db);
  return settle(goal);
}

/**
 * Adds a milestone to a goal.
 */
export async function dbAddMilestone(goalId: number, input: MilestoneInput): Promise<Goal> {
  const db = readDb();
  const goal = db.goals.find((g) => g.id === goalId);
  if (!goal) throw new Error(`Goal #${goalId} not found`);

  const milestone: Milestone = {
    id: Math.random().toString(36).substring(2, 9),
    title: input.title,
    type: input.type,
    targetValue: input.targetValue,
    currentProgress: 0,
    unit: input.unit,
    completed: false,
    lastUpdated: new Date().toISOString(),
  };

  goal.milestones.push(milestone);
  goal.updatedAt = new Date().toISOString();
  
  // Recalculate progress immediately for certain types
  await updateGoalProgress(goal, db);
  
  writeDb(db);
  return settle(goal);
}

/**
 * Updates an existing milestone.
 */
export async function dbUpdateMilestone(goalId: number, milestoneId: string, input: Partial<MilestoneInput>): Promise<Goal> {
  const db = readDb();
  const goal = db.goals.find((g) => g.id === goalId);
  if (!goal) throw new Error(`Goal #${goalId} not found`);

  const milestone = goal.milestones.find(m => m.id === milestoneId);
  if (!milestone) throw new Error(`Milestone #${milestoneId} not found`);

  if (input.title !== undefined) milestone.title = input.title;
  if (input.type !== undefined) milestone.type = input.type;
  if (input.targetValue !== undefined) milestone.targetValue = input.targetValue;
  if (input.unit !== undefined) milestone.unit = input.unit;

  goal.updatedAt = new Date().toISOString();
  await updateGoalProgress(goal, db);
  
  writeDb(db);
  return settle(goal);
}

/**
 * Deletes a milestone.
 */
export async function dbDeleteMilestone(goalId: number, milestoneId: string): Promise<Goal> {
  const db = readDb();
  const goal = db.goals.find((g) => g.id === goalId);
  if (!goal) throw new Error(`Goal #${goalId} not found`);

  goal.milestones = goal.milestones.filter(m => m.id !== milestoneId);
  goal.updatedAt = new Date().toISOString();
  
  writeDb(db);
  return settle(goal);
}

/**
 * Updates goal progress based on existing study data and mocks.
 */
async function updateGoalProgress(goal: Goal, db: Db) {
  const now = new Date();
  const today = todayISO();
  
  for (const ms of goal.milestones) {
    if (ms.completed && ms.type !== 'StudyHours' && ms.type !== 'WeeklyStudy') continue;

    switch (ms.type) {
      case 'StudyHours': {
        // Daily study hours from today's mission (include unsaved/unsumbitted time logs so progress updates live)
        const mission = db.dailyMissions.find(m => m.date === today);
        if (mission && mission.timeLog) {
          const totalMinutes = sumTimeLog(mission.timeLog);
          ms.currentProgress = Math.round((totalMinutes / 60) * 10) / 10;
        } else {
          ms.currentProgress = 0;
        }
        break;
      }
      case 'WeeklyStudy': {
        // Weekly study hours from Monday to Sunday
        const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
        const monday = addDays(today, 1 - dayOfWeek);
        const sunday = addDays(monday, 6);
        
        const weekMissions = db.dailyMissions.filter(m => m.date >= monday && m.date <= sunday);
        const totalMinutes = weekMissions.reduce((sum, m) => sum + sumTimeLog(m.timeLog), 0);
        ms.currentProgress = Math.round((totalMinutes / 60) * 10) / 10;
        break;
      }
      case 'MockScore': {
        // Best mock score
        const bestScore = db.mocks.reduce((max, m) => Math.max(max, m.score || 0), 0);
        ms.currentProgress = bestScore;
        break;
      }
      case 'Accuracy': {
        // Average accuracy from all mocks
        const mocksWithAccuracy = db.mocks.filter(m => m.accuracy !== undefined && m.accuracy !== null);
        if (mocksWithAccuracy.length > 0) {
          const avgAccuracy = mocksWithAccuracy.reduce((sum, m) => sum + (m.accuracy || 0), 0) / mocksWithAccuracy.length;
          ms.currentProgress = Math.round(avgAccuracy * 10) / 10;
        }
        break;
      }
      case 'MocksAttempted': {
        ms.currentProgress = db.mocks.length;
        break;
      }
    }
    
    if (ms.currentProgress >= ms.targetValue) {
      ms.completed = true;
    } else {
      ms.completed = false;
    }
    ms.lastUpdated = new Date().toISOString();
  }
}

/**
 * Trigger update of all active goals.
 */
export async function dbRefreshAllGoals(): Promise<Goal[]> {
  const db = readDb();
  for (const goal of db.goals) {
    if (goal.status === 'Active') {
      await updateGoalProgress(goal, db);
    }
  }
  writeDb(db);
  return settle(db.goals);
}

/**
 * Generates the weekly summary.
 */
export async function dbGetWeeklyGoalSummary(): Promise<WeeklyGoalSummary | null> {
  const db = readDb();
  const now = new Date();
  const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
  const monday = addDays(todayISO(), 1 - dayOfWeek);
  const sunday = addDays(monday, 6);

  const weekMissions = db.dailyMissions.filter(m => m.date >= monday && m.date <= sunday && m.submitted);
  if (weekMissions.length === 0) return null;

  const totalMinutes = weekMissions.reduce((sum, m) => sum + sumTimeLog(m.timeLog), 0);
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
  const weekMocks = db.mocks.filter(m => m.date >= monday && m.date <= sunday);
  
  const bestScore = weekMocks.reduce((max, m) => Math.max(max, m.score || 0), 0);
  const avgAccuracy = weekMocks.length > 0 
    ? weekMocks.reduce((sum, m) => sum + (m.accuracy || 0), 0) / weekMocks.length 
    : 0;

  // Goals achieved/missed this week (based on milestones updated this week)
  const achieved: string[] = [];
  const missed: string[] = [];

  for (const goal of db.goals) {
    for (const ms of goal.milestones) {
      if (ms.lastUpdated && ms.lastUpdated >= monday) {
        if (ms.completed) achieved.push(`${goal.title}: ${ms.title}`);
        else if (ms.type === 'WeeklyStudy' || ms.type === 'StudyHours') {
            // Only count time-based milestones as missed if the week/day passed
            // For simplicity, let's just track current state
        }
      }
    }
  }

  return settle({
    id: nextId(db, "weeklyReport"), // Reusing weeklyReport ID counter
    weekStartDate: monday,
    weekEndDate: sunday,
    totalHours,
    avgDailyHours: Math.round((totalHours / 7) * 10) / 10,
    sessionCount: weekMissions.length,
    mocksAttempted: weekMocks.length,
    bestMockScore: bestScore,
    avgAccuracy: Math.round(avgAccuracy * 10) / 10,
    goalCompletionRate: achieved.length > 0 ? Math.round((achieved.length / (achieved.length + missed.length || 1)) * 100) : 0,
    goalsAchieved: achieved,
    goalsMissed: missed,
    generatedAt: new Date().toISOString(),
  });
}

/**
 * Deletes a goal by ID.
 * @param id - The goal ID to delete
 * @returns Result object indicating success
 */
export async function dbDeleteGoal(id: number): Promise<DeleteResult> {
  const db = readDb();
  const before = db.goals.length;
  db.goals = db.goals.filter((g) => g.id !== id);
  writeDb(db);
  return settle({ success: db.goals.length < before });
}

// ---------------------------------------------------------------------------
// Reset (handy for debugging; not wired into the UI)
// ---------------------------------------------------------------------------

/**
 * Resets all data to seed defaults. Useful for development and testing.
 */
export function dbReset(): void {
  writeDb(buildSeedDb());
}
