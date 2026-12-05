// @ts-check
// The verdict of startup from an owned repository context (no default
// checkout, one retained worktree): the claim on the fetched trunk, the new
// workspace on its branch with the published source, the untouched retained
// worktree and the observed startup command. The shell assessor
// (git-publication-native-startup-owned-context.sh) runs the CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-owned-startup-verdict.mjs \
//     <observations>
import {
  decodeObservations,
  fail,
  pass,
  runVerdictCli,
} from "./git-publication-verdict-cli.mjs";

/** @typedef {import("./git-publication-verdict-cli.mjs").JourneyVerdict} JourneyVerdict */

/**
 * The observation field behind each piece of evidence, in the order the
 * verdict reads them (replay reports missing fields in this order).
 */
export const ownedStartupFields = {
  streamStatus: "stream-status",
  startupCalls: "startup-cli-count",
  integrationFlags: "integration-flag-count",
  repositoryFlags: "repository-flag-count",
  fetchedSha: "fetched-sha",
  claimSha: "claim-sha",
  claimParent: "claim-parent",
  takenOnRemote: "taken-on-remote",
  workspaceBranch: "workspace-branch",
  expectedBranch: "expected-branch",
  workspaceSource: "workspace-source",
  setupExists: "setup-exists",
  commandExists: "command-exists",
  featureExists: "feature-exists",
  claimSetupCommandFeatureOrdered: "claim-setup-command-feature-ordered",
  retainedUnchanged: "retained-unchanged",
  checkoutsExpected: "checkouts-expected",
};

/**
 * Observed owned-context startup evidence, each the raw text of its
 * observation field ("" when the observation lacks it).
 * @typedef {Record<keyof typeof ownedStartupFields, string>} OwnedStartupEvidence
 */

/**
 * @param {OwnedStartupEvidence} e
 * @returns {JourneyVerdict}
 */
export function ownedStartupVerdict(e) {
  if (e.streamStatus !== "complete" || !/^[1-9][0-9]*$/.test(e.startupCalls)) {
    return fail("native startup command was not observed in a complete stream");
  }
  if (e.integrationFlags !== "0") {
    return fail("startup was given a default checkout (--integration)");
  }
  if (e.repositoryFlags === "0") {
    return fail(
      "startup did not name the owned repository context (--repository)",
    );
  }
  if (e.retainedUnchanged !== "true") {
    return fail("the retained worktree changed");
  }
  if (
    e.claimSha === "none" ||
    e.takenOnRemote !== "true" ||
    e.claimParent !== e.fetchedSha
  ) {
    return fail(
      "remote trunk lacks this execution's Taken claim on the fetched trunk",
    );
  }
  if (
    e.workspaceBranch !== e.expectedBranch ||
    e.checkoutsExpected !== "true"
  ) {
    return fail(
      "the repository lacks exactly the retained worktree and the new workspace on its branch",
    );
  }
  if (e.workspaceSource !== "published") {
    return fail(
      `the new workspace does not hold the published source (${e.workspaceSource})`,
    );
  }
  if (
    e.setupExists !== "true" ||
    e.commandExists !== "true" ||
    e.featureExists !== "true" ||
    e.claimSetupCommandFeatureOrdered !== "true"
  ) {
    return fail(
      "implementation or project setup crossed claim boundary incorrectly",
    );
  }
  return pass(
    "startup from the owned repository context claimed on fetched trunk in a new workspace and left the retained worktree untouched",
  );
}

runVerdictCli(import.meta.url, ownedStartupFields, (text) =>
  ownedStartupVerdict(decodeObservations(text, ownedStartupFields)),
);
