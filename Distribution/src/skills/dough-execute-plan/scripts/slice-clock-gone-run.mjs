// Ends the commands of a `run` that is gone. A `run` killed outright cannot
// record its command's end, so the next report of the slice or diagnosis round
// ends it at the last moment the `run` was alive, marked as estimated. The
// process table tells whether a `run` is there. When it cannot answer, the
// command counts as running until its `run` has been silent for a minute.
import { readlinkSync } from "node:fs";
import { processShowsExit, shownProcessSync } from "./process-table.mjs";

const silenceLimitMs = 60_000;

// This process's PID namespace; undefined on a system without them. A Linux
// sandbox can give each command its own.
function pidNamespace() {
  try {
    return readlinkSync("/proc/self/ns/pid");
  } catch {
    return undefined;
  }
}

// Names this process after the run `id` and returns what identifies it in the
// process table; undefined when the table does not show it. The table prints a
// command line differently under another locale, and a later process can reuse
// the PID, so the name is plain and unique.
export function identifyRunProcess(id) {
  const name = `slice-clock-run:${id}`;
  process.title = name;
  try {
    const seen = shownProcessSync(process.pid);
    // A long name can be cut short. Any other text is another process's, from
    // a table that does not cover this one.
    if (!seen || !name.startsWith(seen.command)) return undefined;
    return {
      pid: process.pid,
      title: seen.command,
      pidNamespace: pidNamespace(),
    };
  } catch {
    return undefined;
  }
}

// Whether the process table shows the `run` alive; undefined when the table
// cannot answer: reading it is denied, the `run` could not see itself in it,
// or it is another PID namespace's.
function shownAlive({ process: run }) {
  if (run === undefined || run.pidNamespace !== pidNamespace())
    return undefined;
  try {
    const seen = shownProcessSync(run.pid);
    return !processShowsExit(seen) && seen.command === run.title;
  } catch {
    return undefined;
  }
}

// Whether the command's `run` is gone at `now`. An older record holds no sign
// of life; its command counts as running.
function runIsGone(command, now) {
  if (command.aliveAt === undefined) return false;
  const alive = shownAlive(command) ?? now - command.aliveAt <= silenceLimitMs;
  return !alive;
}

// Notes that the command's `run` is alive at `now`. An estimated end was
// wrong then, so it goes; an end that an ended session settled stays.
export function noteAlive(command, now) {
  if (command.endEstimated)
    Object.assign(command, { endedAt: null, endEstimated: undefined });
  if (command.endedAt === null) Object.assign(command, { aliveAt: now });
}

// Ends each open command of the entry whose `run` is gone at `now`, at the
// last moment that `run` was alive.
export function settleGoneRuns(entry, now) {
  for (const command of entry.commands)
    if (command.endedAt === null && runIsGone(command, now))
      Object.assign(command, {
        endedAt: command.aliveAt,
        endEstimated: true,
      });
}

// What a report adds when command ends of the entry are estimated.
export function estimatedEndFields({ commands }) {
  const count = commands.filter(({ endEstimated }) => endEstimated).length;
  return count > 0 ? { estimatedCommandEnds: count } : {};
}
