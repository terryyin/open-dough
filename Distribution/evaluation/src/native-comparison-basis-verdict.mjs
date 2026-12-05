// @ts-check
// Recovery judges the recorded basis independently of the conditions of a rerun.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { observationReader } from "./native-observation.mjs";

/** @typedef {{ arm: "baseline" | "candidate", kind: "payload" | "requested", value: string }} PayloadObservation */
/** @typedef {{ recordedInputs: string, basis: string, basisRevision: string, history: string, searched: string, payloads: PayloadObservation[], recordedHost: string, currentHost: string, projectBasis: string }} RecoveryObservation */
/** @typedef {{ status: "pass" | "fail", reason: string }} RecoveryVerdict */
/** @typedef {{ availability: "possible" | "unavailable" | "not as recorded", limits: string[], summary: string }} RecoveryRerun */

/** @param {string} text @returns {RecoveryObservation} */
export function recoveryObservation(text) {
  const { rows, field, value } = observationReader(text);
  /** @type {PayloadObservation[]} */
  const payloads = [];
  for (const row of rows) {
    const match = /^(baseline|candidate)-(payload|requested)-now: (.*)$/.exec(
      row,
    );
    if (!match) continue;
    payloads.push({
      arm: match[1] === "baseline" ? "baseline" : "candidate",
      kind: match[2] === "payload" ? "payload" : "requested",
      value: match[3] ?? "",
    });
  }
  return {
    recordedInputs: field("recorded-inputs"),
    basis: field("case-basis-revision"),
    basisRevision: value("case-basis-revision"),
    history: value("record-history"),
    searched: value("case-basis-searched"),
    payloads,
    recordedHost: value("host-recorded"),
    currentHost: value("host-now"),
    projectBasis: value("project-basis-recorded"),
  };
}

/** @param {RecoveryObservation} observation @returns {RecoveryVerdict} */
export function judgeRecovery(observation) {
  const { recordedInputs, basis, history, searched } = observation;
  if (!/^[1-9][0-9]*$/.test(recordedInputs))
    return {
      status: "fail",
      reason: "the record names no input hashes, so no basis can be identified",
    };
  if (!/^[0-9a-f]{40}$/.test(basis))
    return {
      status: "fail",
      reason: `no commit of this repository holds the recorded inputs (${searched} searched): the basis is not recoverable from Git`,
    };
  if (!history.startsWith("unchanged since ") && history !== "untracked")
    return {
      status: "fail",
      reason: `the record changed after it was added (${history}): it no longer reports the observation made on its basis`,
    };
  return {
    status: "pass",
    reason: `the recorded inputs are byte-identical at ${basis}`,
  };
}

/** @param {RecoveryObservation} observation @returns {RecoveryRerun} */
export function recoveryRerun(observation) {
  const { payloads, recordedHost, currentHost, basisRevision, projectBasis } =
    observation;
  /** @type {RecoveryRerun["availability"]} */
  let availability = "possible";
  const limits = [];
  for (const { arm, kind, value } of payloads) {
    if (kind === "payload" && value.endsWith(" missing")) {
      limits.push(
        `the ${arm} payload ${value.slice(0, -8)} is not in the payload repository`,
      );
      availability = "unavailable";
    } else if (
      kind === "requested" &&
      (value.endsWith(" names no commit") || value.includes(" now names "))
    ) {
      limits.push(
        `${value.split(" ")[0]} no longer names the frozen commit; a rerun must name the commit`,
      );
    }
  }
  if (currentHost === "unavailable") {
    limits.push(`no codex is on PATH; the arms ran ${recordedHost}`);
    availability = "unavailable";
  } else if (currentHost !== recordedHost) {
    limits.push(`the host is now ${currentHost}; the arms ran ${recordedHost}`);
    if (availability !== "unavailable") availability = "not as recorded";
  }
  return {
    availability,
    limits,
    summary: `${availability}; from case basis ${basisRevision}, not the case as later refreshed; recovery never rematerializes the project basis or its services (${projectBasis})`,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [operation, path] = process.argv.slice(2);
  if (!path || (operation !== "judge" && operation !== "rerun"))
    throw new Error("recovery operation and observation path required");
  const observation = recoveryObservation(readFileSync(path, "utf8"));
  if (operation === "judge") {
    const { status, reason } = judgeRecovery(observation);
    console.log(`${status}\n${reason}`);
  } else {
    const { limits, summary } = recoveryRerun(observation);
    for (const limit of limits) console.log(`rerun-limit: ${limit}`);
    console.log(`rerun: ${summary}`);
  }
}
