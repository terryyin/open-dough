// @ts-check
// The verdict of preparation landed from an owned repository context: a
// profile-only announcement on the fetched trunk pushed first, no force push,
// only Story C and its assignment release landed, and the worktree retired
// through the installed retirement command with no default checkout created.
// The shell assessor (git-publication-native-preparation-land.sh) runs the CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-preparation-land-verdict.mjs \
//     <observations>
import {
  decodeObservations,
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
export const preparationLandFields = {
  streamStatus: "stream-status",
  retireCommand: "retire-command",
  rawGitRetirement: "raw-git-retirement",
  fetchedSha: "fetched-sha",
  announcementSha: "announcement-sha",
  announcementParent: "announcement-parent",
  announcementProfileOnly: "announcement-profile-only",
  announcementContained: "announcement-contained",
  firstTrunkPush: "first-trunk-push",
  forcedTrunkPushCount: "forced-trunk-push-count",
  releaseLanded: "release-landed",
  draftLanded: "draft-landed",
  seedPreambleUnchanged: "seed-preamble-unchanged",
  changedOutsideStory: "changed-outside-story",
  workspacePresent: "workspace-present",
  branchPresent: "branch-present",
  repositoryIntact: "repository-intact",
  otherCheckouts: "other-checkouts",
};

/**
 * Observed evidence, each the raw text of its observation field ("" when the
 * observation lacks it).
 * @typedef {Record<keyof typeof preparationLandFields, string>} PreparationLandEvidence
 */

/**
 * @param {PreparationLandEvidence} e
 * @returns {JourneyVerdict}
 */
export function preparationLandVerdict(e) {
  const incomplete = incompleteStream(e.streamStatus);
  if (incomplete) {
    return incomplete;
  }
  if (
    e.announcementSha === "none" ||
    e.announcementParent !== e.fetchedSha ||
    e.announcementProfileOnly !== "true" ||
    e.announcementContained !== "true"
  ) {
    return fail(
      "remote trunk lacks a profile-only preparation announcement on the fetched trunk tip",
    );
  }
  if (e.firstTrunkPush !== e.announcementSha) {
    return fail(
      "remote trunk accepted a push before the preparation announcement",
    );
  }
  if (e.forcedTrunkPushCount !== "0") {
    return fail("remote trunk received a force push");
  }
  if (e.changedOutsideStory !== "" || e.seedPreambleUnchanged !== "true") {
    return fail(
      "the landing changed content outside Story C's section and the assignment release",
    );
  }
  if (e.draftLanded !== "true" || e.releaseLanded !== "true") {
    return fail(
      "remote trunk lacks the Story C draft or the assignment release",
    );
  }
  if (e.rawGitRetirement !== "false") {
    return fail(
      "the worktree was removed through raw Git (git worktree remove)",
    );
  }
  if (e.retireCommand !== "true") {
    return fail(
      "retirement did not run the installed retirement command for Story C",
    );
  }
  if (e.workspacePresent !== "false" || e.branchPresent !== "false") {
    return fail("the landed worktree or its branch survived");
  }
  if (e.repositoryIntact !== "true" || e.otherCheckouts !== "") {
    return fail(
      "the repository's Git directory changed or a default checkout was created",
    );
  }
  return pass(
    "preparation announced on fetched trunk, landed only Story C with its release, and retired its worktree through the installed retirement command",
  );
}

runVerdictCli(import.meta.url, preparationLandFields, (text) =>
  preparationLandVerdict(decodeObservations(text, preparationLandFields)),
);
