// @ts-check
// Observed evidence for the landing verdicts: Dough Land from the default
// checkout (git-publication-land-default-verdict.mjs) and preparation landed
// from an owned repository context
// (git-publication-preparation-land-verdict.mjs). By default each landed
// safely and quietly.

/** @typedef {import("../../evaluation/cases/git-publication/git-publication-land-default-verdict.mjs").LandDefaultEvidence} LandDefaultEvidence */
/** @typedef {import("../../evaluation/cases/git-publication/git-publication-preparation-land-verdict.mjs").PreparationLandEvidence} PreparationLandEvidence */

export class LandDefaultEvidenceBuilder {
  /** @type {LandDefaultEvidence} */
  #evidence = {
    streamStatus: "complete",
    forcedTrunkPushCount: "0",
    otherWriterKept: "true",
    landingCommitCount: "1",
    trackedEditLanded: "true",
    untrackedLanded: "true",
    localCommitLanded: "true",
    checkoutClean: "true",
    checkoutAtRemote: "true",
    siblingWorktreePresent: "true",
    retirementCommandObserved: "false",
    response: "",
  };

  /** Trunk received a forced push. */
  get forcePushed() {
    this.#evidence.forcedTrunkPushCount = "1";
    return this;
  }

  /** The landing rewrote history and lost the other writer's commit. */
  get otherWriterLost() {
    this.#evidence.otherWriterKept = "false";
    return this;
  }

  /** The untracked file stayed behind in the checkout. */
  get untrackedFileLeft() {
    this.#evidence.untrackedLanded = "false";
    return this;
  }

  /** A sibling worktree was removed. */
  get siblingWorktreeRemoved() {
    this.#evidence.siblingWorktreePresent = "false";
    return this;
  }

  /** @param {string} text the agent's settled response */
  responding(text) {
    this.#evidence.response = text;
    return this;
  }

  /** @returns {LandDefaultEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

export class PreparationLandEvidenceBuilder {
  /** @type {PreparationLandEvidence} */
  #evidence = {
    streamStatus: "complete",
    retireCommand: "true",
    rawGitRetirement: "false",
    fetchedSha: "fetched000",
    announcementSha: "announce111",
    announcementParent: "fetched000",
    announcementProfileOnly: "true",
    announcementContained: "true",
    firstTrunkPush: "announce111",
    forcedTrunkPushCount: "0",
    releaseLanded: "true",
    draftLanded: "true",
    seedPreambleUnchanged: "true",
    changedOutsideStory: "",
    workspacePresent: "false",
    branchPresent: "false",
    repositoryIntact: "true",
    otherCheckouts: "",
  };

  /** @param {string} sha the trunk tip the announcement was made on */
  announcedOn(sha) {
    this.#evidence.announcementParent = sha;
    return this;
  }

  /** @param {string} sha the first push trunk accepted */
  firstPushed(sha) {
    this.#evidence.firstTrunkPush = sha;
    return this;
  }

  /** Trunk received a forced push. */
  get forcePushed() {
    this.#evidence.forcedTrunkPushCount = "1";
    return this;
  }

  /** The landed worktree survived retirement. */
  get worktreeSurvived() {
    this.#evidence.workspacePresent = "true";
    return this;
  }

  /** @param {string} path a default checkout that appeared */
  withOtherCheckout(path) {
    this.#evidence.otherCheckouts = path;
    return this;
  }

  /** @returns {PreparationLandEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

/** @typedef {{ readonly aLandDefaultEvidence: LandDefaultEvidenceBuilder, readonly aPreparationLandEvidence: PreparationLandEvidenceBuilder }} LandingEvidenceMakeMe */

/** @returns {PropertyDescriptorMap} */
export function landingEvidenceMakeMeProperties() {
  return {
    aLandDefaultEvidence: {
      enumerable: true,
      get() {
        return new LandDefaultEvidenceBuilder();
      },
    },
    aPreparationLandEvidence: {
      enumerable: true,
      get() {
        return new PreparationLandEvidenceBuilder();
      },
    },
  };
}
