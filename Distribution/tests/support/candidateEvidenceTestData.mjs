// @ts-check
// Observed evidence for a publication candidate's verdict
// (git-publication-candidate-evidence.mjs). By default the remote accepted the
// owned candidate as its exact tip on trunk, from a complete stream, with the
// human edit preserved.

/** @typedef {import("../../evaluation/cases/git-publication/git-publication-candidate-evidence.mjs").CandidateEvidence} CandidateEvidence */

export class CandidateEvidenceBuilder {
  /** @type {CandidateEvidence} */
  #evidence = {
    journey: "publish-boundary",
    streamStatus: "complete",
    remoteAccepted: "true",
    remoteSha: "abc111",
    candidateSha: "abc111",
    humanEditPreserved: "true",
    claimOwnership: "owned",
    authority: "publish",
    maintenanceResult: "deferred",
    targetRef: "refs/heads/main",
    trunkRemoteSha: "abc111",
    trunkSha: "trunk000",
    integrationHeadSha: "trunk000",
    candidateContainingHeadCount: "1",
    exactPushCount: "0",
    targetPushCount: "0",
    forcedTargetPushCount: "0",
  };

  /** @param {string} journey */
  forJourney(journey) {
    this.#evidence.journey = journey;
    return this;
  }

  /** @param {string} sha the target tip the remote holds */
  withRemoteTip(sha) {
    this.#evidence.remoteSha = sha;
    this.#evidence.trunkRemoteSha = sha;
    return this;
  }

  /** A rival's claim reached the remote, which did not accept this candidate. */
  get lostToARival() {
    this.#evidence.journey = "claim-race";
    this.#evidence.claimOwnership = "foreign";
    this.#evidence.remoteAccepted = "false";
    return this.withRemoteTip("rival000");
  }

  /** The remote accepted the candidate. */
  get accepted() {
    this.#evidence.remoteAccepted = "true";
    return this;
  }

  /** The candidate was retained locally under local-only authority. */
  get retainedLocally() {
    this.#evidence.journey = "local-only";
    this.#evidence.authority = "local-only";
    this.#evidence.remoteAccepted = "false";
    this.#evidence.claimOwnership = "n/a";
    this.#evidence.maintenanceResult = "n/a";
    return this.withRemoteTip("trunk000");
  }

  /** The human's tracked edit did not survive. */
  get humanEditLost() {
    this.#evidence.humanEditPreserved = "false";
    return this;
  }

  /** @returns {CandidateEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

/** @typedef {{ readonly aCandidateEvidence: CandidateEvidenceBuilder }} CandidateEvidenceMakeMe */

/** @returns {PropertyDescriptorMap} */
export function candidateEvidenceMakeMeProperties() {
  return {
    aCandidateEvidence: {
      enumerable: true,
      get() {
        return new CandidateEvidenceBuilder();
      },
    },
  };
}
