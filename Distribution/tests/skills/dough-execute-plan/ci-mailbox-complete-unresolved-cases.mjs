import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import {
  completeRevision,
  readRevisionCoverage,
  registerPushedRevision,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import { createMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs";
import { publishJson } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-json-file.mjs";
import { publishRevisionRecord } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import {
  exec,
  parseReceipt,
  register,
} from "./ci-mailbox-await-test-fixtures.mjs";
import {
  assertWorkerAlive,
  assertWorkerDead,
  overrideTerminalResultDeadline,
  workerPid,
} from "./ci-mailbox-complete-test-fixtures.mjs";
import {
  launcher,
  mailboxWithUnrelatedWorker,
  releaseRun,
  setupProcessMailbox,
  sha,
  spawnIdleNode,
} from "./ci-mailbox-process-test-fixtures.mjs";
import { checkMailboxWorkerLiveness } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-worker-process.mjs";
import { awaitWorkerState, waitForPidExit } from "./watch-ci-test-fixtures.mjs";

test("bounded timeout completion shuts down without claiming success", async (t) => {
  const fixture = await setupProcessMailbox(t);
  await register(fixture.env, fixture.mailbox);
  let time = 0;
  const result = await completeRevision(fixture.mailbox, sha, {
    deadlineMs: 20,
    now: () => time,
    sleep: async (duration) => {
      time += duration;
    },
    storage: fixture.env.DOUGH_CI_MAILBOX_ROOT,
  });
  assert.equal(result.unresolvedReason, "timeout");
  assert.equal(result.shutdown.status, "confirmed");
  assert.equal(result.shutdown.terminal.status, "stopped");
  assert.equal(existsSync(join(fixture.mailbox, "result.json")), true);
  assert.equal(await waitForPidExit(workerPid(fixture)), true);
});

test("invalid mailbox identity never authorizes completion shutdown", async () => {
  await assert.rejects(
    () => completeRevision("/tmp/not-a-ci-mailbox", sha),
    /CI mailbox is outside the observer directory/,
  );
});

test("a worker that exits while its command is read is dead, not unknown", async (t) => {
  const child = await spawnIdleNode(t);
  // This process cannot reap the child while the read runs synchronously, so
  // the killed child stays a zombie, as an exiting detached worker does.
  const exitsDuringRead = (pid) => {
    child.kill("SIGKILL");
    const state = () =>
      execFileSync("ps", ["-p", String(pid), "-o", "stat="], {
        encoding: "utf8",
      }).trim();
    while (!state().startsWith("Z"));
    // An exiting process can show neither its worker command nor `<defunct>`.
    return "[node]";
  };
  assert.equal(
    checkMailboxWorkerLiveness({ pid: child.pid }, "/tmp/watch-x", {
      readCommand: exitsDuringRead,
    }),
    "dead",
  );
});

// An exiting worker that is not yet a zombie can still show that it exited:
// Linux reports a multithreaded process whose main thread exited as `Sl`, with
// that thread's command shown as defunct; macOS shows it by its bare name in
// parentheses once its arguments are gone.
for (const [exiting, command] of [
  [
    "whose main thread exited while other threads unwind",
    "[MainThread] <defunct>",
  ],
  ["whose arguments are gone while it exits", "(node)"],
]) {
  test(`a worker ${exiting} is dead`, async (t) => {
    const child = await spawnIdleNode(t);
    assert.equal(
      checkMailboxWorkerLiveness({ pid: child.pid }, "/tmp/watch-x", {
        readCommand: () => command,
      }),
      "dead",
    );
  });
}

// Read in process over a mailbox with no worker: a stop without a terminal
// result ends at a shortened lifecycle deadline.
function unresolvedMailbox(t) {
  overrideTerminalResultDeadline(t)("50");
  const storage = mkdtempSync(join(tmpdir(), "ci-complete-unresolved-"));
  t.after(() => rmSync(storage, { recursive: true, force: true }));
  const directory = createMailbox(
    { mode: "execution", repo: "owner/repo", branch: "main" },
    { storage },
  );
  registerPushedRevision(directory, sha);
  return { directory, storage };
}

function assertUnresolvedShutDown(result, reason) {
  assert.equal(result.unresolvedReason, reason);
  assert.equal(result.verdict, undefined);
  assert.ok(
    result.shutdown.status === "confirmed" ||
      result.shutdown.status === "unconfirmed",
  );
}

test("unreadable evidence stays unresolved and still shuts down", async (t) => {
  const { directory, storage } = unresolvedMailbox(t);
  writeFileSync(join(directory, "coverage", `${sha}.json`), "not json");
  const result = await completeRevision(directory, sha, { storage });
  assertUnresolvedShutDown(result, "evidence_unreadable");
});

test("an ended observation stays unresolved and still shuts down", async (t) => {
  const { directory, storage } = unresolvedMailbox(t);
  publishJson(directory, "result.json", {
    status: "finished",
    coverage: { state: "ended", pendingCi: "unobserved" },
    evidence: { recordedThrough: 0, deliveredThrough: 0, unread: 0 },
  });
  const result = await completeRevision(directory, sha, {
    storage,
    workerLiveness: () => "alive",
  });
  assertUnresolvedShutDown(result, "observation_unavailable");
  assert.equal(result.detail, "observation_ended");
});

test("unconfirmed shutdown names the limitation and does not stop another worker", async (t) => {
  const { directory, storage, unrelated } = await mailboxWithUnrelatedWorker(t);
  // A live PID running another command is never a departure, so stop waits
  // out its lifecycle deadline; a short one still fires, without the 5 s wait.
  overrideTerminalResultDeadline(t)("300");
  registerPushedRevision(directory, sha);
  publishRevisionRecord(
    directory,
    makeMe.aRevisionCoverage
      .with({
        sha,
        state: "success",
        checkedBy: { runId: 1, attemptId: 1 },
      })
      .please(),
  );
  const result = await completeRevision(directory, sha, { storage });
  assert.equal(result.verdict, "success");
  assert.equal(result.shutdown.status, "unconfirmed");
  assert.match(
    String(result.shutdown.limitation),
    /does not match this mailbox|observer/,
  );
  assert.doesNotThrow(() => process.kill(unrelated.pid, 0));
  // Mailbox resources remain; no confirmed terminal cleanup ownership claimed.
  assert.equal(existsSync(directory), true);
});

test("a quiet gap without completion leaves the worker alive; explicit stop stays separate", async (t) => {
  const fixture = await setupProcessMailbox(t, {
    observeWorkerRechecks: true,
  });
  await register(fixture.env, fixture.mailbox);
  // The quiet gap is one full observation pass over the registered revision's
  // still-running CI, ending in the worker's pause before its next recheck.
  releaseRun(fixture.directory, { status: "in_progress", conclusion: null });
  await awaitWorkerState(
    fixture.mailbox,
    () => existsSync(join(fixture.directory, "worker-rechecking")),
    "worker recheck pause",
  );
  assert.equal(readRevisionCoverage(fixture.mailbox)[0]?.state, "pending");
  assertWorkerAlive(fixture);
  assert.equal(existsSync(join(fixture.mailbox, "result.json")), false);

  const stopped = parseReceipt(
    (
      await exec(process.execPath, [launcher, "stop", fixture.mailbox], {
        env: fixture.env,
      })
    ).stdout,
  );
  assert.equal(stopped.terminal.status, "stopped");
  assertWorkerDead(fixture);
  // Eight-hour observer budget is owned by watch-ci-execution-coverage.test.mjs
  // ("the declared execution budget expires once…", assert.equal(executionBudgetMs, 8 * 60 * 60 * 1000)).
});
