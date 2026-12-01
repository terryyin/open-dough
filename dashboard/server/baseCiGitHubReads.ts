// A failed GitHub acquisition of a branch CI judgment (`./baseCiJudgment.ts`)
// as an unread judgment that says why.
import { type BaseCiJudgment, unread } from "./baseCiNearest.ts";

export function githubAcquisitionUnread(
  error: unknown,
  fallback: string,
): BaseCiJudgment {
  return unread(error instanceof Error ? error.message : fallback);
}
