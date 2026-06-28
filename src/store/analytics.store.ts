import {
  dbGetReports,
  dbGetStats,
  dbGetStudyHistory,
  dbGetProgress,
} from "@/api-client/local-store";

export const analyticsStore = {
  getReports: dbGetReports,
  getStats: dbGetStats,
  getStudyHistory: dbGetStudyHistory,
  getProgress: dbGetProgress,
};

export {
  dbGetReports,
  dbGetStats,
  dbGetStudyHistory,
  dbGetProgress,
};
