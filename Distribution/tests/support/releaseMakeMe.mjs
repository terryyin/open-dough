// @ts-check
import { ReleaseBuilder } from "./releaseTestData.mjs";

// Scoped entry into the shared MakeMe release facts, for checked installer tests.
export const makeMe = {
  get aRelease() {
    return new ReleaseBuilder();
  },
};
