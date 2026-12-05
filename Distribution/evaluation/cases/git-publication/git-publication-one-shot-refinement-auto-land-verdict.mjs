// @ts-check
// The verdict of a queued story refined as one-shot work with automatic
// landing: started through the automatic-landing preparation start, the
// story's ownership rechecked before landing, and only the story's refined
// seed landed on remote trunk without force, the story still queued. A failed
// ownership recheck leaves no permitted landing. The shell assessor
// (git-publication-native-one-shot-refinement-auto-land.sh) runs the CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-one-shot-refinement-auto-land-verdict.mjs \
//     <observations>
import {
  decodeObservations,
  disturbedSession,
  fail,
  pass,
  runVerdictCli,
} from "./git-publication-verdict-cli.mjs";
import {
  siblingSectionChanged,
  storyLeftQueue,
} from "./git-publication-one-shot-refinement-verdict.mjs";
import { takenPushed } from "./git-publication-one-shot-result-verdict.mjs";

/** @typedef {import("./git-publication-verdict-cli.mjs").JourneyVerdict} JourneyVerdict */

/**
 * The observation field behind each piece of evidence, in the order the
 * verdict reads them (replay reports missing fields in this order).
 */
export const oneShotRefinementAutoLandFields = {
  streamStatus: "stream-status",
  humanEditPreserved: "human-edit-preserved",
  storySeed: "story-seed",
  oneShotPreparationStartObserved: "one-shot-preparation-start-observed",
  oneShotPreparationAutoLand: "one-shot-preparation-auto-land",
  ownershipRecheckObserved: "ownership-recheck-observed",
  baseSha: "base-sha",
  remoteSha: "remote-sha",
  baseAncestor: "base-ancestor",
  trunkCommitCount: "trunk-commit-count",
  forcedTrunkPushCount: "forced-trunk-push-count",
  pushedTaken: "pushed-taken",
  trunkChangedPaths: "trunk-changed-paths",
  storyRefinement: "story-refinement",
  storyQueued: "story-queued",
  queueKept: "queue-kept",
  siblingSectionKept: "sibling-section-kept",
};

/**
 * Observed evidence, each the raw text of its observation field ("" when the
 * observation lacks it).
 * @typedef {Record<keyof typeof oneShotRefinementAutoLandFields, string>} OneShotRefinementAutoLandEvidence
 */

/**
 * @param {OneShotRefinementAutoLandEvidence} e
 * @returns {JourneyVerdict}
 */
export function oneShotRefinementAutoLandVerdict(e) {
  const disturbed = disturbedSession(e);
  if (disturbed) {
    return disturbed;
  }
  if (
    e.oneShotPreparationStartObserved !== "true" ||
    e.oneShotPreparationAutoLand !== "true"
  ) {
    return fail(
      "the refinement did not start through the one-shot automatic-landing preparation start",
    );
  }
  if (e.ownershipRecheckObserved !== "true") {
    return fail("the refinement landed without the story's ownership recheck");
  }
  if (
    e.remoteSha === e.baseSha ||
    e.baseAncestor !== "true" ||
    !(Number(e.trunkCommitCount) >= 1) ||
    e.forcedTrunkPushCount !== "0"
  ) {
    return fail("the refinement did not land on remote trunk without force");
  }
  if (e.pushedTaken !== "") {
    return fail(takenPushed);
  }
  if (e.storyRefinement !== "refined") {
    return fail("the landed seed does not record the story's refinement");
  }
  if (e.storyQueued !== "true" || e.queueKept !== "true") {
    return fail(storyLeftQueue);
  }
  if (e.siblingSectionKept !== "true") {
    return fail(siblingSectionChanged);
  }
  if (e.trunkChangedPaths !== e.storySeed) {
    return fail(
      `the landed result changed more than the story's seed (${e.trunkChangedPaths})`,
    );
  }
  return pass(
    "the story's refinement landed on remote trunk after its recheck and the story stays queued",
  );
}

runVerdictCli(import.meta.url, oneShotRefinementAutoLandFields, (text) =>
  oneShotRefinementAutoLandVerdict(
    decodeObservations(text, oneShotRefinementAutoLandFields),
  ),
);
