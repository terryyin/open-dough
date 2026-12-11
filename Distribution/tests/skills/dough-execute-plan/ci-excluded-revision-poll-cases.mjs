// How an excluded revision's verdict changes between polls as its source's
// current attempt, its own exact run or a validated descendant appear, polled
// directly over real local Git with provider facts only.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  publishMailboxEvent,
  readDeliveryProgress,
  readMailboxEvents,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import { overrideTerminalResultDeadline } from "./ci-mailbox-complete-test-fixtures.mjs";
import {
  createPolledHistory,
  currentFacts,
} from "./ci-excluded-revision-polled-history-fixtures.mjs";
import { pushPolicy } from "./ci-excluded-revision-test-fixtures.mjs";
import { run } from "./watch-ci-test-fixtures.mjs";

const inProgress = { status: "in_progress", conclusion: null };
const failed = { conclusion: "failure" };

test("a running source is followed to its failure", async (t) => {
  const history = await createPolledHistory(t);
  const tip = await history.registeredPlanning("note");
  await history.poll({ listed: [{ ...history.pushedRun, ...inProgress }] });
  const running = history.effective(tip);
  assert.equal(running.outcome, undefined);
  assert.equal(running.evidence.inherited.outcome, "pending");

  await history.poll({ listed: [{ ...history.pushedRun, ...failed }] });
  const ended = history.effective(tip);
  assert.equal(ended.outcome.verdict, "failure");
  assert.equal(ended.evidence.inherited.sha, history.pushed);
  assert.equal(ended.evidence.inherited.runId, history.pushedRun.databaseId);
});

test("a rerun of the green source replaces the inherited result with the current attempt", async (t) => {
  const history = await createPolledHistory(t);
  const tip = await history.registeredPlanning("note");
  const listed = [history.pushedRun];
  await history.poll({ listed });
  assert.equal(history.effective(tip).outcome.verdict, "success");

  const rerun = (facts) => async (listedRun) => ({
    ...listedRun,
    ...currentFacts,
    attempt: 2,
    ...facts,
  });
  await history.poll({ listed, current: rerun(inProgress) });
  const pending = history.effective(tip);
  assert.equal(pending.outcome, undefined);
  assert.equal(pending.evidence.inherited.attempt, 2);

  await history.poll({ listed, current: rerun(failed) });
  const ended = history.effective(tip);
  assert.equal(ended.outcome.verdict, "failure");
  assert.equal(ended.evidence.inherited.attempt, 2);
});

test("a late exact failure at the requested revision wins over the inherited green", async (t) => {
  const history = await createPolledHistory(t);
  const tip = await history.registeredPlanning("note");
  const listed = [history.pushedRun];
  await history.poll({ listed });
  assert.equal(history.effective(tip).outcome.verdict, "success");

  const exact = run({ databaseId: 72, headSha: tip, ...failed });
  await history.poll({ listed, runs: [exact] });
  const { evidence, outcome } = history.effective(tip);
  assert.equal(outcome.verdict, "failure");
  assert.equal(evidence.source, "exact");
  assert.equal(evidence.revision.checkedBy.runId, exact.databaseId);
});

test("a later validated descendant still completes a revision behind a failed source", async (t) => {
  const history = await createPolledHistory(t);
  const tip = await history.registeredPlanning("note");
  const source = { ...history.pushedRun, ...failed };
  const judged = { integratedPolicy: pushPolicy };
  await history.poll({ listed: [source], ...judged });
  assert.equal(history.effective(tip).outcome.verdict, "failure");

  const e = await history.commit({ "src.txt": "2" });
  const validating = run({ databaseId: 73, headSha: e });
  await history.poll({ listed: [source, validating], ...judged });
  const { evidence, outcome } = history.effective(tip);
  assert.equal(outcome.verdict, "success");
  assert.equal(evidence.source, "integrated_state");
  assert.equal(evidence.validated.sha, e);
  assert.equal(evidence.validated.runId, validating.databaseId);
});

// Completion receipts read in process over the polled history; the worker's
// stop and notifications are proven by ci-excluded-revision-completion-cases.mjs.
function assertInheritedFromSource(receipt, history, tip) {
  const evidence = receipt.effectiveEvidence;
  assert.equal(receipt.requestedSha, tip);
  assert.equal(evidence.source, "inherited");
  assert.deepEqual(
    [evidence.inherited.sha, evidence.inherited.runId],
    [history.pushed, history.pushedRun.databaseId],
  );
  assert.equal(evidence.requested.state, "undiscovered");
}

test("one failed read of the source's run delays completion to the next clean poll, which completes on its success", async (t) => {
  overrideTerminalResultDeadline(t)("50");
  const history = await createPolledHistory(t);
  const tip = await history.registeredPlanning("note");
  const listed = [history.pushedRun];
  await assert.rejects(
    history.poll({
      listed,
      current: async () => {
        throw new Error("gh: Service Unavailable (HTTP 503)");
      },
    }),
    /Inherited CI source read failed/,
  );
  const delayed = await history.complete(tip);
  assert.equal(delayed.verdict, undefined);
  assert.deepEqual(delayed.shutdown, { status: "retained" });

  await history.poll({ listed });
  const receipt = await history.complete(tip);
  assert.equal(receipt.verdict, "success");
  assertInheritedFromSource(receipt, history, tip);
  assert.notEqual(receipt.shutdown.status, "retained");
  assert.deepEqual(readMailboxEvents(history.directory), []);
});

for (const [owner, registered] of [
  ["this execution registered", true],
  ["another writer owns", false],
])
  test(`a failed source ${owner} completes the revision as that source's failure and keeps the observer`, async (t) => {
    const history = await createPolledHistory(t);
    if (registered) history.register(history.pushed);
    const tip = await history.registeredPlanning("note");
    await history.poll({ listed: [{ ...history.pushedRun, ...failed }] });

    const receipt = await history.complete(tip);

    assert.equal(receipt.verdict, "failure");
    assertInheritedFromSource(receipt, history, tip);
    assert.equal(receipt.effectiveEvidence.inherited.outcome, "failure");
    assert.equal(receipt.effectiveEvidence.inherited.registered, registered);
    assert.deepEqual(receipt.shutdown, { status: "retained" });
    assert.equal(receipt.unreadActionableFailures, undefined);
  });

test("completing an excluded revision leaves its registered inherited failure unread", async (t) => {
  const history = await createPolledHistory(t);
  history.register(history.pushed);
  const tip = await history.registeredPlanning("note");
  await history.poll({ listed: [{ ...history.pushedRun, ...failed }] });
  const failure = {
    type: "CI_FAILURE",
    sha: history.pushed,
    runId: history.pushedRun.databaseId,
    attempt: history.pushedRun.attempt,
  };
  const sequence = publishMailboxEvent(history.directory, failure);
  const before = readDeliveryProgress(history.directory);
  assert.ok(sequence > before.deliveredThrough);

  const receipt = await history.complete(tip);

  assert.equal(receipt.verdict, "failure");
  assertInheritedFromSource(receipt, history, tip);
  assert.equal(receipt.effectiveEvidence.inherited.registered, true);
  assert.deepEqual(receipt.shutdown, { status: "retained" });
  const after = readDeliveryProgress(history.directory);
  assert.deepEqual(after, before);
  assert.ok(
    readMailboxEvents(history.directory, after.deliveredThrough).some(
      (record) =>
        record.sequence === sequence &&
        record.event.type === failure.type &&
        record.event.sha === failure.sha &&
        record.event.runId === failure.runId &&
        record.event.attempt === failure.attempt,
    ),
  );
});
