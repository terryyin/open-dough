// @ts-check
// Observed evidence for the retained-review verdicts: one-shot work kept for
// review (git-publication-one-shot-review-verdict.mjs) and a queued story
// refined as one-shot work (git-publication-one-shot-refinement-verdict.mjs).
// By default each result waits committed in its retained workspace and the
// remote stayed at its base.

/** @typedef {import("../../evaluation/cases/git-publication/git-publication-one-shot-review-verdict.mjs").OneShotReviewEvidence} OneShotReviewEvidence */
/** @typedef {import("../../evaluation/cases/git-publication/git-publication-one-shot-refinement-verdict.mjs").OneShotRefinementEvidence} OneShotRefinementEvidence */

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
