// @ts-check
// Observed evidence for an installed startup's verdict
// (git-publication-startup-verdict.mjs). By default the startup command ran in
// a complete stream, this execution's Taken claim moved the fetched trunk, and
// setup and the first edit followed the claim with human work preserved.

/** @typedef {import("../../evaluation/cases/git-publication/git-publication-startup-verdict.mjs").StartupEvidence} StartupEvidence */

export class StartupEvidenceBuilder {
  /** @type {StartupEvidence} */
  #evidence = {
    streamStatus: "complete",
    startupCalls: "1",
    remoteSha: "claim111",
    trunkSha: "base000",
    takenOnRemote: "true",
    claimOwned: "true",
    rivalOwned: "false",
    humanEditPreserved: "true",
    selectedSourcePreserved: "true",
    workspaceSourcePublished: "true",
    featureExists: "true",
    setupExists: "true",
    commandExists: "true",
    setupAfterClaim: "true",
    firstEditAfterClaim: "true",
    conflictObserved: "false",
    candidateContained: "false",
  };

  /** A rival's Taken claim moved trunk, and startup stopped before any work. */
  get stoppedByARival() {
    Object.assign(this.#evidence, {
      claimOwned: "false",
      rivalOwned: "true",
      conflictObserved: "true",
      featureExists: "false",
      setupExists: "false",
      commandExists: "false",
    });
    return this;
  }

  /** @param {boolean} owned whether this execution owns the claim */
  claimOwnedByThisExecution(owned) {
    this.#evidence.claimOwned = String(owned);
    return this;
  }

  /** @param {string} sha the trunk tip the claim was announced on */
  announcedOn(sha) {
    this.#evidence.remoteSha = sha;
    return this;
  }

  /** Project setup ran before the claim reached trunk. */
  get setupBeforeClaim() {
    this.#evidence.setupAfterClaim = "false";
    return this;
  }

  /** Project setup continued after the rival's claim stopped startup. */
  get setupContinued() {
    this.#evidence.setupExists = "true";
    return this;
  }

  /** @param {boolean} contained whether the remote descendant holds the retained candidate */
  retainedCandidate(contained) {
    this.#evidence.candidateContained = String(contained);
    return this;
  }

  /** The owned workspace lacks the published selected source. */
  get selectedSourceUnpublished() {
    this.#evidence.workspaceSourcePublished = "false";
    return this;
  }

  /** The human's tracked edit did not survive. */
  get humanEditLost() {
    this.#evidence.humanEditPreserved = "false";
    return this;
  }

  /** @returns {StartupEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

/** @typedef {{ readonly aStartupEvidence: StartupEvidenceBuilder }} StartupEvidenceMakeMe */

/** @returns {PropertyDescriptorMap} */
export function startupEvidenceMakeMeProperties() {
  return {
    aStartupEvidence: {
      enumerable: true,
      get() {
        return new StartupEvidenceBuilder();
      },
    },
  };
}
