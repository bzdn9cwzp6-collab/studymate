import {
  dbGetDailyMission,
  dbGetDailyMissions,
  dbCreateDailyMission,
  dbSubmitDailyMission,
  dbGetStudyHistory,
  dbGetStats,
  dbGetProgress,
  dbUpdateSelfRating,
} from "@/api-client/local-store";

export const studyStore = {
  getDailyMission: dbGetDailyMission,
  getDailyMissions: dbGetDailyMissions,
  createDailyMission: dbCreateDailyMission,
  submitDailyMission: dbSubmitDailyMission,
  getStudyHistory: dbGetStudyHistory,
  getStats: dbGetStats,
  getProgress: dbGetProgress,
  updateSelfRating: dbUpdateSelfRating,
};

export {
  dbGetDailyMission,
  dbGetDailyMissions,
  dbCreateDailyMission,
  dbSubmitDailyMission,
  dbGetStudyHistory,
  dbGetStats,
  dbGetProgress,
  dbUpdateSelfRating,
};
