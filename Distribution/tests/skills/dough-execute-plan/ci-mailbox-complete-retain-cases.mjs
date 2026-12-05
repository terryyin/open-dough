import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { createMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs";
import { publishRevisionRecord } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import { publishMailboxEvent } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import {
  completeRevision,
  readDeliveryProgress,
  readMailboxEvents,
  readRevisionCoverage,
  recordDeliveryProgress,
  registerPushedRevision,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import {
  exec,
  launchComplete,
  parseReceipt,
  register,
} from "./ci-mailbox-await-test-fixtures.mjs";
import {
  assertWorkerAlive,
  assertWorkerDead,
} from "./ci-mailbox-complete-test-fixtures.mjs";
import { awaitWorkerState } from "./watch-ci-test-fixtures.mjs";
import {
  launcher,
  releaseRun,
  setupProcessMailbox,
  sha,
} from "./ci-mailbox-process-test-fixtures.mjs";

// The worker records failure coverage before it publishes the failure event.
async function waitForRecordedFailure(mailbox) {
  await awaitWorkerState(
    mailbox,
    () => readRevisionCoverage(mailbox)[0]?.state === "failure",
    "failure coverage",
  );
  await awaitWorkerState(
    mailbox,
    () => readMailboxEvents(mailbox).length > 0,
    "failure event",
  );
}

test("complete-revision retains the observer on failure without acknowledging events", async (t) => {
  const fixture = await setupProcessMailbox(t);
  await register(fixture.env, fixture.mailbox);
  releaseRun(fixture.directory, { conclusion: "failure" });
  await waitForRecordedFailure(fixture.mailbox);
  const deliveryBefore = readDeliveryProgress(fixture.mailbox);
  const eventsBefore = readMailboxEvents(fixture.mailbox);
  const { stdout } = await exec(
    process.execPath,
    [launcher, "complete-revision", fixture.mailbox, sha],
    { env: fixture.env },
  );
  const result = parseReceipt(stdout);
  assert.equal(result.verdict, "failure");
  assert.deepEqual(result.shutdown, { status: "retained" });
  assert.equal(existsSync(join(fixture.mailbox, "result.json")), false);
  assert.deepEqual(readDeliveryProgress(fixture.mailbox), deliveryBefore);
  assert.deepEqual(readMailboxEvents(fixture.mailbox), eventsBefore);
  assertWorkerAlive(fixture);
});

test("an unread earlier failure blocks shutdown of a later green revision", async (t) => {
  const fixture = await setupProcessMailbox(t);
  const earlier = "b".repeat(40);
  await register(fixture.env, fixture.mailbox, earlier);
  publishMailboxEvent(fixture.mailbox, {
    type: "CI_FAILURE",
    runId: 7,
    attempt: 1,
    sha: earlier,
  });
  await register(fixture.env, fixture.mailbox);
  releaseRun(fixture.directory, { conclusion: "success" });
  await awaitWorkerState(
    fixture.mailbox,
    () =>
      readRevisionCoverage(fixture.mailbox).some(
        (revision) => revision.sha === sha && revision.state === "success",
      ),
    "later success coverage",
  );
  const { stdout } = await exec(
    process.execPath,
    [launcher, "complete-revision", fixture.mailbox, sha],
    { env: fixture.env },
  );
  const result = parseReceipt(stdout);
  assert.equal(result.verdict, "success");
  assert.deepEqual(result.shutdown, {
    status: "retained",
    reason: "unread_actionable_failure",
  });
  assert.equal(result.unreadActionableFailures[0].type, "CI_FAILURE");
  assert.equal(existsSync(join(fixture.mailbox, "result.json")), false);
  assertWorkerAlive(fixture);
});

test("authorized repair registration reuses the live observer for a later completion", async (t) => {
  const fixture = await setupProcessMailbox(t);
  await register(fixture.env, fixture.mailbox);
  releaseRun(fixture.directory, { conclusion: "failure" });
  await waitForRecordedFailure(fixture.mailbox);
  const failed = parseReceipt(
    (
      await exec(
        process.execPath,
        [launcher, "complete-revision", fixture.mailbox, sha],
        { env: fixture.env },
      )
    ).stdout,
  );
  assert.equal(failed.shutdown.status, "retained");
  assertWorkerAlive(fixture);

  // Simulate host delivery of the actionable failure into diagnosis/repair.
  const deliveredThrough =
    readMailboxEvents(fixture.mailbox).at(-1)?.sequence ?? 0;
  recordDeliveryProgress(fixture.mailbox, { deliveredThrough });

  // The same live worker observes the repair's green run: registering the
  // repair wakes it for an immediate check instead of the 30 s cadence.
  const repair = "c".repeat(40);
  releaseRun(
    fixture.directory,
    { conclusion: "failure" },
    { databaseId: 99, headSha: repair, conclusion: "success" },
  );
  await register(fixture.env, fixture.mailbox, repair);
  assertWorkerAlive(fixture);
  const completed = parseReceipt(
    (
      await exec(
        process.execPath,
        [launcher, "complete-revision", fixture.mailbox, repair],
        { env: fixture.env },
      )
    ).stdout,
  );
  assert.equal(completed.verdict, "success");
  assert.equal(completed.requestedSha, repair);
  assert.equal(completed.shutdown.status, "confirmed");
  assertWorkerDead(fixture);
});

test("wait_cancelled retains the observer without confirmed shutdown", async (t) => {
  const fixture = await setupProcessMailbox(t);
  await register(fixture.env, fixture.mailbox);
  publishMailboxEvent(fixture.mailbox, {
    type: "CI_DISCOVERY_DELAYED",
    repo: "owner/repo",
    branch: "main",
    revisions: [sha],
  });
  const deliveryBefore = readDeliveryProgress(fixture.mailbox);
  const eventsBefore = readMailboxEvents(fixture.mailbox);
  const waiting = launchComplete(
    fixture.teardown,
    fixture.env,
    fixture.mailbox,
  );
  await waiting.waitForCancellationReady();
  assert.equal(waiting.output(), "");
  waiting.child.kill("SIGTERM");
  const completed = await waiting.completed;
  assert.equal(completed.code, 0, completed.stderr);
  const result = parseReceipt(completed.stdout);
  assert.equal(result.unresolvedReason, "wait_cancelled");
  assert.deepEqual(result.shutdown, { status: "retained" });
  assert.equal(existsSync(join(fixture.mailbox, "result.json")), false);
  assert.deepEqual(readDeliveryProgress(fixture.mailbox), deliveryBefore);
  assert.deepEqual(readMailboxEvents(fixture.mailbox), eventsBefore);
  assertWorkerAlive(fixture);
});

// Caller-qualified evidence completes only a revision whose exact coverage
// holds no attempt or verdict; the wait here reads the mailbox once.
for (const state of ["failure", "pending"])
  test(`exact ${state} coverage wins over caller-qualified evidence`, async (t) => {
    const storage = mkdtempSync(join(tmpdir(), "ci-complete-excluded-"));
    t.after(() => rmSync(storage, { recursive: true, force: true }));
    const directory = createMailbox(
      {
        mode: "execution",
        repo: "owner/repo",
        branch: "main",
        maxDurationMs: 60_000,
      },
      { storage },
    );
    registerPushedRevision(directory, sha);
    publishRevisionRecord(
      directory,
      makeMe.aRevisionCoverage
        .with({ sha, state, checkedBy: { runId: 1, attemptId: 1 } })
        .please(),
    );
    const result = await completeRevision(directory, sha, {
      storage,
      workerLiveness: () => "alive",
      cancellation: AbortSignal.abort(),
      excluded: {
        source: "excluded_closure_parent",
        accepted: { sha, branch: "main" },
      },
    });
    assert.equal(result.effectiveEvidence.source, "exact");
    assert.equal(result.effectiveEvidence.revision.state, state);
    assert.deepEqual(result.shutdown, { status: "retained" });
  });
