import {
  dbGetGoals,
  dbCreateGoal,
  dbUpdateGoal,
  dbDeleteGoal,
  dbAddMilestone,
  dbUpdateMilestone,
  dbDeleteMilestone,
  dbRefreshAllGoals,
  dbGetWeeklyGoalSummary,
} from "@/api-client/local-store";

export const goalsStore = {
  getGoals: dbGetGoals,
  createGoal: dbCreateGoal,
  updateGoal: dbUpdateGoal,
  deleteGoal: dbDeleteGoal,
  addMilestone: dbAddMilestone,
  updateMilestone: dbUpdateMilestone,
  deleteMilestone: dbDeleteMilestone,
  refreshAllGoals: dbRefreshAllGoals,
  getWeeklyGoalSummary: dbGetWeeklyGoalSummary,
};

export {
  dbGetGoals,
  dbCreateGoal,
  dbUpdateGoal,
  dbDeleteGoal,
  dbAddMilestone,
  dbUpdateMilestone,
  dbDeleteMilestone,
  dbRefreshAllGoals,
  dbGetWeeklyGoalSummary,
};
