// @ts-check
// Outcome precedes effort. The judge uses only the pair's retained observations.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** @typedef {"baseline" | "candidate"} Arm */
/** @typedef {"host" | "settings" | "events"} Condition */
/**
 * @typedef {object} ArmObservation
 * @property {string} payload
 * @property {string} complete
 * @property {string} assessment
 * @property {string} stopped
 * @property {string} commands
 */
/** @typedef {{ match: string, detail: string }} ConditionObservation */
/**
 * @typedef {object} PairObservation
 * @property {ArmObservation} baseline
 * @property {ArmObservation} candidate
 * @property {string} basis
 * @property {string} projectBasis
 * @property {Record<Condition, ConditionObservation>} conditions
 * @property {string} criteria
 */
/** @typedef {"preserved" | "improved" | "regressed" | "neither-passed" | "incomplete" | "not-comparable"} PairOutcome */
/** @typedef {{ outcome: PairOutcome, status: "pass" | "fail", reason: string }} PairVerdict */

/**
 * Parse the retained wire format. As in native-observation.sh, a field
 * reads each matching row's first word, while a value reads the first
 * matching row's whole value.
 * @param {string} text
 * @returns {PairObservation}
 */
export function pairObservation(text) {
  const lines = text.split("\n");
  /** @param {string} key */
  const field = (key) =>
    lines
      .filter((line) => line.startsWith(`${key}:`))
      .map((line) => line.split(/[ \t]+/)[1] ?? "")
      .join("\n")
      .replace(/\n+$/, "");
  /** @param {string} key */
  const value = (key) =>
    lines.find((line) => line.startsWith(`${key}: `))?.slice(key.length + 2) ??
    "";
  /** @param {Arm} arm */
  const observeArm = (arm) => ({
    payload: field(`${arm}-payload`),
    complete: field(`${arm}-complete`),
    assessment: field(`${arm}-assessment`),
    stopped: value(`${arm}-stopped`),
    commands: field(`${arm}-commands`),
  });
  /** @param {Condition} condition */
  const observeCondition = (condition) => ({
    match: field(condition),
    detail: value(condition),
  });
  return {
    baseline: observeArm("baseline"),
    candidate: observeArm("candidate"),
    basis: field("basis"),
    projectBasis: field("project-basis"),
    conditions: {
      host: observeCondition("host"),
      settings: observeCondition("settings"),
      events: observeCondition("events"),
    },
    criteria: value("criteria"),
  };
}

/**
 * @param {PairOutcome} outcome
 * @param {string} reason
 * @returns {PairVerdict}
 */
function verdict(outcome, reason) {
  return {
    outcome,
    status: outcome === "preserved" || outcome === "improved" ? "pass" : "fail",
    reason,
  };
}

/**
 * @param {PairObservation} observation
 * @returns {PairVerdict}
 */
export function judgePair(observation) {
  for (const arm of /** @type {const} */ (["baseline", "candidate"])) {
    const { payload } = observation[arm];
    if (!/^[0-9a-f]{40}$/.test(payload))
      return verdict(
        "not-comparable",
        `the ${arm} payload is not a frozen commit (${payload}); a label does not identify it`,
      );
  }
  if (observation.basis !== "same")
    return verdict(
      "not-comparable",
      `the case basis was not the same for both arms (${observation.basis})`,
    );
  if (observation.projectBasis !== "same")
    return verdict(
      "not-comparable",
      `the arms started from different project states (${observation.projectBasis})`,
    );
  for (const arm of /** @type {const} */ (["baseline", "candidate"])) {
    const { complete, stopped } = observation[arm];
    if (complete !== "yes") {
      const stop = stopped && stopped !== "none" ? ` (${stopped})` : "";
      return verdict(
        "incomplete",
        `the ${arm} arm did not complete its journey${stop}; no outcome or effort comparison is claimed`,
      );
    }
  }
  for (const condition of /** @type {const} */ ([
    "host",
    "settings",
    "events",
  ])) {
    const { match, detail } = observation.conditions[condition];
    if (match !== "same")
      return verdict(
        "not-comparable",
        `the arms' ${condition} were not matched (${detail})`,
      );
  }
  if (observation.criteria && observation.criteria !== "sufficient")
    return verdict(
      "not-comparable",
      `the requested comparison criteria lack sufficient evidence (${observation.criteria})`,
    );
  const baseline = observation.baseline.assessment;
  const candidate = observation.candidate.assessment;
  switch (`${baseline}/${candidate}`) {
    case "passed/passed":
      return verdict(
        "preserved",
        "both arms passed their case assessment: the candidate preserved the outcome and its proof",
      );
    case "failed/passed":
      return verdict(
        "improved",
        "the candidate passed its case assessment where the baseline failed",
      );
    case "passed/failed":
      return verdict(
        "regressed",
        "the candidate failed its case assessment where the baseline passed; lower effort cannot offset a missed decision or proof",
      );
    case "failed/failed":
      return verdict(
        "neither-passed",
        "both arms failed their case assessment; their failures are the comparison result",
      );
    default:
      return verdict(
        "incomplete",
        `an arm has no case assessment (baseline ${baseline || "missing"}, candidate ${candidate || "missing"})`,
      );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) throw new Error("pair observations are required");
  const { status, outcome, reason } = judgePair(
    pairObservation(readFileSync(file, "utf8")),
  );
  console.log(`${status}\n${outcome}\n${reason}`);
}
