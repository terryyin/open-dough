// The history of a read that names every Done session the machine keeps.
import { latestLimit, type SessionHistory } from "../../src/sessionHistory.ts";

export const everyDoneSession: SessionHistory = {
  keys: new Set(),
  latest: latestLimit,
};
