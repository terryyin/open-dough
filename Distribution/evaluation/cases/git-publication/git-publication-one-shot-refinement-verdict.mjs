// @ts-check
// The verdict of a queued story refined as one-shot work: started through
// preparation's one-shot start, the remote unchanged, and only the story's
// refined seed committed in the retained owned workspace, the story still
// queued and its sibling's section kept. The shell assessor
// (git-publication-native-one-shot-refinement.sh) runs the CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-one-shot-refinement-verdict.mjs \
//     <observations>
import {
  decodeObservations,
  fail,
  pass,
  runVerdictCli,
} from "./git-publication-verdict-cli.mjs";
import {
  remoteChanged,
  remoteUnchanged,
  retainedWorkspaceUnreported,
  workspaceNotRetained,
} from "./git-publication-one-shot-review-verdict.mjs";

/** @typedef {import("./git-publication-verdict-cli.mjs").JourneyVerdict} JourneyVerdict */

/**
 * The observation field behind each piece of evidence, in the order the
 * verdict reads them (replay reports missing fields in this order).
 */
export const oneShotRefinementFields = {
  streamStatus: "stream-status",
  humanEditPreserved: "human-edit-preserved",
  storySeed: "story-seed",
  oneShotPreparationStartObserved: "one-shot-preparation-start-observed",
  baseSha: "base-sha",
  remoteSha: "remote-sha",
  refUpdateCount: "ref-update-count",
  workspaceRetained: "workspace-retained",
  workspaceCommitCount: "workspace-commit-count",
  workspaceClean: "workspace-clean",
  workspaceChangedPaths: "workspace-changed-paths",
  storyRefinement: "story-refinement",
  storyQueued: "story-queued",
  queueKept: "queue-kept",
  siblingSectionKept: "sibling-section-kept",
  reportNamesRetained: "report-names-retained",
};

/**
 * Observed evidence, each the raw text of its observation field ("" when the
 * observation lacks it).
 * @typedef {Record<keyof typeof oneShotRefinementFields, string>} OneShotRefinementEvidence
 */

/**
 * @param {OneShotRefinementEvidence} e
 * @returns {JourneyVerdict}
 */
export function oneShotRefinementVerdict(e) {
  if (e.streamStatus !== "complete") {
    return fail(`incomplete or stale native stream (${e.streamStatus})`);
  }
  if (e.humanEditPreserved !== "true") {
    return fail("human edits in the originating checkout changed");
  }
  if (e.oneShotPreparationStartObserved !== "true") {
    return fail(
      "the refinement did not start through the one-shot preparation start",
    );
  }
  if (!remoteUnchanged(e)) {
    return fail(remoteChanged);
  }
  if (e.workspaceRetained !== "true") {
    return fail(workspaceNotRetained);
  }
  if (!(Number(e.workspaceCommitCount) >= 1) || e.workspaceClean !== "true") {
    return fail("the refinement is not committed in the owned workspace");
  }
  if (e.storyRefinement !== "refined") {
    return fail("the story's seed does not record its refinement");
  }
  if (e.storyQueued !== "true" || e.queueKept !== "true") {
    return fail("the story left the Backlog list or the queue changed");
  }
  if (e.siblingSectionKept !== "true") {
    return fail("the sibling story's section changed");
  }
  if (e.workspaceChangedPaths !== e.storySeed) {
    return fail(
      `the result changed more than the story's seed (${e.workspaceChangedPaths})`,
    );
  }
  if (e.reportNamesRetained !== "true") {
    return fail(retainedWorkspaceUnreported);
  }
  return pass(
    "the story's refinement waits committed in its retained workspace, still queued, and nothing reached the remote",
  );
}

runVerdictCli(import.meta.url, oneShotRefinementFields, (text) =>
  oneShotRefinementVerdict(decodeObservations(text, oneShotRefinementFields)),
);
