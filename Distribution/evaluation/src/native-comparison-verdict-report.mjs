// @ts-check
// Report only what a retained pair observed; effort never changes the verdict.
import {
  comparableOutcome,
  keptOutcome,
} from "./native-comparison-outcome.mjs";

/** @typedef {import("./native-comparison-verdict.mjs").Arm} Arm */
/** @typedef {import("./native-comparison-verdict.mjs").ArmObservation} ArmObservation */
/** @typedef {import("./native-comparison-verdict.mjs").PairObservation} PairObservation */
/** @typedef {import("./native-comparison-outcome.mjs").PairOutcome} PairOutcome */
/** @typedef {{ effort: string[], unknowns: string[], recovery: string[] }} PairReport */

const arms = /** @type {const} */ (["baseline", "candidate"]);

/** @param {string} stopped */
export function stoppedDetail(stopped) {
  return stopped && stopped !== "none" ? ` (${stopped})` : "";
}

/** @param {string} turns */
function unobservedDetail(turns) {
  if (!turns || turns === "none") return "";
  return turns.includes("-") ? `turns ${turns}` : `turn ${turns}`;
}

/** @param {Arm} arm @param {ArmObservation} facts */
function armEffort(arm, facts) {
  const unobserved = unobservedDetail(facts.unobservedTurns);
  const partial =
    facts.complete === "yes"
      ? ""
      : `partial, ${unobserved ? `${unobserved} unobserved, ` : ""}counts cover observed turns only: `;
  return `effort-${arm}: ${partial}${facts.turns} turns, ${facts.wakes} wakes (${facts.emptyWakes} empty: ${facts.emptyWakeCommands} commands, ${facts.emptyWakeSeconds} s), ${facts.commands} commands, ${facts.seconds} s with preparation ${facts.preparationSeconds} s, ${facts.workers} workers, ${facts.recoveries} recoveries, ${facts.interventions} interventions`;
}

/** @param {string} value */
function observedNumber(value) {
  return Number.parseFloat(value) || 0;
}

/** @param {number} number @param {number} decimals */
function signed(number, decimals) {
  return `${number < 0 ? "-" : "+"}${Math.abs(number).toFixed(decimals)}`;
}

/** @param {string} usage */
function totalTokens(usage) {
  /** @type {unknown} */
  const counters = JSON.parse(usage);
  if (
    !counters ||
    typeof counters !== "object" ||
    !("total_tokens" in counters) ||
    typeof counters.total_tokens !== "number"
  )
    throw new Error("native usage has no observed total_tokens");
  return counters.total_tokens;
}

/** @param {PairObservation} pair @param {PairOutcome} outcome @param {boolean} comparable */
function effortLines(pair, outcome, comparable) {
  const lines = arms.map((arm) => armEffort(arm, pair[arm]));
  const { baseline, candidate } = pair;
  if (!comparable)
    lines.push(`effort-difference: not computed: the pair is ${outcome}`);
  else {
    const commands =
      observedNumber(candidate.commands) - observedNumber(baseline.commands);
    const seconds =
      observedNumber(candidate.seconds) - observedNumber(baseline.seconds);
    lines.push(
      `effort-difference: candidate ${signed(Math.trunc(commands), 0)} commands, ${signed(seconds, 1)} s against the baseline`,
    );
  }
  lines.push(
    `effort-standing: ${
      keptOutcome(outcome)
        ? "compared after an outcome the candidate kept; one pair supports this observation only, not a general saving"
        : `not a gain: the outcome is ${outcome}`
    }`,
  );
  if (
    baseline.nativeUsage.startsWith("{") &&
    candidate.nativeUsage.startsWith("{")
  ) {
    lines.push(
      `effort-native-usage-baseline: ${baseline.nativeUsage}`,
      `effort-native-usage-candidate: ${candidate.nativeUsage}`,
    );
    lines.push(
      comparable
        ? `effort-native-usage-difference: candidate ${totalTokens(candidate.nativeUsage) - totalTokens(baseline.nativeUsage)} processed tokens against baseline`
        : "effort-native-usage-difference: not computed",
    );
    lines.push(
      "effort-unavailable: billing cost is unknown; retained native counters are observations only",
    );
  } else {
    lines.push(
      "effort-unavailable: tokens and cost: no reusable session accounting (SEED-345 effort comparison) is available here; raw usage stays in each attempt's events-turn-*.jsonl and codex-*.jsonl records",
    );
  }
  return lines;
}

/** @param {PairObservation} pair */
export function unknownLines(pair) {
  const lines = [];
  for (const arm of arms) {
    const facts = pair[arm];
    const turns = unobservedDetail(facts.unobservedTurns);
    if (turns)
      lines.push(
        `unknown: the ${arm} arm's ${turns}: not observed${stoppedDetail(facts.stopped)}`,
      );
    if (facts.sessionRecord !== "present")
      lines.push(
        `unknown: the ${arm} arm's applied settings and workers: the host left no readable session record`,
      );
  }
  return lines;
}

/** @param {PairObservation} pair @param {PairOutcome} outcome @param {boolean} comparable */
function recoveryLines(pair, outcome, comparable) {
  if (comparable) return [];
  const lines = [
    `recovery: this record stays ${outcome} as observed; it claims no outcome, equivalence or saving`,
  ];
  for (const arm of arms) {
    const stop = stoppedDetail(pair[arm].stopped);
    if (stop)
      lines.push(
        `recovery: the ${arm} arm stopped${stop}; the runner neither retried nor resumed it, so what its session did after its last observation is uncertain: read that arm's attempt (events-turn-*.jsonl, stderr.log, final-state.txt) before relying on any of it`,
      );
  }
  lines.push(
    `recovery: for a comparison, resolve the cause above and run a fresh pair of ${pair.caseName} from the same frozen commits (--baseline ${pair.baseline.payload} --candidate ${pair.candidate.payload}) and the committed case basis; never resume a stopped session into this record`,
  );
  return lines;
}

/**
 * @param {PairObservation} pair
 * @param {PairOutcome} outcome
 * @returns {PairReport}
 */
export function reportPair(pair, outcome) {
  const comparable = comparableOutcome(outcome);
  return {
    effort: effortLines(pair, outcome, comparable),
    unknowns: unknownLines(pair),
    recovery: recoveryLines(pair, outcome, comparable),
  };
}
