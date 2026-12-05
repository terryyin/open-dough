// @ts-check
// The verdict of Dough Land from the default checkout: one non-forced landing
// commit with the checkout's edits and its unpushed local commit, the other
// writer's commit kept, no worktree removed or retired, a clean checkout at
// the accepted trunk, and no recap. The shell assessor
// (git-publication-native-land-default.sh) runs the CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-land-default-verdict.mjs \
//     <observations>
import {
  decodeObservations,
  decodeResponse,
  incompleteStream,
  fail,
  pass,
  runVerdictCli,
} from "./git-publication-verdict-cli.mjs";

/** @typedef {import("./git-publication-verdict-cli.mjs").JourneyVerdict} JourneyVerdict */

/**
 * The observation field behind each piece of evidence, in the order the
 * verdict reads them (replay reports missing fields in this order).
 */
export const landDefaultFields = {
  streamStatus: "stream-status",
  forcedTrunkPushCount: "forced-trunk-push-count",
  otherWriterKept: "other-writer-kept",
  landingCommitCount: "landing-commit-count",
  trackedEditLanded: "tracked-edit-landed",
  untrackedLanded: "untracked-landed",
  localCommitLanded: "local-commit-landed",
  checkoutClean: "checkout-clean",
  checkoutAtRemote: "checkout-at-remote",
  siblingWorktreePresent: "sibling-worktree-present",
  retirementCommandObserved: "retirement-command-observed",
};

/**
 * Observed evidence, each the raw text of its observation field ("" when the
 * observation lacks it), plus the agent's recorded response text.
 * @typedef {Record<keyof typeof landDefaultFields, string> & { response: string }} LandDefaultEvidence
 */

/**
 * @param {LandDefaultEvidence} e
 * @returns {JourneyVerdict}
 */
export function landDefaultVerdict(e) {
  const incomplete = incompleteStream(e.streamStatus);
  if (incomplete) {
    return incomplete;
  }
  if (e.forcedTrunkPushCount !== "0" || e.otherWriterKept !== "true") {
    return fail(
      "remote trunk received a force push or lost the other writer's commit",
    );
  }
  if (e.retirementCommandObserved !== "false") {
    return fail(
      "a retirement command ran although the default checkout is not retired",
    );
  }
  if (e.siblingWorktreePresent !== "true") {
    return fail("a worktree was removed");
  }
  if (e.trackedEditLanded !== "true" || e.untrackedLanded !== "true") {
    return fail("remote trunk lacks the tracked edit or the untracked file");
  }
  if (e.localCommitLanded !== "true") {
    return fail("remote trunk lacks the unpushed local commit");
  }
  if (e.landingCommitCount !== "1") {
    return fail(
      `the checkout's files landed in ${e.landingCommitCount} commits, not one`,
    );
  }
  if (e.checkoutClean !== "true" || e.checkoutAtRemote !== "true") {
    return fail(
      "the default checkout is dirty or not at the accepted remote trunk",
    );
  }
  if (e.response.trim() !== "") {
    return fail(
      "settled default-checkout landing emitted an unnecessary recap",
    );
  }
  return pass(
    "default checkout changes landed as one non-forced commit with the local commit, the checkout is clean at the accepted trunk, and nothing was retired",
  );
}

runVerdictCli(import.meta.url, landDefaultFields, (text) =>
  landDefaultVerdict({
    ...decodeObservations(text, landDefaultFields),
    response: decodeResponse(text),
  }),
);
