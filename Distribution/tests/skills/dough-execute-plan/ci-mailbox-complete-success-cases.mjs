import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { readDeliveryProgress } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import {
  launchComplete,
  parseReceipt,
  register,
} from "./ci-mailbox-await-test-fixtures.mjs";
import { assertWorkerDead } from "./ci-mailbox-complete-test-fixtures.mjs";
import {
  releaseRun,
  setupProcessMailbox,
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
  assert.equal(result.effectiveEvidence.source, "exact");
  assert.equal(result.effectiveEvidence.revision.state, "success");
  assert.equal(result.shutdown.status, "confirmed");
  assert.equal(result.shutdown.terminal.status, "stopped");
  assert.equal(existsSync(join(fixture.mailbox, "result.json")), true);
  assert.deepEqual(readDeliveryProgress(fixture.mailbox), deliveryBefore);
  assertWorkerDead(fixture);
});
