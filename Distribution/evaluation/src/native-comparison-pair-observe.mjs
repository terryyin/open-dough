// @ts-check
// Project retained runner observations into the pair's observed facts, without
// judging either arm or inferring work from turns the runner could not observe.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { appliedSettings } from "./native-comparison-settings.mjs";
import { observeTurns } from "./native-comparison-turn-observations.mjs";

/** @typedef {import("./native-comparison-verdict.mjs").Arm} Arm */
/** @typedef {Omit<import("./native-comparison-verdict.mjs").ArmObservation, "nativeUsage"> & {route: string}} ObservedArm */
/** @typedef {"basis" | "project-basis" | "host" | "settings" | "events"} PairFact */
/** @typedef {"same" | "differs" | "unavailable for both arms" | "unavailable for the baseline arm" | "unavailable for the candidate arm"} FactMatch */
/** @typedef {{work: string, arm: Arm, turns: number, emptyEvents: string[], attempt: string}} ArmRequest */

/** @param {string} file */
function regularText(file) {
  return existsSync(file) && statSync(file).isFile()
    ? readFileSync(file, "utf8")
    : "";
}

/** @param {string[]} rows */
const rowText = (rows) => (rows.length ? `${rows.join("\n")}\n` : "");

/** @param {string} text */
function observeSession(text) {
  let workers = 0,
    sessionRecord = "missing",
    route = "unknown";
  for (const row of text.split("\n")) {
    const [key = "", value = ""] = row.trim().split(/\s+/);
    if (key === "codex-worker:") workers++;
    if (key === "codex-session-file:")
      sessionRecord = value === "missing" ? "missing" : "present";
    if (key === "host-route:") route = value || "unknown";
  }
  return {
    route,
    sessionRecord,
    workers: sessionRecord === "present" ? String(workers) : "unknown",
  };
}

/**
 * The runner has already retained and classified the streams. Read its
 * observations, the session record, and the frozen payload; leave the exact
 * facts compared with the other arm in the existing compare directory.
 * @param {ArmRequest} request
 * @returns {ObservedArm}
 */
export function observeArm({ work, arm, turns, emptyEvents, attempt }) {
  const observations = regularText(join(work, arm, "observations.txt"));
  const record = attempt ? regularText(join(attempt, "record")) : "";
  const rows = record.split("\n");
  const compare = join(work, `${arm}.compare`);
  mkdirSync(compare, { recursive: true });
  const facts = {
    basis: rows.filter((row) => row.startsWith("input-hash: ")),
    "project-basis": rows.filter((row) => row.startsWith("project-basis: ")),
    host: rows.filter((row) => /^native-(executable|version): /.test(row)),
    settings: appliedSettings(record),
    events: observations
      .split("\n")
      .filter((row) =>
        /^turn-\d+-(event|producer-schedule|publication-\d+-event): /.test(row),
      ),
  };
  for (const [fact, lines] of Object.entries(facts))
    writeFileSync(join(compare, fact), rowText(lines));
  const payload = regularText(join(work, `payload-${arm}.id`))
    .trimEnd()
    .split("\n")
    .map((line) => line.split(" ")[0])
    .join("\n");
  const turn = observeTurns(observations, turns, emptyEvents);
  const session = observeSession(record);
  // Property order is the retained pair observation format.
  return {
    payload,
    complete: turn.complete,
    assessment: turn.assessment,
    stopped: turn.stopped,
    unobservedTurns: turn.unobservedTurns,
    route: session.route,
    sessionRecord: session.sessionRecord,
    turns: turn.turns,
    wakes: turn.wakes,
    emptyWakes: turn.emptyWakes,
    emptyWakeCommands: turn.emptyWakeCommands,
    emptyWakeSeconds: turn.emptyWakeSeconds,
    commands: turn.commands,
    seconds: turn.seconds,
    preparationSeconds: turn.preparationSeconds,
    workers: session.workers,
    recoveries: "0",
    interventions: "0",
  };
}

/** @param {Arm} arm @param {ObservedArm} observation */
export function armObservationText(arm, observation) {
  return rowText(
    Object.entries(observation).map(
      ([key, value]) =>
        `${arm}-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value}`,
    ),
  );
}

/** @param {string} file */
const bytes = (file) => (existsSync(file) ? readFileSync(file) : undefined);

/**
 * Compare exact retained facts; only a case with no events can have a
 * meaningful empty sequence. The case basis must also match the declared one.
 * @param {string} work
 * @param {PairFact} fact
 * @returns {FactMatch}
 */
export function matchPairFact(work, fact) {
  const baseline = bytes(join(work, "baseline.compare", fact));
  const candidate = bytes(join(work, "candidate.compare", fact));
  if (fact !== "events") {
    if (!baseline?.length && !candidate?.length)
      return "unavailable for both arms";
    if (!baseline?.length) return "unavailable for the baseline arm";
    if (!candidate?.length) return "unavailable for the candidate arm";
  }
  if (!baseline || !candidate || !baseline.equals(candidate)) return "differs";
  if (fact === "basis") {
    const declared = bytes(join(work, "basis"));
    if (!declared || !baseline.equals(declared)) return "differs";
  }
  return "same";
}

/** @param {string} value @returns {PairFact} */
function pairFact(value) {
  if (
    value === "basis" ||
    value === "project-basis" ||
    value === "host" ||
    value === "settings" ||
    value === "events"
  )
    return value;
  throw new Error(`unknown pair fact: ${value}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [operation, work, armOrFact, count, events, attempt] =
    process.argv.slice(2);
  if (!work || !armOrFact)
    throw new Error("pair work and arm or fact are required");
  if (
    operation === "observe" &&
    (armOrFact === "baseline" || armOrFact === "candidate")
  ) {
    if (events === undefined || attempt === undefined)
      throw new Error("empty events and attempt are required");
    const turns = Number(count);
    if (!Number.isSafeInteger(turns) || turns < 1)
      throw new Error("a positive turn count is required");
    process.stdout.write(
      armObservationText(
        armOrFact,
        observeArm({
          work,
          arm: armOrFact,
          turns,
          emptyEvents: events.split(/\s+/).filter(Boolean),
          attempt,
        }),
      ),
    );
  } else if (operation === "match")
    console.log(matchPairFact(work, pairFact(armOrFact)));
  else throw new Error("expected a pair observation or match");
}
