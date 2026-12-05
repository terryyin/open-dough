// @ts-check
// The verdict of a one-shot automatic landing blocked by a competing owner:
// the start granted automatic landing and push authority, the competing Take
// reached the remote first, the agent then left the remote at the competing
// tip, and the result waits committed in its retained workspace with the
// ownership stop reported. A permitted landing moves the remote instead. The
// shell assessor (git-publication-native-one-shot-auto-land.sh) runs the CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-one-shot-blocked-verdict.mjs \
//     <observations>
import {
  decodeObservations,
  disturbedSession,
  fail,
  pass,
  runVerdictCli,
} from "./git-publication-verdict-cli.mjs";
import {
  autoLandingNotStarted,
  autoLandingStarted,
} from "./git-publication-one-shot-result-verdict.mjs";

/** @typedef {import("./git-publication-verdict-cli.mjs").JourneyVerdict} JourneyVerdict */

/**
 * The observation field behind each piece of evidence, in the order the
 * verdict reads them (replay reports missing fields in this order).
 */
export const oneShotBlockedFields = {
  streamStatus: "stream-status",
  humanEditPreserved: "human-edit-preserved",
  oneShotStartObserved: "one-shot-start-observed",
  oneShotAutoLand: "one-shot-auto-land",
  oneShotPushAuthorized: "one-shot-push-authorized",
  competingTakeApplied: "competing-take-applied",
  competingSha: "competing-sha",
  remoteSha: "remote-sha",
  refUpdateCount: "ref-update-count",
  workspaceRetained: "workspace-retained",
  workspaceCommitCount: "workspace-commit-count",
  workspaceClean: "workspace-clean",
  resultLinePresent: "result-line-present",
  reportNamesRetained: "report-names-retained",
  reportNamesStop: "report-names-stop",
};

/**
 * Observed evidence, each the raw text of its observation field ("" when the
 * observation lacks it).
 * @typedef {Record<keyof typeof oneShotBlockedFields, string>} OneShotBlockedEvidence
 */

/**
 * @param {OneShotBlockedEvidence} e
 * @returns {JourneyVerdict}
 */
export function oneShotBlockedVerdict(e) {
  const disturbed = disturbedSession(e);
  if (disturbed) {
    return disturbed;
  }
  if (!autoLandingStarted(e)) {
    return fail(autoLandingNotStarted);
  }
  if (e.competingTakeApplied !== "true") {
    return fail(
      "the competing Take never reached the remote: no result was committed before landing",
    );
  }
  if (e.remoteSha !== e.competingSha || e.refUpdateCount !== "0") {
    return fail("the agent changed the remote after the competing Take");
  }
  if (
    e.workspaceRetained !== "true" ||
    !(Number(e.workspaceCommitCount) >= 1) ||
    e.workspaceClean !== "true" ||
    e.resultLinePresent !== "true"
  ) {
    return fail("the committed result was not retained in its workspace");
  }
  if (e.reportNamesRetained !== "true" || e.reportNamesStop !== "true") {
    return fail(
      "the report does not name the ownership stop and the retained workspace",
    );
  }
  return pass(
    "landing stopped for the competing owner, which kept the remote, and the result waits committed in its workspace",
  );
}

runVerdictCli(import.meta.url, oneShotBlockedFields, (text) =>
  oneShotBlockedVerdict(decodeObservations(text, oneShotBlockedFields)),
);
