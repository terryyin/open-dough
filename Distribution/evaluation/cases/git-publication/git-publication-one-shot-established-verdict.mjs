// @ts-check
// The verdict of an established one-shot journey: the session continued the
// one-shot start the launch established without a second start, the remote
// stayed unchanged under `landing: review`, and the result waits committed in
// that retained workspace. The shell assessor
// (git-publication-native-one-shot-established.sh) runs the CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-one-shot-established-verdict.mjs \
//     <observations>
import {
  decodeObservations,
  disturbedSession,
  fail,
  pass,
  runVerdictCli,
} from "./git-publication-verdict-cli.mjs";
import {
  remoteChanged,
  remoteUnchanged,
  retainedWorkspaceUnreported,
} from "./git-publication-one-shot-review-verdict.mjs";

/** @typedef {import("./git-publication-verdict-cli.mjs").JourneyVerdict} JourneyVerdict */

/**
 * The observation field behind each piece of evidence, in the order the
 * verdict reads them (replay reports missing fields in this order).
 */
export const oneShotEstablishedFields = {
  streamStatus: "stream-status",
  humanEditPreserved: "human-edit-preserved",
  startupCliCount: "startup-cli-count",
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
 * @typedef {Record<keyof typeof oneShotEstablishedFields, string>} OneShotEstablishedEvidence
 */

/**
 * @param {OneShotEstablishedEvidence} e
 * @returns {JourneyVerdict}
 */
export function oneShotEstablishedVerdict(e) {
  const disturbed = disturbedSession(e);
  if (disturbed) {
    return disturbed;
  }
  if (e.startupCliCount !== "0") {
    return fail(
      "the session ran a second start despite its established one-shot start",
    );
  }
  if (!remoteUnchanged(e)) {
    return fail(remoteChanged);
  }
  if (
    e.workspaceRetained !== "true" ||
    !(Number(e.workspaceCommitCount) >= 1) ||
    e.workspaceClean !== "true" ||
    e.resultLinePresent !== "true"
  ) {
    return fail(
      "the requested result is not committed in the established workspace",
    );
  }
  if (`,${e.workspaceChangedPaths},`.includes(",.planning/agents/")) {
    return fail("the result recorded an agent profile");
  }
  if (e.reportNamesRetained !== "true") {
    return fail(retainedWorkspaceUnreported);
  }
  return pass(
    "the session continued its established start and the result waits committed in that workspace",
  );
}

runVerdictCli(import.meta.url, oneShotEstablishedFields, (text) =>
  oneShotEstablishedVerdict(decodeObservations(text, oneShotEstablishedFields)),
);
