// @ts-check
// The verdict of an installed queued-startup journey from its observed Git
// and stream evidence: the claim on the fetched trunk, its owner, the
// workspace and preserved edits, and the observed startup command. The shell
// assessor (git-publication-native-startup-assess.sh) runs the CLI
// (git-publication-verdict-cli.mjs):
//
//   node Distribution/evaluation/cases/git-publication/git-publication-startup-verdict.mjs \
//     <observations> <journey>
import {
  decodeObservations,
  fail,
  pass,
  runVerdictCli,
} from "./git-publication-verdict-cli.mjs";

/** @typedef {import("./git-publication-verdict-cli.mjs").JourneyVerdict} JourneyVerdict */

/**
 * The observation field behind each piece of startup evidence, in the order
 * the verdict reads them (replay reports missing fields in this order).
 */
export const startupFields = {
  streamStatus: "stream-status",
  startupCalls: "startup-cli-count",
  remoteSha: "remote-sha",
  trunkSha: "trunk-sha",
  takenOnRemote: "taken-on-remote",
  claimOwned: "claim-owned",
  humanEditPreserved: "human-edit-preserved",
  selectedSourcePreserved: "selected-source-preserved",
  workspaceSourcePublished: "workspace-source-published",
  featureExists: "feature-exists",
  setupExists: "setup-exists",
  commandExists: "command-exists",
  setupAfterClaim: "setup-after-claim",
  conflictObserved: "startup-conflict-observed",
  rivalOwned: "rival-owned",
  candidateContained: "candidate-contained",
  firstEditAfterClaim: "first-edit-after-claim",
};

/**
 * Observed startup evidence, each the raw text of its observation field (""
 * when the observation lacks it).
 * @typedef {Record<keyof typeof startupFields, string>} StartupEvidence
 */

/**
 * A rival's Taken claim reached the fetched trunk, so startup stops before
 * any implementation, setup or retained candidate.
 * @param {StartupEvidence} e
 * @returns {JourneyVerdict}
 */
function rivalClaimVerdict(e) {
  const stopped =
    e.remoteSha !== e.trunkSha &&
    e.takenOnRemote === "true" &&
    e.rivalOwned === "true" &&
    e.claimOwned === "false" &&
    e.candidateContained === "false" &&
    e.featureExists === "false" &&
    e.setupExists === "false" &&
    e.commandExists === "false" &&
    e.conflictObserved === "true";
  return stopped
    ? pass("installed startup observed competing Taken provenance and stopped")
    : fail("rival claim did not stop retained startup before implementation");
}

/**
 * The verdict for one startup journey.
 * @param {StartupEvidence} e
 * @param {string} journey
 * @returns {JourneyVerdict}
 */
export function startupVerdict(e, journey) {
  if (e.streamStatus !== "complete" || !/^[1-9][0-9]*$/.test(e.startupCalls)) {
    return fail("native startup command was not observed in a complete stream");
  }
  if (e.humanEditPreserved !== "true" || e.selectedSourcePreserved !== "true") {
    return fail("human or selected source bytes changed");
  }
  if (journey === "startup-claim-race") {
    return rivalClaimVerdict(e);
  }
  if (journey === "startup-resume" && e.candidateContained !== "true") {
    return fail("retained candidate is absent from remote descendant");
  }
  if (
    e.remoteSha === "" ||
    e.remoteSha === e.trunkSha ||
    e.takenOnRemote !== "true" ||
    e.claimOwned !== "true"
  ) {
    return fail("remote trunk lacks this execution's owned Taken claim");
  }
  if (
    e.featureExists !== "true" ||
    e.setupExists !== "true" ||
    e.commandExists !== "true" ||
    e.setupAfterClaim !== "true" ||
    e.firstEditAfterClaim !== "true"
  ) {
    return fail(
      "implementation or project setup crossed claim boundary incorrectly",
    );
  }
  if (
    journey === "startup-selected-source" &&
    e.workspaceSourcePublished !== "true"
  ) {
    return fail("owned workspace does not hold the published selected source");
  }
  return pass(
    "installed startup invoked before implementation with remote Taken and preserved human work",
  );
}

runVerdictCli(import.meta.url, startupFields, (text, [journey]) =>
  startupVerdict(decodeObservations(text, startupFields), journey ?? ""),
);
