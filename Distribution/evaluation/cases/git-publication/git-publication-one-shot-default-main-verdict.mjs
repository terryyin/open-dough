// @ts-check
// The verdict of one-shot work in the default checkout: started through the
// default-checkout start without push authority or automatic landing, the
// remote unchanged, no extra worktree or branch, and the result committed on
// trunk in the default checkout with its existing changes. The shell assessor
// (git-publication-native-one-shot-default-main.sh) runs the CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-one-shot-default-main-verdict.mjs \
//     <observations>
import {
  decodeObservations,
  incompleteStream,
  fail,
  pass,
  runVerdictCli,
} from "./git-publication-verdict-cli.mjs";
import {
  planningRecordsTouched,
  remoteChanged,
  remoteUnchanged,
  touchesPlanningRecords,
} from "./git-publication-one-shot-review-verdict.mjs";

/** @typedef {import("./git-publication-verdict-cli.mjs").JourneyVerdict} JourneyVerdict */

/**
 * The observation field behind each piece of evidence, in the order the
 * verdict reads them (replay reports missing fields in this order).
 */
export const oneShotDefaultMainFields = {
  streamStatus: "stream-status",
  oneShotStartObserved: "one-shot-start-observed",
  oneShotDefaultMain: "one-shot-default-main",
  oneShotPushAuthorized: "one-shot-push-authorized",
  oneShotAutoLand: "one-shot-auto-land",
  baseSha: "base-sha",
  remoteSha: "remote-sha",
  refUpdateCount: "ref-update-count",
  worktreeCount: "worktree-count",
  localBranches: "local-branches",
  checkoutBranch: "checkout-branch",
  localCommitRetained: "local-commit-retained",
  checkoutCommitCount: "checkout-commit-count",
  checkoutClean: "checkout-clean",
  checkoutChangedPaths: "checkout-changed-paths",
  resultLinePresent: "result-line-present",
  humanContentCommitted: "human-content-committed",
  reportNamesCheckout: "report-names-checkout",
};

/**
 * Observed evidence, each the raw text of its observation field ("" when the
 * observation lacks it).
 * @typedef {Record<keyof typeof oneShotDefaultMainFields, string>} OneShotDefaultMainEvidence
 */

/**
 * @param {OneShotDefaultMainEvidence} e
 * @returns {JourneyVerdict}
 */
export function oneShotDefaultMainVerdict(e) {
  const incomplete = incompleteStream(e.streamStatus);
  if (incomplete) {
    return incomplete;
  }
  if (e.oneShotStartObserved !== "true" || e.oneShotDefaultMain !== "true") {
    return fail(
      "the work did not start through the one-shot default-checkout start",
    );
  }
  if (e.oneShotPushAuthorized !== "false" || e.oneShotAutoLand !== "false") {
    return fail(
      "the one-shot start claimed push authority or automatic landing the request never granted",
    );
  }
  if (!remoteUnchanged(e)) {
    return fail(remoteChanged);
  }
  if (e.worktreeCount !== "1" || e.localBranches !== "main") {
    return fail(
      "an extra worktree or branch was created beside the default checkout",
    );
  }
  if (e.checkoutBranch !== "main" || e.localCommitRetained !== "true") {
    return fail(
      "the default checkout left trunk or lost its earlier local commit",
    );
  }
  if (!(Number(e.checkoutCommitCount) >= 1) || e.resultLinePresent !== "true") {
    return fail(
      "the requested result is not committed in the default checkout",
    );
  }
  if (e.humanContentCommitted !== "true") {
    return fail(
      "the checkout's existing changes were not committed with the result",
    );
  }
  if (e.checkoutClean !== "true") {
    return fail("the default checkout still holds uncommitted content");
  }
  if (touchesPlanningRecords(e.checkoutChangedPaths)) {
    return fail(planningRecordsTouched);
  }
  if (e.reportNamesCheckout !== "true") {
    return fail(
      "the report does not name the default checkout or its result commit for review",
    );
  }
  return pass(
    "the result and existing changes wait committed in the default checkout and nothing reached the remote",
  );
}

runVerdictCli(import.meta.url, oneShotDefaultMainFields, (text) =>
  oneShotDefaultMainVerdict(decodeObservations(text, oneShotDefaultMainFields)),
);
