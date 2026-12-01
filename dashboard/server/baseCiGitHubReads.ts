// A failed GitHub acquisition of a branch CI judgment (`./baseCiJudgment.ts`)
// as an unread judgment that says why.
import {
  GitHubAcquisitionFailed,
  GitHubAcquisitionHeld,
} from "../../Distribution/src/skills/dough-execute-plan/scripts/ci-github-actions.mjs";
import { type BaseCiJudgment, unread } from "./baseCiNearest.ts";

export function githubAcquisitionUnread(
  error: unknown,
  fallback: string,
): BaseCiJudgment {
  if (error instanceof GitHubAcquisitionHeld)
    return unread(
      `GitHub directed a wait of ${String(error.waitSeconds)} s before the next request`,
    );
  if (error instanceof GitHubAcquisitionFailed) return unread(error.message);
  return unread(error instanceof Error ? error.message : fallback);
}
