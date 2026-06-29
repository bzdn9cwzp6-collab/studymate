import { ERROR_MESSAGES, ErrorMessageKey } from "@/constants/error-messages";

export interface AppError {
  message: string;
  code?: string;
  timestamp: string;
}

export function logError(error: Error | unknown, context?: string): AppError {
  const err = error instanceof Error ? error : new Error(String(error));
  const appError: AppError = {
    message: err.message,
    code: err.name,
    timestamp: new Date().toISOString(),
  };
  
  if (context) {
    console.error(`[StudyMate${context ? ` - ${context}` : ""}]`, appError);
  } else {
    console.error("[StudyMate Error]", appError);
  }
  
  return appError;
}

export function parseError(error: unknown): AppError {
  if (error instanceof Error) {
    return {
      message: error.message,
      code: error.name,
      timestamp: new Date().toISOString(),
    };
  }
  
  if (typeof error === "string") {
    return {
      message: error,
      timestamp: new Date().toISOString(),
    };
  }
  
  return {
    message: ERROR_MESSAGES.UNKNOWN_ERROR,
    timestamp: new Date().toISOString(),
  };
}

export function getUserFriendlyMessage(error: unknown, fallbackKey: ErrorMessageKey = "UNKNOWN_ERROR"): string {
  const parsed = parseError(error);
  
  if (parsed.message.includes("quota")) {
    return ERROR_MESSAGES.QUOTA_EXCEEDED;
  }
  
  if (parsed.message.includes("JSON")) {
    return ERROR_MESSAGES.CORRUPTED_DATA;
  }
  
  if (parsed.message.includes("network") || parsed.message.includes("fetch")) {
    return ERROR_MESSAGES.NETWORK_ERROR;
  }
  
  return ERROR_MESSAGES[fallbackKey] || parsed.message;
}