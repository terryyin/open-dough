// A run killed outright cannot end its command in the clock's record.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  identifyRunProcess,
  noteAlive,
  settleGoneRuns,
} from "../../../src/skills/dough-execute-plan/scripts/slice-clock-gone-run.mjs";
import { until } from "../../support/local-test-suite-fixtures.mjs";
import {
  clockRecord,
  executionWorktree,
  proofFiles,
  shellThroughClock,
} from "../../support/slice-clock-fixture.mjs";
import { endProcess } from "./process-lifetime-test-fixtures.mjs";

const story = "SEED-010#count-active-time-after-a-stopped-command";
const minuteMs = 60_000;
const atMinute = (minute) =>
  Date.parse("2026-11-16T09:00:00Z") + minute * minuteMs;
const openedCommand = (record) => record.stories[story].slices[3].commands[0];

// Starts `named` at minute 0 and a run at minute 6. Its process is killed
// outright once its command has started and `beforeKill` is done.
async function executionWithKilledRun(t, named, beforeKill = async () => {}) {
  const execution = await executionWorktree(t);
  const { worktree, scratch, time, clock, launchClock, defer } = execution;
  const started = join(scratch, "command-pid");
  await clock(worktree, "start", "--identity", story, ...named);
  time.at(6);
  const run = launchClock(
    worktree,
    "run",
    ...proofFiles(scratch, "killed").flags,
    "--",
    "sh",
    "-c",
    `echo $$ > '${started}.new'; mv '${started}.new' '${started}'; exec sleep 60`,
  );
  await until("the command started", () => existsSync(started));
  const commandPid = Number(readFileSync(started, "utf8"));
  defer(() => endProcess(commandPid, "sleep 60"));
  await beforeKill(execution);
  run.child.kill("SIGKILL");
  await run.finished;
  return execution;
}

// Moves the clock to minute 7 and waits until the run of slice 3 has noted it.
async function aliveAtMinute7({ worktree, time }) {
  time.at(7);
  await until("the run noted that it is alive at minute 7", async () => {
    const record = await clockRecord(worktree);
    return openedCommand(record).aliveAt === atMinute(7);
  });
}

// What a report says about the time of a slice or round with a killed run.
function timeReport({ result }) {
  const { command, elapsedMinutes, estimatedCommandEnds } = result;
  return { command, elapsedMinutes, estimatedCommandEnds };
}

for (const [name, ...named] of [
  ["slice", "--slice", "2"],
  ["diagnosis round", "--diagnosis", "hung-suite"],
]) {
  test(`eight minutes after a run is killed, every report of its ${name} counts those minutes and one estimated command end`, async (t) => {
    const { worktree, time, clock } = await executionWithKilledRun(t, named);

    time.at(14);
    const first = await clock(worktree, "status");
    const second = await clock(worktree, "status");
    const paused = await clock(worktree, "pause");

    const counted = { elapsedMinutes: 14, estimatedCommandEnds: 1 };
    assert.deepEqual(timeReport(first), { command: "status", ...counted });
    assert.deepEqual(timeReport(second), { command: "status", ...counted });
    assert.deepEqual(timeReport(paused), { command: "pause", ...counted });
  });
}

test("a run killed after it was last alive at minute 7 ends its command there, so minute 15 has 14 active minutes and minute 16 is an overrun", async (t) => {
  const { worktree, time, clock } = await executionWithKilledRun(
    t,
    ["--slice", "3"],
    aliveAtMinute7,
  );

  time.at(15);
  const withinLimit = await clock(worktree, "status");
  const { endedAt } = openedCommand(await clockRecord(worktree));
  time.at(16);
  const past = await clock(worktree, "status");

  assert.equal(endedAt, atMinute(7));
  assert.equal(withinLimit.result.elapsedMinutes, 14);
  assert.equal(withinLimit.result.estimatedCommandEnds, 1);
  assert.equal(withinLimit.result.overrun, false);
  assert.equal(past.result.overrun, true);
});

test("a run that notes it is alive leaves the last clock command at the run's start", async (t) => {
  const { worktree } = await executionWithKilledRun(
    t,
    ["--slice", "3"],
    aliveAtMinute7,
  );

  const { lastClockCommandAt } = await clockRecord(worktree);

  assert.equal(lastClockCommandAt, atMinute(6));
});

