export const ERROR_MESSAGES = {
  STORAGE_ERROR: "Failed to save data. Please check your browser storage settings.",
  IMPORT_ERROR: "Failed to import data. The file format may be invalid.",
  EXPORT_ERROR: "Failed to export data. Please try again.",
  NETWORK_ERROR: "Connection failed. Please check your internet connection.",
  SAVE_ERROR: "Failed to save changes. Please try again.",
  DELETE_ERROR: "Failed to delete item. Please try again.",
  UPDATE_ERROR: "Failed to update item. Please try again.",
  CREATE_ERROR: "Failed to create item. Please try again.",
  UNKNOWN_ERROR: "Something went wrong. Please try again.",
  VALIDATION_ERROR: "Please check your input and try again.",
  QUOTA_EXCEEDED: "Storage limit reached. Please clear some data or contact support.",
  CORRUPTED_DATA: "Data is corrupted. Resetting to default values.",
} as const;

export type ErrorMessageKey = keyof typeof ERROR_MESSAGES;

export function getErrorMessage(key: ErrorMessageKey): string {
  return ERROR_MESSAGES[key];
}