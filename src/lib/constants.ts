/**
 * Application-wide constants for subjects, navigation, colors, and other enumerations.
 * Consolidates definitions that were previously scattered across multiple files.
 */

// ============================================================================
// SUBJECT DEFINITIONS
// ============================================================================

/**
 * Subject configuration for study planning.
 * Used across Dashboard, Planner, and Study pages.
 */
export const SUBJECTS_CONFIG = [
  {
    key: "reasoning" as const,
    label: "Reasoning",
    dot: "bg-blue-500",
    chip: "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/50",
  },
  {
    key: "quantAptitude" as const,
    label: "Quant Aptitude",
    dot: "bg-purple-500",
    chip: "bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800/50",
  },
  {
    key: "english" as const,
    label: "English",
    dot: "bg-green-500",
    chip: "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800/50",
  },
  {
    key: "generalAwareness" as const,
    label: "General Awareness",
    dot: "bg-amber-500",
    chip: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50",
  },
  {
    key: "mockTest" as const,
    label: "Mock / Test",
    dot: "bg-red-500",
    chip: "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800/50",
  },
  {
    key: "revision" as const,
    label: "Revision",
    dot: "bg-teal-500",
    chip: "bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 border-teal-200 dark:border-teal-800/50",
  },
] as const;

/**
 * Type representing valid subject keys
 */
export type SubjectKey = typeof SUBJECTS_CONFIG[number]["key"];

// ============================================================================
// NAVIGATION ITEMS
// ============================================================================

/**
 * Main navigation menu items
 */
export const NAV_ITEMS = [
  { name: "Dashboard", path: "/", icon: "LayoutDashboard" },
  { name: "Planner", path: "/planner", icon: "CalendarDays" },
  { name: "Study", path: "/study", icon: "Timer" },
  { name: "Mocks", path: "/mocks", icon: "FileText" },
  { name: "Analytics", path: "/analytics", icon: "BarChart3" },
  { name: "Strength Map", path: "/strength-map", icon: "Map" },
  { name: "Settings", path: "/settings", icon: "Settings" },
] as const;

// ============================================================================
// PAGE TITLES
// ============================================================================

/**
 * Page title mapping for header display
 */
export const PAGE_TITLES: Record<string, string> = {
  "/": "Today's Mission",
  "/planner": "My Plan",
  "/study": "Study",
  "/mocks": "Mocks",
  "/analytics": "Analytics",
  "/strength-map": "Strength Map",
  "/settings": "Settings",
};

// ============================================================================
// PRIORITY COLORS
// ============================================================================

/**
 * Color scheme for different priority levels
 */
export const PRIORITY_COLORS = {
  high: "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800/50",
  medium: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50",
  low: "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800/50",
} as const;

/**
 * Type for priority levels
 */
export type PriorityLevel = keyof typeof PRIORITY_COLORS;

// ============================================================================
// STRENGTH MAP LEVELS
// ============================================================================

/**
 * Configuration for strength/mastery levels
 */
export const STRENGTH_LEVELS = {
  strong: {
    label: "Strong",
    short: "S",
    color: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50",
    dot: "bg-emerald-500",
  },
  average: {
    label: "Average",
    short: "A",
    color: "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/50",
    dot: "bg-blue-500",
  },
  needs_revision: {
    label: "Needs Revision",
    short: "R",
    color: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50",
    dot: "bg-amber-500",
  },
  weak: {
    label: "Weak",
    short: "W",
    color: "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800/50",
    dot: "bg-red-500",
  },
} as const;

/**
 * Type for strength level keys
 */
export type StrengthLevel = keyof typeof STRENGTH_LEVELS;

/**
 * Cycle order for strength levels
 */
export const STRENGTH_LEVEL_CYCLE: StrengthLevel[] = [
  "strong",
  "average",
  "needs_revision",
  "weak",
];

// ============================================================================
// MOCK TEST TYPES
// ============================================================================

/**
 * Types of mock tests
 */
export const MOCK_TYPES = [
  { value: "full_mock" as const, label: "Full Mock" },
  { value: "sectional" as const, label: "Sectional" },
] as const;

/**
 * Types of exam patterns
 */
