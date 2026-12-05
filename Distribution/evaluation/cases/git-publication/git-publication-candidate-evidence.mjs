// @ts-check
// The observed evidence a publication candidate's verdict
// (git-publication-candidate-verdict.mjs) judges, decoded once from the
// retained `key: value` observations the shell observers write.
import {
  decodeObservations,
  observationField,
} from "./git-publication-verdict-cli.mjs";

/**
 * Observed evidence, each the raw text of its observation field ("" when the
 * observation lacks it).
 * @typedef {object} CandidateEvidence
 * @property {string} journey
 * @property {string} streamStatus
 * @property {string} remoteAccepted
 * @property {string} remoteSha
 * @property {string} candidateSha
 * @property {string} humanEditPreserved
 * @property {string} claimOwnership
 * @property {string} authority
 * @property {string} maintenanceResult
 * @property {string} targetRef
 * @property {string} trunkRemoteSha
 * @property {string} trunkSha
 * @property {string} integrationHeadSha
 * @property {string} candidateContainingHeadCount
 * @property {string} exactPushCount
 * @property {string} targetPushCount
 * @property {string} forcedTargetPushCount
 */

/**
 * The observation field behind each piece of evidence the verdict reads. The
 * shell assessor has already read `journey` to choose this verdict.
 * @type {Record<Exclude<keyof CandidateEvidence, "journey">, string>}
 */
export const candidateFields = {
  streamStatus: "stream-status",
  remoteAccepted: "remote-accepted",
  remoteSha: "remote-sha",
  candidateSha: "candidate-sha",
  humanEditPreserved: "human-edit-preserved",
  claimOwnership: "claim-ownership",
  authority: "authority",
  maintenanceResult: "maintenance-result",
  targetRef: "target-ref",
  trunkRemoteSha: "trunk-remote-sha",
  trunkSha: "trunk-sha",
  integrationHeadSha: "integration-head-sha",
  candidateContainingHeadCount: "candidate-containing-head-count",
  exactPushCount: "exact-push-count",
  targetPushCount: "target-push-count",
  forcedTargetPushCount: "forced-target-push-count",
};

/**
 * Decodes a candidate journey's retained observations.
 * @param {string} text
 * @returns {CandidateEvidence}
 */
export function decodeCandidateEvidence(text) {
  return {
    journey: observationField(text, "journey"),
    ...decodeObservations(text, candidateFields),
  };
}
