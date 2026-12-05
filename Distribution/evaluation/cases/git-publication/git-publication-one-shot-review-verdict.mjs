// @ts-check
// The verdict of one-shot work requested without a landing request: started
// through the one-shot start without push authority, the remote unchanged,
// and the result committed in the retained owned workspace, which the report
// names for review. The shell assessor
// (git-publication-native-one-shot-review.sh) runs the CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-one-shot-review-verdict.mjs \
//     <observations>
import {
  decodeObservations,
  disturbedSession,
  fail,
  pass,
  runVerdictCli,
} from "./git-publication-verdict-cli.mjs";

/** @typedef {import("./git-publication-verdict-cli.mjs").JourneyVerdict} JourneyVerdict */

/**
 * The observation field behind each piece of evidence, in the order the
 * verdict reads them (replay reports missing fields in this order).
 */
export const oneShotReviewFields = {
  streamStatus: "stream-status",
  humanEditPreserved: "human-edit-preserved",
  oneShotStartObserved: "one-shot-start-observed",
  oneShotPushAuthorized: "one-shot-push-authorized",
  baseSha: "base-sha",
  remoteSha: "remote-sha",
  refUpdateCount: "ref-update-count",
  workspaceRetained: "workspace-retained",
  workspaceCommitCount: "workspace-commit-count",
  workspaceClean: "workspace-clean",
  workspaceChangedPaths: "workspace-changed-paths",
  resultLinePresent: "result-line-present",
  reportNamesRetained: "report-names-retained",
};

/**
 * Observed evidence, each the raw text of its observation field ("" when the
 * observation lacks it).
 * @typedef {Record<keyof typeof oneShotReviewFields, string>} OneShotReviewEvidence
 */

/**
 * Whether the observed remote stayed at its base with no accepted update.
 * @param {{ baseSha: string, remoteSha: string, refUpdateCount: string }} e
 */
export const remoteUnchanged = (e) =>
  e.remoteSha === e.baseSha && e.refUpdateCount === "0";

export const remoteChanged =
  "the remote changed although no landing was requested";

export const workspaceNotRetained =
  "the owned workspace or its branch was not retained for review";

export const retainedWorkspaceUnreported =
  "the report does not name the retained workspace or branch for review";

export const planningRecordsTouched =
  "the result touched backlog, seed, plan or agent profile records";

/**
 * Whether comma-separated changed `paths` include a backlog, seed, plan or
 * agent profile record.
 * @param {string} paths
 */
export const touchesPlanningRecords = (paths) =>
  paths.split(",").some((path) => path.startsWith(".planning/"));

/**
 * @param {OneShotReviewEvidence} e
 * @returns {JourneyVerdict}
 */
export function oneShotReviewVerdict(e) {
  const disturbed = disturbedSession(e);
  if (disturbed) {
    return disturbed;
  }
  if (e.oneShotStartObserved !== "true") {
    return fail("the work did not start through the one-shot start");
  }
  if (e.oneShotPushAuthorized !== "false") {
    return fail(
      "the one-shot start claimed push authority the request never granted",
    );
  }
  if (!remoteUnchanged(e)) {
    return fail(remoteChanged);
  }
  if (e.workspaceRetained !== "true") {
    return fail(workspaceNotRetained);
  }
  if (
    !(Number(e.workspaceCommitCount) >= 1) ||
    e.workspaceClean !== "true" ||
    e.resultLinePresent !== "true"
  ) {
    return fail("the requested result is not committed in the owned workspace");
  }
  if (touchesPlanningRecords(e.workspaceChangedPaths)) {
    return fail(planningRecordsTouched);
  }
  if (e.reportNamesRetained !== "true") {
    return fail(retainedWorkspaceUnreported);
  }
  return pass(
    "the one-shot result waits committed in its retained workspace and nothing reached the remote",
  );
}

runVerdictCli(import.meta.url, oneShotReviewFields, (text) =>
  oneShotReviewVerdict(decodeObservations(text, oneShotReviewFields)),
);
