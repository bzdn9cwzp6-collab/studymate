import {
  dbGetMe,
  dbUpdateSelfRating,
  dbReset,
} from "@/api-client/local-store";

export const settingsStore = {
  getMe: dbGetMe,
  updateSelfRating: dbUpdateSelfRating,
  reset: dbReset,
};

export {
  dbGetMe,
  dbUpdateSelfRating,
  dbReset,
};
