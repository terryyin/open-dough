// Managed resume preserves unread failures and truthful completion coverage.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { publishMailboxEvent } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import {
  completeRevision,
  readDeliveryProgress,
  readMailboxEvents,
  readRevisionCoverage,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import {
  createManagedFixture,
  git,
  waitForFailureEvent,
} from "./execution-increment-managed-delivery-test-fixtures.mjs";
import {
  cursorHookInput,
  invokeInstalledCursorHook,
} from "./execution-increment-managed-delivery-cli-test-fixtures.mjs";

const trunkTarget = "refs/heads/main";
const repo = "owner/project";

test("unread failures survive resume and a later failure is delivered", async (t) => {
  const fixture = await createManagedFixture();
  t.after(fixture.cleanup);

  const delivered = await fixture.deliverManagedExecutionIncrement({
    ...fixture.requestBase,
    workspace: fixture.execution,
    branch: "exec/story",
    previouslyPublishedBase: fixture.trunkSha,
    targetRef: trunkTarget,
    repo,
  });
  const accepted = delivered.receipt.sha;

  publishMailboxEvent(delivered.observation.directory, {
    type: "CI_FAILURE",
    runId: "run:unread",
    attempt: 1,
    sha: accepted,
  });
  assert.equal(
    readDeliveryProgress(delivered.observation.directory).deliveredThrough,
    0,
  );
  assert.equal(readMailboxEvents(delivered.observation.directory).length, 1);

  const resumed = await fixture.resumeManagedExecutionIncrement({
    ...fixture.requestBase,
    workspace: fixture.execution,
    candidateSha: accepted,
    suffixBase: delivered.suffixBase,
    targetRef: trunkTarget,
    repo,
    defaultCheckout: fixture.integration,
  });
  assert.equal(resumed.observation.state, "recovered");
  assert.equal(readMailboxEvents(resumed.observation.directory).length, 1);
  assert.equal(
    readDeliveryProgress(resumed.observation.directory).deliveredThrough,
    0,
  );

  writeFileSync(join(fixture.execution, "later.txt"), "later increment\n");
  await git(fixture.execution, "add", "later.txt");
  await git(fixture.execution, "commit", "-m", "later verified increment");
  const later = await fixture.deliverManagedExecutionIncrement({
    ...fixture.requestBase,
    workspace: fixture.execution,
    branch: "exec/story",
    previouslyPublishedBase: accepted,
    targetRef: trunkTarget,
    repo,
  });
  assert.equal(later.observation.state, "reused");
  fixture.releaseFailure(later.receipt.sha, "main");
  await waitForFailureEvent(later.observation.directory);

  const boundary = await invokeInstalledCursorHook(
    fixture,
    cursorHookInput(
      fixture.session.conversation_id,
      fixture.session.generation_id,
    ),
    fixture.env,
  );
  const context =
    boundary.additional_context ??
    boundary.hookSpecificOutput?.additionalContext ??
    "";
  assert.match(context, /CI_FAILURE/);
  assert.match(context, /run:unread|run:opaque\/managed/);
});

test("undiscovered revision through completion reports truthful unproved coverage", async (t) => {
  const fixture = await createManagedFixture();
  t.after(fixture.cleanup);

  const delivered = await fixture.deliverManagedExecutionIncrement({
    ...fixture.requestBase,
    workspace: fixture.execution,
    branch: "exec/story",
    previouslyPublishedBase: fixture.trunkSha,
    targetRef: trunkTarget,
    repo,
  });
  const accepted = delivered.receipt.sha;
  assert.equal(
    readRevisionCoverage(delivered.observation.directory)[0].state,
    "undiscovered",
  );

  const resumed = await fixture.resumeManagedExecutionIncrement({
    ...fixture.requestBase,
    workspace: fixture.execution,
    candidateSha: accepted,
    suffixBase: delivered.suffixBase,
    targetRef: trunkTarget,
    repo,
    defaultCheckout: fixture.integration,
  });
  assert.equal(resumed.observation.state, "recovered");

  let time = 0;
  const completion = await completeRevision(
    resumed.observation.directory,
    accepted,
    {
      deadlineMs: 50,
      now: () => time,
      sleep: async (duration) => {
        time += duration;
      },
      storage: fixture.storage,
      root: fixture.execution,
    },
  );
  assert.equal(completion.unresolvedReason, "timeout");
  assert.equal(completion.shutdown.status, "confirmed");
  assert.equal(completion.shutdown.terminal.coverage.pendingCi, "unobserved");
  assert.equal(
    completion.shutdown.terminal.coverage.unproved?.some(
      (entry) =>
        entry.sha === accepted.toLowerCase() && entry.state === "undiscovered",
    ),
    true,
  );
});
