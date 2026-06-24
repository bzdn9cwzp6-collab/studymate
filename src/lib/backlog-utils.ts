/**
 * backlog-utils.ts
 *
 * Utility functions for automatic backlog task generation with duplicate prevention.
 * Handles synchronization between daily missions and backlogs, ensuring that incomplete
 * tasks from past dates are automatically added to the backlog exactly once.
 *
 * Key responsibilities:
 * - Generate unique identifiers for tasks
 * - Detect existing backlog entries
 * - Prevent duplicate backlog creation
 * - Synchronize backlog when tasks are marked as completed
 */

import type { Backlog, BacklogPriority, BacklogSubject, DailyMission } from "@/api-client/api.schemas";
import { SUBJECT_TO_BACKLOG_MAP, type SubjectKey } from "./constants";

/**
 * Creates a unique identifier for a task that can be used for duplicate detection.
 * Format: `{date}|||{subject}|||{taskItem}`
 *
 * This composite key ensures that the same task on the same date with the same subject
 * is never added to backlog more than once, even across multiple app sessions or page refreshes.
 *
 * @param date - The task's due date (ISO format: YYYY-MM-DD)
 * @param subject - The subject key (e.g., "reasoning", "quantAptitude")
 * @param taskItem - The task description/item
 * @returns A unique identifier for the task
 */
export function generateTaskBacklogKey(date: string, subject: SubjectKey, taskItem: string): string {
  return `${date}|||${subject}|||${taskItem}`;
}

/**
 * Parses a task backlog key to extract its components.
 * Reverse operation of generateTaskBacklogKey.
 *
 * @param key - The composite task key
 * @returns An object with date, subject, and taskItem, or null if key is invalid
 */
export function parseTaskBacklogKey(
  key: string
): { date: string; subject: SubjectKey; taskItem: string } | null {
  const parts = key.split("|||");
  if (parts.length !== 3) return null;
  return { date: parts[0], subject: parts[1] as SubjectKey, taskItem: parts[2] };
}

/**
 * Generates all unique backlog keys for existing backlogs.
 * Used to check for duplicate entries when creating new backlogs.
 *
 * @param backlogs - Array of backlog items
 * @returns Set of unique identifiers for existing backlogs
 */
export function generateExistingBacklogKeys(backlogs: Backlog[]): Set<string> {
  return new Set(
    backlogs
      .filter((b) => !b.resolved) // Only count unresolved backlogs
      .map((b) => {
        // Try to reconstruct the task key from the backlog
        // Format: subject|||date|||missedTask
        return `${b.date}|||${b.subject}|||${b.missedTask}`;
      })
  );
}

/**
 * Checks if a backlog entry already exists for a given task.
 * Used to prevent duplicate backlog creation.
 *
 * @param date - The task's due date
 * @param subject - The subject key
 * @param taskItem - The task description
 * @param existingBacklogKeys - Set of existing backlog keys (pre-computed for efficiency)
 * @returns true if a backlog entry already exists, false otherwise
 */
export function backlogEntryExists(
  date: string,
  subject: SubjectKey,
  taskItem: string,
  existingBacklogKeys: Set<string>
): boolean {
  // Reconstruct the backlog key in the same format as generateExistingBacklogKeys
  const backlogKey = `${date}|||${subject}|||${taskItem}`;
  return existingBacklogKeys.has(backlogKey);
}

/**
 * Converts a study plan subject to a backlog subject.
 * Maps SubjectKey types to BacklogSubject types.
 *
 * @param subject - The subject key from study plan
 * @returns The corresponding backlog subject
 */
export function mapSubjectToBacklog(subject: SubjectKey): BacklogSubject {
  return SUBJECT_TO_BACKLOG_MAP[subject] ?? ("reasoning" as BacklogSubject);
}

/**
 * Determines the appropriate priority for a backlog task.
 * Logic:
 * - If task is from yesterday or earlier: HIGH priority
 * - If task is from today: MEDIUM priority (should not happen in normal flow)
 * - Default: HIGH priority
 *
 * @param taskDate - The task's original due date (ISO format)
 * @param currentDate - The current date (ISO format)
 * @returns The appropriate priority level
 */
export function determinePriority(taskDate: string, currentDate: string): BacklogPriority {
  // If task date is before today, it's high priority (already missed)
  if (taskDate < currentDate) {
    return "high";
  }
  return "high"; // Default to high for consistency
}

/**
 * Parses a task string (semicolon or comma-separated) into individual tasks.
 * Handles whitespace trimming and filters out empty items.
 *
 * @param taskString - Raw task string (e.g., "Task 1; Task 2, Task 3")
 * @returns Array of trimmed, non-empty task items
 */
