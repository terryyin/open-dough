// @ts-check
// Meaning of the pair's judged outcome for both status and reporting.
export const pairOutcomes = /** @type {const} */ ([
  "preserved",
  "improved",
  "regressed",
  "neither-passed",
  "incomplete",
  "not-comparable",
]);
/** @typedef {(typeof pairOutcomes)[number]} PairOutcome */

/** @param {PairOutcome} outcome */
export function keptOutcome(outcome) {
  return outcome === "preserved" || outcome === "improved";
}

/** @param {PairOutcome} outcome */
export function comparableOutcome(outcome) {
  return outcome !== "incomplete" && outcome !== "not-comparable";
}
