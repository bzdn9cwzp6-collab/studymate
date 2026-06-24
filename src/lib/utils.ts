/**
 * General utility functions used throughout the application.
 * For subject-related constants, see constants.ts
 * For time formatting utilities, see time-utils.ts
 * For task utilities, see task-utils.ts
 */

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatSeconds } from "./time-utils";

// Re-export time utilities for backward compatibility
export { formatTime, formatHours, formatSeconds, formatStopwatch } from "./time-utils";

/**
 * Combines classnames using clsx and tailwind-merge.
 * Merges Tailwind classes intelligently to handle conflicting utilities.
 * 
 * @param inputs - Class names to combine
 * @returns Merged class string
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Gets today's date in ISO 8601 format (YYYY-MM-DD).
 * 
 * @returns Today's date as string
 */
export function todayISO(): string {
  // Use local date components to avoid UTC offset issues (toISOString uses UTC)
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`}

/**
 * Gets a time-appropriate greeting for the given name.
 * Uses current time to determine morning/afternoon/evening.
 * 
 * @param name - User's name
 * @returns Greeting string (e.g., "Good morning, John")
 */
export function greetingFor(name: string): string {
  const hour = new Date().getHours();
  const time = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  return `Good ${time}, ${name}`;
}

/**
 * Subject color definitions (for backward compatibility).
 * New code should use SUBJECT_COLORS from constants.ts
 */
export const SUBJECT_COLORS: Record<string, { text: string; bg: string; border: string; dot: string }> = {
  reasoning: {
    text: "text-blue-700 dark:text-blue-400",
    bg: "bg-blue-50 dark:bg-blue-950/30",
    border: "border-blue-200 dark:border-blue-800/50",
    dot: "bg-blue-500",
  },
  quantAptitude: {
    text: "text-purple-700 dark:text-purple-400",
    bg: "bg-purple-50 dark:bg-purple-950/30",
    border: "border-purple-200 dark:border-purple-800/50",
    dot: "bg-purple-500",
  },
  english: {
    text: "text-green-700 dark:text-green-400",
    bg: "bg-green-50 dark:bg-green-950/30",
    border: "border-green-200 dark:border-green-800/50",
    dot: "bg-green-500",
  },
  generalAwareness: {
    text: "text-amber-700 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-950/30",
    border: "border-amber-200 dark:border-amber-800/50",
    dot: "bg-amber-500",
  },
  mockTest: {
    text: "text-red-700 dark:text-red-400",
    bg: "bg-red-50 dark:bg-red-950/30",
    border: "border-red-200 dark:border-red-800/50",
    dot: "bg-red-500",
  },
  revision: {
    text: "text-teal-700 dark:text-teal-400",
    bg: "bg-teal-50 dark:bg-teal-950/30",
    border: "border-teal-200 dark:border-teal-800/50",
    dot: "bg-teal-500",
  },
};

/**
 * Subject label mapping (for backward compatibility).
 * New code should use SUBJECTS_CONFIG from constants.ts
 */
export const SUBJECT_LABELS: Record<string, string> = {
  reasoning: "Reasoning",
  quantAptitude: "Quant Aptitude",
  english: "English",
  generalAwareness: "General Awareness",
  mockTest: "Mock / Test",
  revision: "Revision",
};

/**
 * Formats minutes to seconds format string (backward compatibility).
 * Uses formatSeconds from time-utils.
 * 
 * @param minutes - Duration in minutes
 * @returns Formatted string (e.g., "1h 30m 45s")
 */
export function formatTimeMinutes(minutes: number): string {
  return formatSeconds(minutes * 60);
}