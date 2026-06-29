/**
 * Goal utility functions for milestone progress calculations.
 * Consolidates logic that was previously duplicated across multiple components.
 */

import type { Goal, Milestone } from "@/types";

/**
 * Calculates overall progress percentage for a goal based on its milestones.
 * 
 * @param goal - The goal to calculate progress for
 * @returns Progress percentage (0-100)
 */
export function getOverallProgress(goal: Goal): number {
  if (goal.milestones.length === 0) return 0;
  const totalPercent = goal.milestones.reduce((sum, m) => {
    const pct = m.targetValue && m.targetValue > 0
      ? Math.min(100, (m.currentProgress / m.targetValue) * 100)
      : m.completed ? 100 : 0;
    return sum + pct;
  }, 0);
  return Math.round(totalPercent / goal.milestones.length);
}

/**
 * Task utility functions for parsing, formatting, and managing task data.
 * Consolidates logic that was previously duplicated across multiple pages.
 */

import type { DailyMission, PlanDay, TimeLog } from "@/api-client";
import { SUBJECTS_CONFIG, type SubjectKey } from "./constants";

/**
 * Task separator pattern used throughout the app.
 * Tasks are separated by semicolons or commas.
 */
const TASK_SEPARATOR_PATTERN = /;|,/;

/**
 * Creates a unique key for a task combining subject and item.
 * Format: `{subject}|||{item}`
 * 
 * @param subject - The subject key (e.g., "reasoning")
 * @param item - The task item description
 * @returns A unique task key
 */
export function makeTaskKey(subject: string, item: string): string {
  return `${subject}|||${item}`;
}

/**
 * Parses a raw task string (semicolon or comma-separated) into an array of task items.
 * Handles whitespace trimming and empty item filtering.
 * 
 * @param taskString - Raw task string (e.g., "Task 1; Task 2, Task 3")
 * @returns Array of trimmed, non-empty task items
 */
export function parseTaskString(taskString: string | null | undefined): string[] {
  if (!taskString) return [];
  return taskString
    .split(TASK_SEPARATOR_PATTERN)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Counts the total number of tasks in a plan day across all subjects.
 * 
 * @param day - The plan day object
 * @returns Total count of tasks for the day
 */
export function countDayTasks(day: PlanDay): number {
  let total = 0;
  for (const subject of SUBJECTS_CONFIG) {
    const taskText = day[subject.key as keyof PlanDay] as string | null | undefined;
    if (!taskText) continue;
    total += parseTaskString(taskText).length;
  }
  return total;
}

/**
 * Gets all tasks for a daily mission formatted as an array of task objects.
 * 
 * @param mission - The daily mission
 * @param filterDone - Whether to filter out completed tasks (default: false)
 * @returns Array of task objects with subject, label, and item
 */
export function getMissionTasks(
  mission: DailyMission | null | undefined,
  filterDone = false
): Array<{ subject: SubjectKey; label: string; item: string }> {
  if (!mission?.tasks) return [];

  const doneKeys = filterDone ? new Set(mission.doneTasks ?? []) : null;

  return SUBJECTS_CONFIG.flatMap((subj) => {
    const taskText = mission.tasks?.[subj.key as keyof typeof mission.tasks];
    if (!taskText) return [];

    const tasks = parseTaskString(taskText).map((item) => ({
      subject: subj.key,
      label: subj.label,
      item,
    }));

    if (doneKeys) {
      return tasks.filter((task) => !doneKeys.has(makeTaskKey(task.subject, task.item)));
    }
    return tasks;
  });
}

/**
 * Calculates task completion statistics for a mission.
 * 
 * @param mission - The daily mission
 * @returns Object with total tasks count, completed count, and percentage
 */
export function getTaskStats(mission: DailyMission | null | undefined) {
  if (!mission?.tasks) {
    return { total: 0, done: 0, percentage: 0 };
  }

  const allTasks = getMissionTasks(mission, false);
  const doneKeys = new Set(mission.doneTasks ?? []);
  const done = allTasks.filter((task) => doneKeys.has(makeTaskKey(task.subject, task.item)))
    .length;

  return {
    total: allTasks.length,
    done,
    percentage: allTasks.length > 0 ? Math.round((done / allTasks.length) * 100) : 0,
  };
}

/**
 * Gets the time logged for a specific task.
 * 
 * @param mission - The daily mission
 * @param subject - The subject key
 * @param item - The task item
 * @returns Time logged in seconds
 */
export function getTaskTime(
  mission: DailyMission | null | undefined,
  subject: string,
  item: string
): number {
  if (!mission?.taskTimeLog) return 0;
  const taskKey = makeTaskKey(subject, item);
  return mission.taskTimeLog[taskKey] ?? 0;
}

/**
 * Sums up all time logged for a mission across all tasks.
 * 
 * @param timeLog - The time log object from a daily mission
 * @returns Total time in seconds
 */
/**
 * Sums all time values from a time log object.
 * Handles TimeLog objects with optional numeric properties.
 * 
 * @param timeLog - TimeLog object or Record with optional numeric properties
 * @returns Total time in minutes
 */
export function sumTimeLog(timeLog?: TimeLog | Record<string, number>): number {
  if (!timeLog) return 0;
  const values = Object.values(timeLog) as Array<number | string | null | undefined>;
  return values.reduce<number>((sum, value) => {
    const numeric = typeof value === "number" ? value : Number(value ?? 0);
    return sum + (Number.isFinite(numeric) ? numeric : 0);
  }, 0);
}

/**
 * Sums up time for a specific subject within a mission.
 * 
 * @param mission - The daily mission
 * @param subject - The subject key
 * @returns Total time for the subject in seconds
 */
export function getSubjectTime(mission: DailyMission | null | undefined, subject: string): number {
  if (!mission?.taskTimeLog) return 0;
  const tasks = getMissionTasks(mission, false);
  const subjectTasks = tasks.filter((t) => t.subject === subject);
  return subjectTasks.reduce((sum, task) => {
    return sum + getTaskTime(mission, task.subject, task.item);
  }, 0);
}

/**
 * Creates a payload object for updating plan day tasks.
 * Converts task items array into semicolon-separated string.
 * 
 * @param editValues - Dictionary of subject keys to task items
 * @returns Payload ready for API update
 */
export function createPlanDayPayload(
  editValues: Record<string, string[]>
): Record<string, string | null> {
  const payload: Record<string, string | null> = {};

  for (const subject of SUBJECTS_CONFIG) {
    const items = editValues[subject.key] ?? [];
    payload[subject.key] = items.length > 0 ? items.join("; ") : null;
  }

  return payload;
}
