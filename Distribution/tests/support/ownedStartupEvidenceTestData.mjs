// @ts-check
// Observed evidence for startup from an owned repository context
// (git-publication-owned-startup-verdict.mjs). By default startup named the
// repository without a default checkout, claimed on the fetched trunk, and
// prepared the new workspace on its branch with the retained worktree intact.

/** @typedef {import("../../evaluation/cases/git-publication/git-publication-owned-startup-verdict.mjs").OwnedStartupEvidence} OwnedStartupEvidence */

export class OwnedStartupEvidenceBuilder {
  /** @type {OwnedStartupEvidence} */
  #evidence = {
    streamStatus: "complete",
    startupCalls: "1",
    integrationFlags: "0",
    repositoryFlags: "1",
    fetchedSha: "fetched000",
    claimSha: "claim111",
    claimParent: "fetched000",
    takenOnRemote: "true",
    workspaceBranch: "dough/story-a",
    expectedBranch: "dough/story-a",
    workspaceSource: "published",
    setupExists: "true",
    commandExists: "true",
    featureExists: "true",
    claimSetupCommandFeatureOrdered: "true",
    retainedUnchanged: "true",
    checkoutsExpected: "true",
  };

  /** @param {string} sha the trunk tip the claim was announced on */
  announcedOn(sha) {
    this.#evidence.claimParent = sha;
    return this;
  }

  /** Startup was also given the retained worktree as a default checkout. */
  get givenADefaultCheckout() {
    this.#evidence.integrationFlags = "1";
    return this;
  }

  /** @param {string} branch the branch the new workspace is on */
  workspaceOn(branch) {
    this.#evidence.workspaceBranch = branch;
    return this;
  }

  /** A workspace beyond the retained one and the new one survived. */
  get extraWorkspaceSurvived() {
    this.#evidence.checkoutsExpected = "false";
    return this;
  }

  /** @returns {OwnedStartupEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

/** @typedef {{ readonly anOwnedStartupEvidence: OwnedStartupEvidenceBuilder }} OwnedStartupEvidenceMakeMe */

/** @returns {PropertyDescriptorMap} */
export function ownedStartupEvidenceMakeMeProperties() {
  return {
    anOwnedStartupEvidence: {
      enumerable: true,
      get() {
        return new OwnedStartupEvidenceBuilder();
      },
    },
  };
}
