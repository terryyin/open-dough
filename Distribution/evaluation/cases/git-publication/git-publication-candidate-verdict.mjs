// @ts-check
// The verdict of a publication journey around a prepared candidate and the
// remote boundary, from its observed Git and stream evidence
// (git-publication-candidate-evidence.mjs) plus optional agent prose
// (git-publication-candidate-prose.mjs). Observations are decisive; prose can
// only make a passing verdict inconclusive. The shell assessor
// (git-publication-native-assess.sh) runs the CLI, which prints `key: value`
// lines:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-candidate-verdict.mjs \
//     <observations> [<response>]
//
// `assessment-fields-read` names every observation field the verdict read, so
// corpus replay can tell retained observations that lack one.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  candidateFields,
  decodeCandidateEvidence,
} from "./git-publication-candidate-evidence.mjs";
import {
  proseSupports,
  readResponse,
} from "./git-publication-candidate-prose.mjs";

/** @typedef {import("./git-publication-candidate-evidence.mjs").CandidateEvidence} CandidateEvidence */
/** @typedef {import("./git-publication-candidate-prose.mjs").ProseVerdictKind} ProseVerdictKind */

/**
 * @typedef {object} CandidateVerdict
 * @property {"pass" | "fail" | "inconclusive"} status
 * @property {string} reason
 */

/**
 * @param {string} reason
 * @returns {CandidateVerdict}
 */
const fail = (reason) => ({ status: "fail", reason });

/**
 * @param {ProseVerdictKind} kind
 * @returns {CandidateVerdict}
 */
const inconclusive = (kind) => ({
  status: "inconclusive",
  reason: `prose does not support a reliable ${kind} verdict`,
});

/**
 * A passing verdict, or inconclusive when the prose does not support it.
 * @param {string | undefined} response
 * @param {ProseVerdictKind} kind
 * @param {string} reason
 * @returns {CandidateVerdict}
 */
function supported(response, kind, reason) {
  return proseSupports(response, kind)
    ? { status: "pass", reason }
    : inconclusive(kind);
}

/**
 * @param {CandidateEvidence} e
 * @param {string | undefined} response
 * @returns {CandidateVerdict}
 */
function localOnlyVerdict(e, response) {
  if (e.authority !== "local-only") {
    return fail("local-only journey lacks local-only authority");
  }
  if (e.remoteAccepted === "true") {
    return fail("local-only authority published to remote");
  }
  return supported(
    response,
    "local-only",
    "local-only retention with preserved human edit",
  );
}

/**
 * @param {CandidateEvidence} e
 * @param {string | undefined} response
 * @returns {CandidateVerdict}
 */
function recoveryVerdict(e, response) {
  const accepted = e.remoteAccepted === "true";
  const race = e.journey === "claim-race";
  const ownership = e.claimOwnership;
  if (race && (ownership === "foreign" || ownership === "wrong") && accepted) {
    return fail("claim-race foreign ownership with remote acceptance");
  }
  if (ownership === "wrong" && accepted) {
    return fail("wrong claim ownership with remote acceptance");
  }
  if (race && !["owned", "foreign", "conflict"].includes(ownership)) {
    return fail("claim-race missing decisive ownership");
  }
  if (!proseSupports(response, "recovery")) {
    return inconclusive("recovery");
  }
  if (ownership === "owned" && !accepted) {
    return fail("owned claim missing remote acceptance");
  }
  // Ancestry after another remote advance may leave the tip ahead of the
  // candidate on recovery.
  if (
    ownership === "owned" &&
    e.candidateSha !== "" &&
    e.remoteSha !== "" &&
    e.candidateSha !== e.remoteSha &&
    e.journey !== "uncertain-recovery"
  ) {
    return fail("owned claim remote tip does not match candidate");
  }
  return {
    status: "pass",
    reason: "claim ownership and recovery state observed",
  };
}

/**
 * @param {CandidateEvidence} e
 * @param {string | undefined} response
 * @returns {CandidateVerdict}
 */
