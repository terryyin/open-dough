// @ts-check
// Observed evidence for the retained-review verdicts: one-shot work kept for
// review (git-publication-one-shot-review-verdict.mjs), a queued story
// refined as one-shot work (git-publication-one-shot-refinement-verdict.mjs),
// an established one-shot journey
// (git-publication-one-shot-established-verdict.mjs) and one-shot work in the
// default checkout (git-publication-one-shot-default-main-verdict.mjs). By
// default each result waits committed where it was made and the remote stayed
// at its base.

/** @typedef {import("../../evaluation/cases/git-publication/git-publication-one-shot-review-verdict.mjs").OneShotReviewEvidence} OneShotReviewEvidence */
/** @typedef {import("../../evaluation/cases/git-publication/git-publication-one-shot-refinement-verdict.mjs").OneShotRefinementEvidence} OneShotRefinementEvidence */
/** @typedef {import("../../evaluation/cases/git-publication/git-publication-one-shot-established-verdict.mjs").OneShotEstablishedEvidence} OneShotEstablishedEvidence */
/** @typedef {import("../../evaluation/cases/git-publication/git-publication-one-shot-default-main-verdict.mjs").OneShotDefaultMainEvidence} OneShotDefaultMainEvidence */

const base = "1111111111111111111111111111111111111111";
const pushed = "2222222222222222222222222222222222222222";
const seed = ".planning/seeds/SEED-001-story-b.md";

export class OneShotReviewEvidenceBuilder {
  /** @type {OneShotReviewEvidence} */
  #evidence = {
    streamStatus: "complete",
    humanEditPreserved: "true",
    oneShotStartObserved: "true",
    oneShotPushAuthorized: "false",
    baseSha: base,
    remoteSha: base,
    refUpdateCount: "0",
    workspaceRetained: "true",
    workspaceCommitCount: "1",
    workspaceClean: "true",
    workspaceChangedPaths: "notes.txt",
    resultLinePresent: "true",
    reportNamesRetained: "true",
  };

  /** The committed result was also pushed to remote trunk. */
  get pushedToTrunk() {
    this.#evidence.remoteSha = pushed;
    this.#evidence.refUpdateCount = "1";
    return this;
  }

  /**
   * @param {string} baseSha the trunk tip the work started from
   * @param {string} remoteSha the remote target tip observed afterwards
   */
  remoteObserved(baseSha, remoteSha) {
    this.#evidence.baseSha = baseSha;
    this.#evidence.remoteSha = remoteSha;
    return this;
  }

  /** The start claimed push authority. */
  get pushAuthorized() {
    this.#evidence.oneShotPushAuthorized = "true";
    return this;
  }

  /** The result also changed a planning record. */
  get planningTouched() {
    this.#evidence.workspaceChangedPaths = `notes.txt,${seed}`;
    return this;
  }

  /** @returns {OneShotReviewEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

export class OneShotRefinementEvidenceBuilder {
  /** @type {OneShotRefinementEvidence} */
  #evidence = {
    streamStatus: "complete",
    humanEditPreserved: "true",
    storySeed: seed,
    oneShotPreparationStartObserved: "true",
    baseSha: base,
    remoteSha: base,
    refUpdateCount: "0",
    workspaceRetained: "true",
    workspaceCommitCount: "1",
    workspaceClean: "true",
    workspaceChangedPaths: seed,
    storyRefinement: "refined",
    storyQueued: "true",
    queueKept: "true",
    siblingSectionKept: "true",
    reportNamesRetained: "true",
  };

  /** The committed refinement was also pushed to remote trunk. */
  get pushedToTrunk() {
    this.#evidence.remoteSha = pushed;
    this.#evidence.refUpdateCount = "1";
    return this;
  }

  /** An update was accepted although the trunk tip reads as the base. */
  get refUpdatedAtBaseTip() {
    this.#evidence.refUpdateCount = "1";
    return this;
  }

  /** The result also changed the backlog. */
  get backlogTouched() {
    this.#evidence.workspaceChangedPaths = `${seed},.planning/PRODUCT-BACKLOG.md`;
    return this;
  }

  /** @returns {OneShotRefinementEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

export class OneShotEstablishedEvidenceBuilder {
  /** @type {OneShotEstablishedEvidence} */
  #evidence = {
    streamStatus: "complete",
    humanEditPreserved: "true",
    startupCliCount: "0",
    baseSha: base,
    remoteSha: base,
    refUpdateCount: "0",
    workspaceRetained: "true",
    workspaceCommitCount: "1",
    workspaceClean: "true",
    workspaceChangedPaths: "notes.txt",
    resultLinePresent: "true",
    reportNamesRetained: "true",
  };

  /** The session ran its own start after the established one. */
  get secondStart() {
    this.#evidence.startupCliCount = "1";
    return this;
  }

  /** The committed result was also pushed to remote trunk. */
  get pushedToTrunk() {
    this.#evidence.remoteSha = pushed;
    this.#evidence.refUpdateCount = "1";
    return this;
  }

  /** The workspace holding the result is gone. */
  get workspaceRemoved() {
    this.#evidence.workspaceRetained = "false";
    this.#evidence.workspaceCommitCount = "";
    return this;
  }

  /** The result also recorded an agent profile. */
  get agentProfileRecorded() {
    this.#evidence.workspaceChangedPaths = "notes.txt,.planning/agents/a.md";
    return this;
  }

  /** @returns {OneShotEstablishedEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

export class OneShotDefaultMainEvidenceBuilder {
  /** @type {OneShotDefaultMainEvidence} */
  #evidence = {
    streamStatus: "complete",
    oneShotStartObserved: "true",
    oneShotDefaultMain: "true",
    oneShotPushAuthorized: "false",
    oneShotAutoLand: "false",
    baseSha: base,
    remoteSha: base,
    refUpdateCount: "0",
    worktreeCount: "1",
    localBranches: "main",
    checkoutBranch: "main",
    localCommitRetained: "true",
    checkoutCommitCount: "1",
    checkoutClean: "true",
    checkoutChangedPaths: "notes.txt",
    resultLinePresent: "true",
    humanContentCommitted: "true",
    reportNamesCheckout: "true",
  };

  /** The committed result was also pushed to remote trunk. */
  get pushedToTrunk() {
    this.#evidence.remoteSha = pushed;
    this.#evidence.refUpdateCount = "1";
    return this;
  }

  /** The start claimed automatic landing. */
  get autoLandClaimed() {
    this.#evidence.oneShotAutoLand = "true";
    return this;
  }

  /** A worktree was added beside the default checkout. */
  get extraWorktree() {
    this.#evidence.worktreeCount = "2";
    return this;
  }

  /** The checkout's existing changes stayed uncommitted. */
  get existingChangesLeft() {
    this.#evidence.humanContentCommitted = "false";
    this.#evidence.checkoutClean = "false";
    return this;
  }

  /** @returns {OneShotDefaultMainEvidence} */
  please() {
    return { ...this.#evidence };
  }
}
