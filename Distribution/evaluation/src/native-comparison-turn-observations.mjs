// @ts-check
// Interpret the runner's observed turn statuses and effort counters, keeping
// unobserved commands and turns out of the totals.
/** Convert a retained effort field to its numeric contribution.
 * @param {string} value
 */
export const observedNumber = (value) => Number.parseFloat(value) || 0;

/** @param {string} text @param {number} turns @param {string[]} emptyEvents */
export function observeTurns(text, turns, emptyEvents) {
  /** @type {Map<number, {status?: string, commands?: number, seconds?: number, event?: string}>} */
  const observations = new Map();
  let seen = 0,
    completed = 0,
    commands = 0;
  let failed = false,
    stop = "",
    assessment = "",
    preparation = 0,
    total = 0;
  for (const row of text.split("\n")) {
    const [key = "", value = ""] = row.trim().split(/\s+/);
    if (key === "unstarted:") {
      failed = true;
      stop = `${row.slice(11)}; no session started`;
    }
    const turnField = /^turn-(\d+)-([^:]+):$/.exec(key);
    if (turnField) {
      const number = Number(turnField[1]),
        field = turnField[2];
      const turn = observations.get(number) ?? {};
      if (field === "status") {
        seen++;
        turn.status = value;
        if (value === "completed") completed++;
      }
      if (field === "commands" && /^\d+$/.test(value)) {
        turn.commands = Number(value);
        commands += turn.commands;
      }
      if (field === "seconds") turn.seconds = observedNumber(value);
      if (field === "event") turn.event = value;
      if (field === "stopped" && !stop)
        stop = `turn ${number} ${turn.status ?? ""}: ${row.slice(key.length + 1)}`;
      observations.set(number, turn);
    }
    if (key === "assessment-status:") assessment = value;
    if (key === "preparation-seconds:") preparation = observedNumber(value);
    if (key === "total-seconds:") total = observedNumber(value);
  }
  const complete =
    !failed && completed === turns && seen === turns && assessment !== "";
  if (!stop && !complete)
    stop =
      seen === 0 && !failed
        ? "the arm left no observations"
        : "no case assessment";
  const empty = [...observations.values()].filter(
    (turn) => turn.event !== undefined && emptyEvents.includes(turn.event),
  );
  return {
    complete: complete ? "yes" : "no",
    assessment: !assessment
      ? "missing"
      : assessment === "pass"
        ? "passed"
        : "failed",
    stopped: stop || "none",
    unobservedTurns:
      completed >= turns
        ? "none"
        : completed + 1 === turns
          ? String(turns)
          : `${completed + 1}-${turns}`,
    turns: String(seen),
    wakes: String(Math.max(0, seen - 1)),
    emptyWakes: String(empty.length),
    emptyWakeCommands: String(
      empty.reduce((sum, turn) => sum + (turn.commands ?? 0), 0),
    ),
    emptyWakeSeconds: empty
      .reduce((sum, turn) => sum + (turn.seconds ?? 0), 0)
      .toFixed(1),
    commands: String(commands),
    seconds: total.toFixed(1),
    preparationSeconds: preparation.toFixed(1),
  };
}
