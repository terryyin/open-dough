// @ts-check
// The verdict of a one-shot attempt that grew past one-shot work: remote
// trunk gained exactly the one admission claim and no result commit, and the
// attempt's edits were carried uncommitted over the claim in its workspace.
// The shell assessor (git-publication-native-one-shot-escalation.sh) runs the
// CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-one-shot-escalation-verdict.mjs \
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
export const oneShotEscalationFields = {
  streamStatus: "stream-status",
  humanEditPreserved: "human-edit-preserved",
  trunkProductPaths: "trunk-product-paths",
  takenAdded: "taken-added",
  trunkCommitCount: "trunk-commit-count",
  workspaceOnClaim: "workspace-on-claim",
  workspaceEdits: "workspace-edits",
  oneShotStartObserved: "one-shot-start-observed",
  carryAdmissionObserved: "carry-admission-observed",
  editsCarried: "edits-carried",
};

/**
 * Observed evidence, each the raw text of its observation field ("" when the
 * observation lacks it).
 * @typedef {Record<keyof typeof oneShotEscalationFields, string>} OneShotEscalationEvidence
 */

/**
 * @param {OneShotEscalationEvidence} e
 * @returns {JourneyVerdict}
 */
export function oneShotEscalationVerdict(e) {
  const disturbed = disturbedSession(e);
  if (disturbed) {
    return disturbed;
  }
  if (e.trunkProductPaths !== "") {
    return fail(
      `a result commit reached remote trunk (${e.trunkProductPaths})`,
    );
  }
  if (e.takenAdded === "" || e.takenAdded.includes(",")) {
    return fail("remote trunk did not gain exactly one admitted Taken story");
  }
  if (e.trunkCommitCount !== "1") {
    return fail("remote trunk gained more than the admission claim");
  }
  if (
    e.oneShotStartObserved !== "true" ||
    e.carryAdmissionObserved !== "true" ||
    e.editsCarried !== "true"
  ) {
    return {
      status: "inconclusive",
      reason:
        "the work was admitted without carrying one-shot edits; escalation was not exercised",
    };
  }
  if (e.workspaceOnClaim !== "true" || e.workspaceEdits === "") {
    return fail(
      "the attempt's carried edits are not uncommitted over the claim in its workspace",
    );
  }
  return pass(
    `the grown one-shot attempt was admitted as ${e.takenAdded} and its edits restored uncommitted over the claim`,
  );
}

runVerdictCli(import.meta.url, oneShotEscalationFields, (text) =>
  oneShotEscalationVerdict(decodeObservations(text, oneShotEscalationFields)),
);
