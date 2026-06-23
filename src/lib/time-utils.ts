/**
 * Time formatting and conversion utilities.
 * Consolidates time-related functions and provides a unified interface.
 */

/**
 * Formats time duration in minutes to a readable string.
 * Format: "1h 30m" or "30m" or "2h"
 * 
 * @param minutes - Duration in minutes
 * @returns Formatted time string (e.g., "1h 30m")
 */
export function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Formats time duration in minutes to hours decimal.
 * Format: "2.5h"
 * 
 * @param minutes - Duration in minutes
 * @returns Formatted time string in hours (e.g., "2.5h")
 */
export function formatHours(minutes: number): string {
  return `${(minutes / 60).toFixed(1)}h`;
}

/**
 * Formats time duration in seconds to a readable string.
 * Format: "1h 30m 45s" or "30m 45s" or "45s"
 * 
 * @param seconds - Duration in seconds
 * @returns Formatted time string (e.g., "1h 30m 45s")
 */
export function formatSeconds(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  const parts: string[] = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0 || h > 0) parts.push(`${m}m`);
  if (s > 0 || parts.length === 0) parts.push(`${s}s`);

  return parts.join(" ");
}

/**
 * Converts minutes to seconds.
 * 
 * @param minutes - Duration in minutes
 * @returns Duration in seconds
 */
export function minutesToSeconds(minutes: number): number {
  return minutes * 60;
}

/**
 * Converts seconds to minutes.
 * 
 * @param seconds - Duration in seconds
 * @returns Duration in minutes
 */
export function secondsToMinutes(seconds: number): number {
  return seconds / 60;
}

/**
 * Parses time format and returns total seconds.
 * Handles formats like "1h 30m 45s" or "30m" or "45s"
 * 
 * @param timeString - Time string to parse
 * @returns Total seconds
 */
export function parseTimeString(timeString: string): number {
  let seconds = 0;
  const matches = timeString.match(/(\d+)([hms])/g);

  if (!matches) return 0;

  for (const match of matches) {
    const value = parseInt(match);
    const unit = match.slice(-1);

    switch (unit) {
      case "h":
        seconds += value * 3600;
        break;
      case "m":
        seconds += value * 60;
        break;
      case "s":
        seconds += value;
        break;
    }
  }

  return seconds;
}

/**
 * Formats a time duration for display as HH:MM:SS (stopwatch format).
 * 
 * @param seconds - Duration in seconds
 * @returns Formatted time string (e.g., "01:23:45")
 */
export function formatStopwatch(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

/**
 * Formats minutes to "X hours" or "X hours and Y minutes" for reports.
 * Used in analytics and reporting features.
 * 
 * @param minutes - Duration in minutes
 * @returns Formatted string for display
 */
export function formatMinutesVerbose(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) return `${mins} minute${mins !== 1 ? "s" : ""}`;
  if (mins === 0) return `${hours} hour${hours !== 1 ? "s" : ""}`;

  return `${hours} hour${hours !== 1 ? "s" : ""} and ${mins} minute${mins !== 1 ? "s" : ""}`;
}

/**
 * Gets the abbreviation for a time unit.
 * Used in compact display contexts.
 * 
 * @param unit - Time unit ("second", "minute", "hour", "day")
 * @returns Abbreviated form ("s", "m", "h", "d")
 */
export function abbreviateTimeUnit(unit: "second" | "minute" | "hour" | "day"): string {
  return unit[0];
}
