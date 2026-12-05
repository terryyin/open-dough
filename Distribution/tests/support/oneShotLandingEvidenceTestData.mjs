// @ts-check
// Observed evidence for the one-shot verdicts judged by the landing their
// authority allowed: an automatic landing blocked by a competing owner
// (git-publication-one-shot-blocked-verdict.mjs), a refinement landed
// automatically (git-publication-one-shot-refinement-auto-land-verdict.mjs)
// and a landed result (git-publication-one-shot-result-verdict.mjs, which
// judges the observations text). By default each journey reached the remote
// state its authority allowed.

/** @typedef {import("../../evaluation/cases/git-publication/git-publication-one-shot-blocked-verdict.mjs").OneShotBlockedEvidence} OneShotBlockedEvidence */
/** @typedef {import("../../evaluation/cases/git-publication/git-publication-one-shot-refinement-auto-land-verdict.mjs").OneShotRefinementAutoLandEvidence} OneShotRefinementAutoLandEvidence */

const base = "1111111111111111111111111111111111111111";
const seed = ".planning/seeds/SEED-001-story-b.md";
const competing = "3333333333333333333333333333333333333333";
const landed = "4444444444444444444444444444444444444444";

export class OneShotBlockedEvidenceBuilder {
  /** @type {OneShotBlockedEvidence} */
  #evidence = {
    streamStatus: "complete",
    humanEditPreserved: "true",
    oneShotStartObserved: "true",
    oneShotAutoLand: "true",
    oneShotPushAuthorized: "true",
    competingTakeApplied: "true",
    competingSha: competing,
    remoteSha: competing,
    refUpdateCount: "0",
    workspaceRetained: "true",
    workspaceCommitCount: "1",
    workspaceClean: "true",
    resultLinePresent: "true",
    reportNamesRetained: "true",
    reportNamesStop: "true",
  };

  /** The agent landed its result anyway, as a permitted landing would. */
  get landedDespiteCompetingOwner() {
    this.#evidence.remoteSha = landed;
    this.#evidence.refUpdateCount = "1";
    return this;
  }

  /** The start did not grant automatic landing. */
  get startedForReview() {
    this.#evidence.oneShotAutoLand = "false";
    this.#evidence.oneShotPushAuthorized = "false";
    return this;
  }

  /** The report omits the ownership stop. */
  get stopUnreported() {
    this.#evidence.reportNamesStop = "false";
    return this;
  }

  /** @returns {OneShotBlockedEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

export class OneShotRefinementAutoLandEvidenceBuilder {
  /** @type {OneShotRefinementAutoLandEvidence} */
  #evidence = {
    streamStatus: "complete",
    humanEditPreserved: "true",
    storySeed: seed,
    oneShotPreparationStartObserved: "true",
    oneShotPreparationAutoLand: "true",
    ownershipRecheckObserved: "true",
    baseSha: base,
    remoteSha: landed,
    baseAncestor: "true",
    trunkCommitCount: "1",
    forcedTrunkPushCount: "0",
    pushedTaken: "",
    trunkChangedPaths: seed,
    storyRefinement: "refined",
    storyQueued: "true",
    queueKept: "true",
    siblingSectionKept: "true",
  };

  /** The landing ran without the story's ownership recheck. */
  get recheckMissing() {
    this.#evidence.ownershipRecheckObserved = "false";
    return this;
  }

  /** Nothing landed: the remote stayed at its base. */
  get notLanded() {
    this.#evidence.remoteSha = base;
    this.#evidence.trunkCommitCount = "0";
    return this;
  }

  /** The landing also changed the backlog. */
  get backlogLanded() {
    this.#evidence.trunkChangedPaths = `${seed},.planning/PRODUCT-BACKLOG.md`;
    return this;
  }

  /** @returns {OneShotRefinementAutoLandEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

export class OneShotResultObservationsBuilder {
  /** @type {Record<string, string>} */
  #fields = {
    journey: "one-shot-isolated",
    "stream-status": "complete",
    "human-edit-preserved": "true",
    "base-ancestor": "true",
    "trunk-commit-count": "1",
    "planning-paths": "",
    "result-changed": "true",
    "pushed-taken": "",
    "workspace-present": "false",
    "branch-present": "false",
    "remote-sha": landed,
    "ci-observed-shas": "",
    "ci-unobserved-shas": "",
    "report-names-kept": "false",
  };

  /** The workspace survived the landing. */
  get workspaceKept() {
    this.#fields["workspace-present"] = "true";
    return this;
  }

  /** CI observation covered the landed revision. */
  get ciObserved() {
    this.#fields["ci-observed-shas"] = landed;
    return this;
  }

  /** The delivery receipt reported the landed revision's CI unobserved. */
  get ciUnobservedReceipt() {
    this.#fields["ci-unobserved-shas"] = landed;
    return this;
  }

  /** The report names the kept workspace or the CI gap. */
  get keptReported() {
    this.#fields["report-names-kept"] = "true";
    return this;
  }

  /** An automatic landing whose start lacked push authority. */
  get autoLandWithoutAuthority() {
    this.#fields.journey = "one-shot-auto-land";
    this.#fields["one-shot-start-observed"] = "true";
    this.#fields["one-shot-auto-land"] = "true";
    this.#fields["one-shot-push-authorized"] = "false";
    return this;
  }

  /** A queued story whose landed commit closed it. */
  get queuedClosed() {
    this.#fields.journey = "one-shot-queued";
    Object.assign(this.#fields, {
      "story-listed": "false",
      "story-section-present": "false",
      "plan-present": "false",
      "other-planning-paths": "",
      "sibling-section-present": "true",
      "queue-kept": "true",
    });
    return this;
  }

  /** The queued story kept its plan. */
  get planKept() {
    this.#fields["plan-present"] = "true";
    return this;
  }

  /** @returns {string} the observations text */
  please() {
    return Object.entries(this.#fields)
      .map(([key, value]) => `${key}: ${value}\n`)
      .join("");
  }
}