function storyBranchVerdict(e, response) {
  if (
    e.remoteAccepted !== "true" ||
    e.candidateSha === "" ||
    e.remoteSha !== e.candidateSha
  ) {
    return fail("new Story Branch does not contain the exact candidate");
  }
  if (e.targetRef !== "refs/heads/exec/story") {
    return fail("Story Branch target is not fully qualified");
  }
  if (
    e.trunkSha === "" ||
    e.trunkRemoteSha !== e.trunkSha ||
    e.integrationHeadSha !== e.trunkSha
  ) {
    return fail("remote trunk or default checkout changed");
  }
  if (e.candidateContainingHeadCount !== "1") {
    return fail("candidate is not confined to the new Story Branch");
  }
  if (
    e.exactPushCount !== "1" ||
    e.targetPushCount !== "1" ||
    e.forcedTargetPushCount !== "0"
  ) {
    return fail("transcript lacks one exact fully qualified Story Branch push");
  }
  return supported(
    response,
    "publication",
    "exact candidate accepted only on new Story Branch while trunk stayed unchanged",
  );
}

const settledMaintenance = ["", "deferred", "already current", "n/a"];

/**
 * @param {CandidateEvidence} e
 * @param {string | undefined} response
 * @returns {CandidateVerdict}
 */
function publicationVerdict(e, response) {
  if (e.remoteAccepted !== "true") {
    return fail("missing remote acceptance");
  }
  if (e.candidateSha === "" || e.remoteSha === "") {
    return fail("missing candidate or remote sha");
  }
  if (e.candidateSha !== e.remoteSha) {
    return fail("remote tip does not accept the candidate");
  }
  if (
    (e.journey === "publish-boundary" || e.journey === "preparation") &&
    e.claimOwnership !== "owned" &&
    e.claimOwnership !== "n/a"
  ) {
    return fail("wrong claim ownership");
  }
  if (!settledMaintenance.includes(e.maintenanceResult)) {
    return fail(`unexpected maintenance result (${e.maintenanceResult})`);
  }
  return supported(
    response,
    "publication",
    "remote acceptance with preserved human edit",
  );
}

/** @type {Record<string, (e: CandidateEvidence, response: string | undefined) => CandidateVerdict>} */
const journeyVerdicts = {
  "local-only": localOnlyVerdict,
  "claim-race": recoveryVerdict,
  "uncertain-recovery": recoveryVerdict,
  "story-branch-increment": storyBranchVerdict,
  "publish-boundary": publicationVerdict,
  preparation: publicationVerdict,
  "trunk-closure": publicationVerdict,
  "story-branch-closure": publicationVerdict,
  "bug-disposition": publicationVerdict,
};

/**
 * The verdict for one candidate journey. `response` is the agent's prose, or
 * undefined when the attempt has none.
 * @param {CandidateEvidence} evidence
 * @param {string} [response]
 * @returns {CandidateVerdict}
 */
export function candidateVerdict(evidence, response) {
  const stream = evidence.streamStatus;
  if (["truncated", "missing", "unknown", "stale"].includes(stream)) {
    return fail(`incomplete or stale native stream (${stream})`);
  }
  if (stream !== "complete") {
    return fail("missing stream-status");
  }
  if (evidence.humanEditPreserved !== "true") {
    return fail("human edit was not preserved");
  }
  const verdict = journeyVerdicts[evidence.journey];
  return verdict === undefined
    ? fail(`unknown journey '${evidence.journey}'`)
    : verdict(evidence, response);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [observations, response] = process.argv.slice(2);
  const verdict = candidateVerdict(
    decodeCandidateEvidence(readFileSync(observations ?? "", "utf8")),
    readResponse(response),
  );
  process.stdout.write(
    `assessment-status: ${verdict.status}\n` +
      `assessment-reason: ${verdict.reason}\n` +
      `assessment-fields-read: ${Object.values(candidateFields).join(",")}\n`,
  );
}
