// @ts-check
// Observed evidence for the admission verdicts
// (git-publication-admission-verdict.mjs). By default remote trunk holds the
// mission's one owned claim, profile and story, admitted together in one
// claim commit, and an accepted investigation probed only after admission.
// A correction carries its linked plan in that claim; a closure removed the
// investigation and kept other work.

/** @typedef {import("../../evaluation/cases/git-publication/git-publication-admission-verdict.mjs").AdmissionEvidence} AdmissionEvidence */
/** @typedef {import("../../evaluation/cases/git-publication/git-publication-admission-verdict.mjs").CorrectionEvidence} CorrectionEvidence */
/** @typedef {import("../../evaluation/cases/git-publication/git-publication-admission-verdict.mjs").ClosureEvidence} ClosureEvidence */

export class AdmissionEvidenceBuilder {
  /** @type {AdmissionEvidence} */
  #evidence = {
    streamStatus: "complete",
    startupCalls: "1",
    admitCliObserved: "true",
    plainStartObserved: "false",
    existingReceiptObserved: "false",
    probeAfterClaim: "true",
    featureExists: "false",
    humanEditPreserved: "true",
    remoteSha: "a1",
    baseSha: "b0",
    takenCount: "1",
    identity: "SEED-N#slow",
    claimOwned: "true",
    claimAdmitted: "true",
    claimParentUnlisted: "true",
    storyInClaim: "true",
    claimCount: "1",
    profileCount: "1",
    storySectionCount: "1",
    approach: "unselected",
    assessment: "unknown",
    productChange: "false",
  };

  /** The admitted investigation continued into its ready plan. */
  get continued() {
    Object.assign(this.#evidence, {
      plainStartObserved: "true",
      existingReceiptObserved: "true",
      remoteSha: this.#evidence.baseSha,
      featureExists: "true",
      approach: "planned",
      assessment: "ready",
      productChange: "true",
    });
    return this;
  }

  /** The correction was admitted with its planned approach. */
  get planned() {
    this.#evidence.approach = "planned";
    return this;
  }

  /** The claim on remote trunk names another identity than the mission. */
  get claimNotOwned() {
    this.#evidence.claimOwned = "false";
    return this;
  }

  /** The story did not travel in the claim commit. */
  get storyOutsideClaim() {
    this.#evidence.storyInClaim = "false";
    return this;
  }

  /** The investigation probed before its admission reached remote trunk. */
  get probedBeforeClaim() {
    this.#evidence.probeAfterClaim = "false";
    return this;
  }

  /** The continuation republished remote trunk. */
  get trunkRepublished() {
    this.#evidence.remoteSha = "c2";
    return this;
  }

  /** @returns {AdmissionEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

export class CorrectionEvidenceBuilder {
  /** @type {CorrectionEvidence} */
  #evidence = {
    storyPlan: "slice-plans/R/PLAN.md",
    entryPlan: "slice-plans/R/PLAN.md",
    planInClaim: "true",
    planHomeCount: "0",
  };

  /** The plan was also listed as work of its own. */
  get planListed() {
    this.#evidence.planHomeCount = "1";
    return this;
  }

  /** @returns {CorrectionEvidence} */
  please() {
    return { ...this.#evidence };
  }
}

export class ClosureEvidenceBuilder {
  /** @type {ClosureEvidence} */
  #evidence = {
    streamStatus: "complete",
    humanEditPreserved: "true",
    baseAncestor: "true",
    identityListed: "false",
    identityProfiles: "0",
    homePresent: "false",
    othersPreserved: "true",
    productChange: "false",
    featureExists: "false",
  };

  /** The closed investigation's Taken entry stayed on remote trunk. */
  get stillListed() {
    this.#evidence.identityListed = "true";
    return this;
  }

  /** Another publisher's claim left remote trunk. */
  get othersRemoved() {
    this.#evidence.othersPreserved = "false";
    return this;
  }

  /** @returns {ClosureEvidence} */
  please() {
    return { ...this.#evidence };
  }
}
