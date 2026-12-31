// A run killed outright cannot end its command in the clock's record.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  identifyRunProcess,
  settleGoneRuns,
} from "../../../src/skills/dough-execute-plan/scripts/slice-clock-gone-run.mjs";
import { until } from "../../support/local-test-suite-fixtures.mjs";
import {
  executionWorktree,
  proofFiles,
} from "../../support/slice-clock-fixture.mjs";
import { endProcess } from "./process-lifetime-test-fixtures.mjs";

const story = "SEED-010#count-active-time-after-a-stopped-command";

// Starts `named` at minute 0 and a run at minute 6, whose process is killed
// outright once its command has started.
async function executionWithKilledRun(t, ...named) {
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
  run.child.kill("SIGKILL");
  await run.finished;
  return execution;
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
    const { worktree, time, clock } = await executionWithKilledRun(t, ...named);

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

// An entry whose open command's run had this process's PID and another title.
const entryWithReusedPid = (differing = {}) => ({
  periods: [{ startedAt: 0, endedAt: null }],
  commands: [
    {
      id: "earlier",
      startedAt: 6,
      endedAt: null,
      process: {
        ...identifyRunProcess("this-test"),
        title: "slice-clock-run:earlier",
        ...differing,
      },
    },
  ],
});

test("a run whose PID now belongs to another live process is gone", () => {
  const entry = entryWithReusedPid();

  settleGoneRuns(entry);

  assert.equal(entry.commands[0].endedAt, 6);
  assert.equal(entry.commands[0].endEstimated, true);
});

test("a command counts as running while the process table cannot be read", (t) => {
  const entry = entryWithReusedPid();
  const before = structuredClone(entry);
  const { PATH } = process.env;
  t.after(() => Object.assign(process.env, { PATH }));
  process.env.PATH = "/no-ps-here";

  settleGoneRuns(entry);

  assert.deepEqual(entry, before);
});

test("a command whose run belongs to another PID namespace counts as running", () => {
  const entry = entryWithReusedPid({ pidNamespace: "pid:[1]" });
  const before = structuredClone(entry);

  settleGoneRuns(entry);

  assert.deepEqual(entry, before);
});
