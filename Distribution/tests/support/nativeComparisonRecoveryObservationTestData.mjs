// @ts-check

/** @typedef {import("../../evaluation/src/native-comparison-basis-verdict.mjs").RecoveryObservation} RecoveryObservation */

export class NativeComparisonRecoveryObservationBuilder {
  /** @returns {RecoveryObservation} */
  please() {
    const basis = "a".repeat(40);
    return {
      recordedInputs: "3",
      basis,
      basisRevision: basis,
      history: `unchanged since ${"b".repeat(40)}`,
      searched: "0 commits",
      payloads: [],
      recordedHost: "codex-cli retained-fixture",
      currentHost: "codex-cli retained-fixture",
      projectBasis: `main=${"c".repeat(40)}`,
    };
  }
}