// The command stops its own run, as a sleeping machine would, and asks for a
// status that has no `ps` to see it with.
test("a run taken for gone while it was stopped replaces the estimated end with its real one", async (t) => {
  const { worktree, scratch, time, clock } = await executionWorktree(t);
  const files = proofFiles(scratch, "stopped");
  const script = fileURLToPath(
    new URL(
      "../../../src/skills/dough-execute-plan/scripts/slice-clock.mjs",
      import.meta.url,
    ),
  );
  const bin = join(scratch, "bin");
  await clock(worktree, "start", "--identity", story, "--slice", "3");
  time.at(6);

  const ended = await shellThroughClock(
    clock,
    worktree,
    files,
    `kill -STOP $PPID
    ${time.shellStepTo(9)}
    mkdir '${bin}'; ln -s "$(command -v git)" '${bin}/git'
    PATH='${bin}' '${process.execPath}' '${script}' status
    kill -CONT $PPID`,
  );
  const during = { result: JSON.parse(readFileSync(files.log, "utf8")) };

  assert.deepEqual(timeReport(during), {
    command: "status",
    elapsedMinutes: 9,
    estimatedCommandEnds: 1,
  });
  assert.deepEqual(timeReport(ended), {
    command: "run",
    elapsedMinutes: 6,
    estimatedCommandEnds: undefined,
  });
});

// An entry whose open command was last alive at 7. Its run had this process's
// PID and another title, so a table that can answer shows it gone.
const entryWithReusedPid = (differing = {}) => ({
  periods: [{ startedAt: 0, endedAt: null }],
  commands: [
    {
      id: "earlier",
      startedAt: 6,
      endedAt: null,
      aliveAt: 7,
      process: {
        ...identifyRunProcess("this-test"),
        title: "slice-clock-run:earlier",
      },
      ...differing,
    },
  ],
});

test("a run whose PID now belongs to another live process is gone", () => {
  const entry = entryWithReusedPid();

  settleGoneRuns(entry, 8);

  assert.equal(entry.commands[0].endedAt, 7);
  assert.equal(entry.commands[0].endEstimated, true);
});

for (const [why, differing, path = process.env.PATH] of [
  ["cannot be read", {}, "/no-ps-here"],
  [
    "is another PID namespace's",
    {
      process: { ...identifyRunProcess("this-test"), pidNamespace: "pid:[1]" },
    },
  ],
  ["did not show the run to itself", { process: undefined }],
]) {
  test(`when the process table ${why}, a command is running until its run was last alive over a minute ago`, (t) => {
    const entry = entryWithReusedPid(differing);
    const running = structuredClone(entry);
    const { PATH } = process.env;
    t.after(() => Object.assign(process.env, { PATH }));
    process.env.PATH = path;

    settleGoneRuns(entry, 7 + minuteMs);
    assert.deepEqual(entry, running);

    settleGoneRuns(entry, 8 + minuteMs);
    assert.equal(entry.commands[0].endedAt, 7);
    assert.equal(entry.commands[0].endEstimated, true);
  });
}

test("a command from an older record, with neither a process nor a sign of life, counts as running", () => {
  const entry = entryWithReusedPid({ process: undefined, aliveAt: undefined });
  const before = structuredClone(entry);

  settleGoneRuns(entry, atMinute(0));

  assert.deepEqual(entry, before);
});

test("a run's next sign of life reopens its command when the end was estimated", () => {
  const entry = entryWithReusedPid();
  settleGoneRuns(entry, 8);

  noteAlive(entry.commands[0], 9);

  const { endedAt, endEstimated, aliveAt } = entry.commands[0];
  assert.deepEqual(
    { endedAt, endEstimated, aliveAt },
    { endedAt: null, endEstimated: undefined, aliveAt: 9 },
  );
});

test("a run's sign of life leaves an end settled by an ended session", () => {
  const entry = entryWithReusedPid({ endedAt: 8 });
  const settled = structuredClone(entry);

  noteAlive(entry.commands[0], 9);

  assert.deepEqual(entry, settled);
});