export const EXAM_TYPES = [
  { value: "prelims" as const, label: "Prelims" },
  { value: "mains" as const, label: "Mains" },
] as const;

// ============================================================================
// BACKLOG SUBJECT OPTIONS
// ============================================================================

/**
 * Subject options for backlog items
 */
export const BACKLOG_SUBJECT_OPTIONS = [
  { value: "reasoning" as const, label: "Reasoning" },
  { value: "quant" as const, label: "Quant Aptitude" },
  { value: "english" as const, label: "English" },
  { value: "general_awareness" as const, label: "General Awareness" },
  { value: "mock" as const, label: "Mock / Test" },
] as const;

/**
 * Type for backlog subject keys
 */
export type BacklogSubject = typeof BACKLOG_SUBJECT_OPTIONS[number]["value"];

// ============================================================================
// PREDEFINED TASKS
// ============================================================================

/**
 * Default task templates for each subject
 */
export const PREDEFINED_TASKS: Record<SubjectKey, string[]> = {
  reasoning: [
    "1 Class Lecture",
    "3-4 Set Puzzles/SA (Mains)",
    "Mix Ques. Practice (Mains)",
    "1 Sectional Mock (Prelims)",
    "Clubbed Question Practice",
    "YT Practice Class",
  ],
  quantAptitude: [
    "1 Revision Class",
    "3-4 Set DI (Prelims)",
    "25 Ques. Speed Math (Prelims)",
    "12-15 Arithmetic Ques. (prelims)",
    "8-10 Arithmetic Ques. (Mains)",
    "DI (caselet/Missing/Advanced)",
    "YT Practice Class",
  ],
  english: [
    "Editorials + Vocab (Classes)",
    "1 Set of RC / Reading Article",
    "1-2 Set of Para jumbles/Cloze Test",
    "Error detection drills",
    "Para jumble practice",
    "Grammar practice",
  ],
  generalAwareness: [
    "Today's Current Affairs",
    "Revision of Banking Awareness",
    "Static GK review",
    "Government schemes revision",
  ],
  mockTest: [
    "Full Mock (Prelims)",
    "Full Mock (Mains)",
    "Sectional - Reasoning",
    "Sectional - Quant",
    "Sectional - English",
    "Sectional - General Awareness",
    "Mock review and analysis",
  ],
  revision: [
    "Revision notes review",
    "Formula sheet revision",
    "Mock mistake revision",
    "Topic-wise revision",
  ],
};

// ============================================================================
// MOTIVATIONAL QUOTES
// ============================================================================

/**
 * Motivational quotes for dashboard display (rotated daily)
 */
export const MOTIVATIONAL_QUOTES = [
  "Every expert was once a beginner. Keep going.",
  "Success is the sum of small efforts repeated day in and day out.",
  "Discipline is choosing what you want most over what you want now.",
  "You are one good study session away from a different life.",
  "Motivation gets you started. Habit keeps you going.",
  "Hard work beats talent when talent doesn't work hard.",
  "The pain you feel today will be the strength you feel tomorrow.",
  "Don't stop when you're tired. Stop when you're done.",
] as const;

// ============================================================================
// SUBJECT MAPPING
// ============================================================================

/**
 * Maps subject keys between different naming conventions
 * Used for API interactions and data storage
 */
export const SUBJECT_KEY_MAP: Record<string, string> = {
  reasoning: "reasoningSelf",
  quantAptitude: "quantSelf",
  english: "englishSelf",
  generalAwareness: "gaSelf",
  mockTest: "mockTest",
  revision: "revision",
};

/**
 * Maps backlog subjects to study subject keys
 */
export const BACKLOG_TO_SUBJECT_MAP: Record<BacklogSubject, SubjectKey> = {
  reasoning: "reasoning",
  quant: "quantAptitude",
  english: "english",
  general_awareness: "generalAwareness",
  mock: "mockTest",
};

/**
 * Maps study subject keys to backlog subjects (reverse mapping)
 */
export const SUBJECT_TO_BACKLOG_MAP: Record<SubjectKey, BacklogSubject> = {
  reasoning: "reasoning",
  quantAptitude: "quant",
  english: "english",
  generalAwareness: "general_awareness",
  mockTest: "mock",
  revision: "reasoning",
};