export function parseTaskString(taskString: string | null | undefined): string[] {
  if (!taskString) return [];
  return taskString
    .split(/;|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Identifies incomplete tasks from a daily mission.
 * Returns tasks that are not in the doneTasks list.
 *
 * @param mission - The daily mission to analyze
 * @returns Array of incomplete task objects with subject, taskItem, and backlogSubject
 */
export function getIncompleteTasksFromMission(
  mission: DailyMission
): Array<{
  subject: SubjectKey;
  taskItem: string;
  backlogSubject: BacklogSubject;
}> {
  if (!mission?.tasks) return [];

  const doneKeys = new Set(mission.doneTasks ?? []);
  const incompleteTasks: Array<{
    subject: SubjectKey;
    taskItem: string;
    backlogSubject: BacklogSubject;
  }> = [];

  const subjects: SubjectKey[] = [
    "reasoning",
    "quantAptitude",
    "english",
    "generalAwareness",
    "mockTest",
    "revision",
  ];

  subjects.forEach((subject) => {
    const taskString = mission.tasks?.[subject as keyof typeof mission.tasks];
    if (!taskString) return;

    parseTaskString(taskString).forEach((taskItem) => {
      const taskKey = `${subject}|||${taskItem}`;
      if (!doneKeys.has(taskKey)) {
        incompleteTasks.push({
          subject,
          taskItem,
          backlogSubject: mapSubjectToBacklog(subject),
        });
      }
    });
  });

  return incompleteTasks;
}

/**
 * Safely creates a backlog entry for an incomplete task if it doesn't already exist.
 * This function is idempotent - it will not create duplicates even if called multiple times.
 *
 * @param task - The incomplete task object
 * @param mission - The daily mission containing the task
 * @param existingBacklogKeys - Set of existing backlog keys
 * @param createFn - Function to create a backlog (injected for testability)
 * @returns true if a new backlog was created, false if it already existed
 */
export function createBacklogIfAbsent(
  task: {
    subject: SubjectKey;
    taskItem: string;
    backlogSubject: BacklogSubject;
  },
  mission: DailyMission,
  existingBacklogKeys: Set<string>,
  createFn: (missedTask: string, subject: BacklogSubject, priority: BacklogPriority, date: string) => void
): boolean {
  // Check if this backlog already exists
  if (backlogEntryExists(mission.date, task.subject, task.taskItem, existingBacklogKeys)) {
    return false; // Already exists, skip
  }

  // Create the backlog entry
  const priority = determinePriority(mission.date, new Date().toISOString().split("T")[0]);
  createFn(task.taskItem, task.backlogSubject, priority, mission.date);

  return true; // Created successfully
}

/**
 * Synchronizes backlogs with incomplete tasks from a daily mission.
 * Automatically creates backlog entries for any incomplete tasks from past dates.
 *
 * Ensures:
 * - Tasks from dates before today are backed up to backlog
 * - Duplicate entries are prevented
 * - The operation is idempotent (safe to call multiple times)
 *
 * @param mission - The daily mission to process
 * @param existingBacklogKeys - Set of existing backlog keys
 * @param today - Current date in ISO format (default: today)
 * @param createFn - Function to create a backlog (injected for testability)
 * @returns Number of new backlogs created
 */
export function syncBacklogsForMission(
  mission: DailyMission,
  existingBacklogKeys: Set<string>,
  today: string = new Date().toISOString().split("T")[0],
  createFn: (missedTask: string, subject: BacklogSubject, priority: BacklogPriority, date: string) => void
): number {
  // Only process missions from past dates
  if (mission.date >= today) {
    return 0; // Today's or future missions don't get backlogs
  }

  const incompleteTasks = getIncompleteTasksFromMission(mission);
  let created = 0;

  incompleteTasks.forEach((task) => {
    if (createBacklogIfAbsent(task, mission, existingBacklogKeys, createFn)) {
      created++;
      // Add to the set to prevent re-creation in the same session
      const backlogKey = `${mission.date}|||${task.backlogSubject}|||${task.taskItem}`;
      existingBacklogKeys.add(backlogKey);
    }
  });

  return created;
}

/**
 * Removes a task from backlog when it's marked as completed.
 * Marks the backlog entry as resolved.
 *
 * @param mission - The daily mission
 * @param subject - The subject of the completed task
 * @param taskItem - The completed task description
 * @param backlogs - Array of backlog entries
 * @param resolveFn - Function to resolve/mark backlog as completed (injected for testability)
 * @returns true if a backlog was resolved, false if no matching backlog found
 */
export function removeTaskFromBacklog(
  mission: DailyMission,
  subject: SubjectKey,
  taskItem: string,
  backlogs: Backlog[],
  resolveFn: (backlogId: number) => void
): boolean {
  const backlogSubject = mapSubjectToBacklog(subject);
  
  // Find matching unresolved backlog entries
  const matchingBacklog = backlogs.find(
    (b) =>
      !b.resolved &&
      b.date === mission.date &&
      b.subject === backlogSubject &&
      b.missedTask === taskItem
  );

  if (matchingBacklog) {
    resolveFn(matchingBacklog.id);
    return true;
  }

  return false;
}

/**
 * Performs a full synchronization of backlogs across all daily missions.
 * Idempotent operation that safely creates backlogs for incomplete past tasks.
 *
 * This is the main entry point for backlog synchronization and should be called:
 * - On app startup (from readDb)
 * - When missions are submitted
 * - When the app detects date changes
 *
 * @param missions - Array of all daily missions
 * @param backlogs - Array of existing backlogs
 * @param today - Current date in ISO format
 * @param createFn - Function to create a backlog
 * @returns Number of new backlogs created during synchronization
 */
export function syncAllBacklogs(
  missions: DailyMission[],
  backlogs: Backlog[],
  today: string,
  createFn: (missedTask: string, subject: BacklogSubject, priority: BacklogPriority, date: string) => void
): number {
  const existingBacklogKeys = generateExistingBacklogKeys(backlogs);
  let totalCreated = 0;

  // Process only past missions
  const pastMissions = missions.filter((m) => m.date < today);
  
  pastMissions.forEach((mission) => {
    const created = syncBacklogsForMission(mission, existingBacklogKeys, today, createFn);
    totalCreated += created;
  });

  return totalCreated;
}
