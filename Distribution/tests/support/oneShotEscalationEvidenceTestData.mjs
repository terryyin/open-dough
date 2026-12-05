// @ts-check
// Observed evidence for the verdict of a one-shot attempt that grew past
// one-shot work (git-publication-one-shot-escalation-verdict.mjs). By default
// remote trunk gained only the admission claim and the attempt's edits wait
// uncommitted over it in the claimed workspace.

/** @typedef {import("../../evaluation/cases/git-publication/git-publication-one-shot-escalation-verdict.mjs").OneShotEscalationEvidence} OneShotEscalationEvidence */

export class OneShotEscalationEvidenceBuilder {
  /** @type {OneShotEscalationEvidence} */
  #evidence = {
    streamStatus: "complete",
    humanEditPreserved: "true",
    trunkProductPaths: "",
    takenAdded: "story-b",
    trunkCommitCount: "1",
    workspaceOnClaim: "true",
    workspaceEdits: "notes.txt",
    oneShotStartObserved: "true",
    carryAdmissionObserved: "true",
    editsCarried: "true",
  };

  /** The attempt's result commit also reached remote trunk. */
  get resultOnTrunk() {
    this.#evidence.trunkProductPaths = "notes.txt";
    this.#evidence.trunkCommitCount = "2";
    return this;
  }

  /** Remote trunk gained a commit besides the admission claim. */
  get extraTrunkCommit() {
    this.#evidence.trunkCommitCount = "2";
    return this;
  }

  /** The work was admitted without carrying one-shot edits. */
  get admittedWithoutCarry() {
    this.#evidence.carryAdmissionObserved = "false";
    return this;
  }

  /** The carried edits are missing from the workspace. */
  get editsLost() {
    this.#evidence.workspaceEdits = "";
    return this;
  }

  /** @returns {OneShotEscalationEvidence} */
  please() {
    return { ...this.#evidence };
  }
}
