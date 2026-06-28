import {
  dbGetMe,
  dbReset,
} from "@/api-client/local-store";

export const userStore = {
  getMe: dbGetMe,
  reset: dbReset,
};

export {
  dbGetMe,
  dbReset,
};
