// Runs one command through the slice clock: its time is excluded from the
// slice or diagnosis round running when it starts, its output goes to a log,
// and its command, checkout and result stay beside the log. Its exit status
// goes to an exit file only after that run record is complete.
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { closeSync, openSync, writeFileSync } from "node:fs";
import { constants } from "node:os";
import { resolve } from "node:path";
import {
  currentTime,
  updateRecord,
  writeWhole,
} from "./slice-clock-record.mjs";
import { pinnedRound } from "./slice-clock-diagnosis.mjs";
import { identifyRunProcess, noteAlive } from "./slice-clock-gone-run.mjs";
import { sliceOf, sliceReport } from "./slice-clock-slices.mjs";

const passedOnSignals = ["SIGTERM", "SIGINT", "SIGHUP"];
const aliveNoteEveryMs = 2_000;

// The command's exit status; a command ended by a signal reports 128 plus
// the signal's number, as a shell does. A signal that stops this process goes
// to the command instead, and stays handled after the command ends, so the end
// is still recorded.
function runToEnd(command, args, log) {
  const output = openSync(log, "w");
  return new Promise((done) => {
    const child = spawn(command, args, {
      stdio: ["ignore", output, output],
    });
    for (const signal of passedOnSignals)
      process.on(signal, () => child.kill(signal));
    child.on("error", (error) => {
      writeFileSync(output, `${error.message}\n`);
      done(127);
    });
    child.on("exit", (code, signal) =>
      done(code ?? 128 + (constants.signals[signal] ?? 0)),
    );
  }).finally(() => closeSync(output));
}

// The entry of the command `id` in the slice or round it started in.
function commandOf(record, named, id) {
  return sliceOf(record, named).commands.find((entry) => entry.id === id);
}

// Notes in the command's entry, until this process ends, that its run is
// alive. A note that fails is left to the next one, and none keeps this
// process waiting.
function keepNotingAlive(file, named, id) {
  setInterval(() => {
    try {
      updateRecord(file, (record) =>
        noteAlive(commandOf(record, named, id), currentTime()),
      );
    } catch {
      // The command goes on without this note.
    }
  }, aliveNoteEveryMs).unref();
}

// The run's report; the caller has checked its flags.
export async function runThroughClock(file, { command, args, log, exitFile }) {
  const id = randomUUID();
  const runRecord = resolve(`${log}.run.json`);
  const git = (...args) =>
    execFileSync("git", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  const evidence = {
    command: [command, ...args],
    revision: git("rev-parse", "HEAD"),
    uncommittedChanges: git("status", "--porcelain") !== "",
    startedAt: currentTime(),
    log: resolve(log),
    exitFile: resolve(exitFile),
  };
  writeWhole(runRecord, `${JSON.stringify(evidence)}\n`);
  const runProcess = identifyRunProcess(id);
  // The slice or round running when the command starts owns its interval,
  // even when it is paused before the command ends.
  const named = updateRecord(file, (record) => {
    const now = currentTime();
    Object.assign(record, { lastClockCommandAt: now });
    if (!record.running) return null;
    sliceOf(record, record.running).commands.push({
      id,
      startedAt: now,
      endedAt: null,
      aliveAt: now,
      process: runProcess,
    });
    return pinnedRound(record, record.running);
  });
  if (named) keepNotingAlive(file, named, id);
  const exitStatus = await runToEnd(command, args, log);
  const report = updateRecord(file, (record) => {
    const now = currentTime();
    Object.assign(record, { lastClockCommandAt: now });
    if (!named) return { slice: null };
    const command = commandOf(record, named, id);
    noteAlive(command, now);
    command.endedAt ??= now;
    return sliceReport(record, named, now);
  });
  writeWhole(
    runRecord,
    `${JSON.stringify({ ...evidence, endedAt: currentTime(), exitStatus })}\n`,
  );
  // Written last, so whoever waits on it reads a finished run.
  writeWhole(exitFile, `${exitStatus}\n`);
  return {
    command: "run",
    exitStatus,
    log: resolve(log),
    exitFile: resolve(exitFile),
    runRecord,
    ...report,
  };
}
