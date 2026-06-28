import {
  dbGetStudyPlan,
  dbUpdatePlanDay,
  dbCreatePlanDay,
  dbGetBacklogs,
  dbCreateBacklog,
  dbDeleteBacklog,
} from "@/api-client/local-store";

export const plannerStore = {
  getStudyPlan: dbGetStudyPlan,
  updatePlanDay: dbUpdatePlanDay,
  createPlanDay: dbCreatePlanDay,
  getBacklogs: dbGetBacklogs,
  createBacklog: dbCreateBacklog,
  deleteBacklog: dbDeleteBacklog,
};

export {
  dbGetStudyPlan,
  dbUpdatePlanDay,
  dbCreatePlanDay,
  dbGetBacklogs,
  dbCreateBacklog,
  dbDeleteBacklog,
};
