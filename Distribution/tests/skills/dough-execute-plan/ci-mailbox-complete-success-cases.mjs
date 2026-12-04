import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  readDeliveryProgress,
  readRevisionCoverage,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import {
  exec,
  launchComplete,
  parseReceipt,
  register,
} from "./ci-mailbox-await-test-fixtures.mjs";
import { assertWorkerDead } from "./ci-mailbox-complete-test-fixtures.mjs";
import { awaitWorkerState } from "./watch-ci-test-fixtures.mjs";
import {
  launcher,
  releaseRun,
  setupProcessMailbox,
  sha,
} from "./ci-mailbox-process-test-fixtures.mjs";

test("complete-revision awaits pending success, returns one receipt with confirmed shutdown, and exits the worker", async (t) => {
  const fixture = await setupProcessMailbox(t);
  await register(fixture.env, fixture.mailbox);
  const deliveryBefore = readDeliveryProgress(fixture.mailbox);
  const waiting = launchComplete(
    fixture.teardown,
    fixture.env,
    fixture.mailbox,
  );
  // The first recheck follows a complete read that found the coverage pending.
  await waiting.waitForRechecks(1);
  assert.equal(waiting.output(), "");

  releaseRun(fixture.directory, { conclusion: "success" });
  const completed = await waiting.completed;
  assert.equal(completed.code, 0, completed.stderr);
  const result = parseReceipt(completed.stdout);
  assert.equal(result.verdict, "success");
  assert.equal(result.shutdown.status, "confirmed");
  assert.equal(result.shutdown.terminal.status, "stopped");
  assert.equal(existsSync(join(fixture.mailbox, "result.json")), true);
  assert.deepEqual(readDeliveryProgress(fixture.mailbox), deliveryBefore);
  assertWorkerDead(fixture);
});

test("complete-revision handles already-terminal success without a separate stop", async (t) => {
  const fixture = await setupProcessMailbox(t);
  await register(fixture.env, fixture.mailbox);
  releaseRun(fixture.directory, { conclusion: "success" });
  await awaitWorkerState(
    fixture.mailbox,
    () => readRevisionCoverage(fixture.mailbox)[0]?.state === "success",
    "success coverage",
  );
  const { stdout } = await exec(
    process.execPath,
    [launcher, "complete-revision", fixture.mailbox, sha],
    { env: fixture.env },
  );
  const result = parseReceipt(stdout);
  assert.equal(result.verdict, "success");
  assert.equal(result.shutdown.status, "confirmed");
  assertWorkerDead(fixture);
});

test("complete-revision preserves exact evidence without changing verdicts", async (t) => {
  await t.test("exact success evidence", async (t) => {
    const fixture = await setupProcessMailbox(t);
    await register(fixture.env, fixture.mailbox);
    releaseRun(fixture.directory, { conclusion: "success" });
    await awaitWorkerState(
      fixture.mailbox,
      () => readRevisionCoverage(fixture.mailbox)[0]?.state === "success",
      "exact success",
    );
    const result = parseReceipt(
      (
        await exec(
          process.execPath,
          [launcher, "complete-revision", fixture.mailbox, sha],
          { env: fixture.env },
        )
      ).stdout,
    );
    assert.equal(result.verdict, "success");
    assert.equal(result.effectiveEvidence.source, "exact");
    assert.equal(result.effectiveEvidence.revision.state, "success");
    assert.equal(result.shutdown.status, "confirmed");
    assertWorkerDead(fixture);
  });
});
