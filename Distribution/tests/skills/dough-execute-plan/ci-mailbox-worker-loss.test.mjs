import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  publishMailboxEvent,
  workerLossReason,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import {
  mailboxWorkerLoss,
  readMailboxEvents,
  readRevisionCoverage,
  readWorkerIdentity,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import {
  exec,
  launcher,
  mailboxWithUnrelatedWorker,
  sha,
  setupProcessMailbox,
  spawnIdleNode,
} from "./ci-mailbox-process-test-fixtures.mjs";
import {
  awaitWorkerSignal,
  waitForFile,
  waitForPidExit,
} from "./watch-ci-test-fixtures.mjs";
import { awaitProcessExit } from "./process-lifetime-test-fixtures.mjs";
import {
  mailboxWorkerPath,
  terminateMailboxWorker,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-worker-process.mjs";

test("a reused worker pid is not signaled when it does not belong to the mailbox", async (t) => {
  const { directory, storage, unrelated } = await mailboxWithUnrelatedWorker(t);
  const retained = { type: "CI_FAILURE", runId: 41, attempt: 1 };
  publishMailboxEvent(directory, retained);

  await assert.rejects(
    exec(process.execPath, [launcher, "stop", directory], {
      env: {
        ...process.env,
        DOUGH_CI_MAILBOX_ROOT: storage,
        // The unrelated process never publishes a terminal result.
        DOUGH_CI_TERMINAL_RESULT_DEADLINE_MS: "300",
      },
    }),
    /does not match this mailbox/,
  );

  assert.doesNotThrow(() => process.kill(unrelated.pid, 0));
  assert.equal(existsSync(join(directory, "result.json")), false);
  assert.deepEqual(readMailboxEvents(directory), [
    { sequence: 1, event: retained },
  ]);
});

// A worker can exit between its verification and its signal, as one ending
// just after its terminal result does: it is gone, not left unterminated.
test("terminating a worker that exits right after its verification succeeds", async (t) => {
  const directory = "/tmp/watch-exiting";
  // An orphan, so its exit is reaped at once instead of left a zombie.
  const { stdout } = await exec("/bin/sh", [
    "-c",
    '"$0" -e "setInterval(() => {}, 1000)" >/dev/null 2>&1 </dev/null & echo $!',
    process.execPath,
  ]);
  const pid = Number(stdout.trim());
  const running = () => {
    try {
      process.kill(pid, 0);
      return true;
    } catch (error) {
      if (error.code === "ESRCH") return false;
      throw error;
    }
  };
  t.after(() => running() && process.kill(pid, "SIGKILL"));
  const exitingAfterRead = () => {
    process.kill(pid, "SIGKILL");
    while (running());
    return `${process.execPath} ${mailboxWorkerPath} worker ${directory}`;
  };

  await terminateMailboxWorker({ pid }, directory, {
    readCommand: exitingAfterRead,
  });
  assert.equal(running(), false);
});

test("a mismatched worker identity yields uncertainty instead of reassurance or termination", async (t) => {
  const { directory, unrelated } = await mailboxWithUnrelatedWorker(t);

  assert.equal(mailboxWorkerLoss(directory), undefined);
  assert.equal(existsSync(join(directory, "result.json")), false);
  assert.doesNotThrow(() => process.kill(unrelated.pid, 0));
});

test("a detached worker that dies is reported lost once at the next ordinary interaction, and a repeated receipt does not restore attachment", async (t) => {
  const { directory, mailbox, stdout, deliver, env } =
    await setupProcessMailbox(t);
  await awaitWorkerSignal(mailbox, join(directory, "started"));

  const attached = await deliver("claude", stdout);
  assert.match(
    JSON.stringify(attached),
    /CI observer attached to this coordinator/,
  );

  await exec(process.execPath, [launcher, "register-push", mailbox, sha], {
    env,
  });
  const retained = { type: "CI_FAILURE", runId: 41, attempt: 1 };
  publishMailboxEvent(mailbox, retained);

  const { pid } = readWorkerIdentity(mailbox);
  const githubPid = Number(readFileSync(join(directory, "github-pid"), "utf8"));
  process.kill(pid, "SIGKILL");
  await awaitProcessExit(pid);
  assert.equal(
    await waitForPidExit(githubPid),
    true,
    "the blocked GitHub fixture exits with its killed worker",
  );

  // Plain filesystem writes to the mailbox still work once the worker is gone.
  const otherSha = "b".repeat(40);
  const { stdout: pushReceipt } = await exec(
    process.execPath,
    [launcher, "register-push", mailbox, otherSha],
    { env },
  );
  assert.match(pushReceipt, /^CI_OBSERVER /);
  assert.deepEqual(
    readRevisionCoverage(mailbox)
      .map(({ sha: revisionSha }) => revisionSha)
      .sort(),
    [sha, otherSha].sort(),
  );

  const lostOrdinary = await deliver("claude");
  assert.match(JSON.stringify(lostOrdinary), /CI observer lost its worker/);
  assert.doesNotMatch(JSON.stringify(lostOrdinary), /attached to this/);
  assert.match(
    lostOrdinary.hookSpecificOutput.additionalContext,
    /"type":"CI_FAILURE"/,
  );

  assert.deepEqual(await deliver("claude", stdout), {});

  const unrelated = await spawnIdleNode(t);

  const { stdout: stopReceipt } = await exec(
    process.execPath,
    [launcher, "stop", mailbox],
    { env },
  );
  const terminal = JSON.parse(
    stopReceipt.slice("CI_OBSERVER ".length),
  ).terminal;
  assert.equal(terminal.status, "stopped");
  assert.equal(terminal.coverage.state, "lost");
  assert.equal(terminal.coverage.reason, workerLossReason);
  assert.deepEqual(
    [...terminal.coverage.unproved].sort((a, b) => a.sha.localeCompare(b.sha)),
    [
      { sha, state: "undiscovered" },
      { sha: otherSha, state: "undiscovered" },
    ].sort((a, b) => a.sha.localeCompare(b.sha)),
  );
  assert.deepEqual(readMailboxEvents(mailbox), [
    { sequence: 1, event: retained },
  ]);

  assert.doesNotThrow(() => process.kill(unrelated.pid, 0));
});

test("a normally stopped detached observer keeps ended coverage, not lost, at the next ordinary interaction", async (t) => {
  const { directory, mailbox, stdout, deliver, env } =
    await setupProcessMailbox(t);
  await awaitWorkerSignal(mailbox, join(directory, "started"));
  await deliver("claude", stdout);

  await exec(process.execPath, [launcher, "stop", mailbox], { env });
  await waitForFile(join(directory, "request-stopped"));

  const after = await deliver("claude");
  assert.deepEqual(after, {});
  const terminal = JSON.parse(readFileSync(join(mailbox, "result.json")));
  assert.equal(terminal.coverage.state, "ended");
});
