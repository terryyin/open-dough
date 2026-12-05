// @ts-check
/** @typedef {import("../../evaluation/src/native-comparison-verdict.mjs").PairObservation} PairObservation */
/** @typedef {import("../../evaluation/src/native-comparison-verdict.mjs").ArmObservation} ArmObservation */
/** @typedef {import("../../evaluation/src/native-comparison-verdict.mjs").Arm} Arm */
/** @typedef {import("../../evaluation/src/native-comparison-verdict.mjs").Condition} Condition */

export class NativeComparisonPairBuilder {
  /** @type {PairObservation} */
  #pair = {
    baseline: {
      payload: "a".repeat(40),
      complete: "yes",
      stopped: "none",
      assessment: "passed",
      commands: "3",
    },
    candidate: {
      payload: "b".repeat(40),
      complete: "yes",
      stopped: "none",
      assessment: "passed",
      commands: "3",
    },
    basis: "same",
    projectBasis: "same",
    conditions: {
      host: { match: "same", detail: "same" },
      settings: { match: "same", detail: "same" },
      events: { match: "same", detail: "same" },
    },
    criteria: "sufficient",
  };

  /**
   * @param {Arm} arm
   * @param {Partial<ArmObservation>} facts
   */
  withArm(arm, facts) {
    this.#pair[arm] = { ...this.#pair[arm], ...facts };
    return this;
  }

  /** @param {string} match */
  withCaseBasis(match) {
    this.#pair.basis = match;
    return this;
  }

  /** @param {string} match */
  withProjectBasis(match) {
    this.#pair.projectBasis = match;
    return this;
  }

  /**
   * @param {Condition} condition
   * @param {string} match
   * @param {string} [detail]
   */
  withCondition(condition, match, detail = match) {
    this.#pair.conditions[condition] = { match, detail };
    return this;
  }

  /** @param {string} criteria */
  withCriteria(criteria) {
    this.#pair.criteria = criteria;
    return this;
  }

  please() {
    return structuredClone(this.#pair);
  }
}
