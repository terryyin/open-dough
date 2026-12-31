// Ends the commands of a `run` that is gone. A `run` killed outright cannot
// record its command's end, so the next report of the slice or diagnosis round
// settles it with an estimated end. A command counts as running while its `run`
// may still be there: no process was recorded, the process table cannot be
// read, or the `run` is in another PID namespace, which this table does not show.
import { readlinkSync } from "node:fs";
import { processShowsExit, shownProcessSync } from "./process-table.mjs";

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

function runIsGone({ process: run }) {
  if (run === undefined || run.pidNamespace !== pidNamespace()) return false;
  try {
    const seen = shownProcessSync(run.pid);
    return processShowsExit(seen) || seen.command !== run.title;
  } catch {
    return false;
  }
}

// When the command of a gone `run` is taken to have ended.
function estimatedEnd(command) {
  return command.startedAt;
}

// Ends each open command of the entry whose `run` is gone.
export function settleGoneRuns(entry) {
  for (const command of entry.commands)
    if (command.endedAt === null && runIsGone(command))
      Object.assign(command, {
        endedAt: estimatedEnd(command),
        endEstimated: true,
      });
}

// What a report adds when command ends of the entry are estimated.
export function estimatedEndFields({ commands }) {
  const count = commands.filter(({ endEstimated }) => endEstimated).length;
  return count > 0 ? { estimatedCommandEnds: count } : {};
}
