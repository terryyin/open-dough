import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  commandAttempt as attempt,
  createRevisionCoverageFixture,
  git,
  queueEntry,
  queuePolicy,
} from "./ci-revision-coverage-test-fixtures.mjs";
import {
  completionBudgetMs,
  completionState,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-completion-state.mjs";
import {
  createPolledHistory,
  currentFacts,
} from "./ci-excluded-revision-polled-history-fixtures.mjs";
import { createMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs";

test("renewed accepted queue progress preserves known integrated success, but a different late successful attempt cannot reopen its cap", async (t) => {
  let clock = 1000;
  const h = await createRevisionCoverageFixture(t, {
    now: () => clock,
    maxDurationMs: 1e9,
    integratedPolicy: queuePolicy,
  });
  h.setSnapshot({ attempts: [] });
  await git(h.project, "commit", "--allow-empty", "-m", "source ancestor");
  const ancestor = (await git(h.project, "rev-parse", "HEAD")).stdout.trim();
  mkdirSync(join(h.project, "docs"));
  writeFileSync(
    join(h.project, "docs/accepted.md"),
    "ignored-only accepted revision\n",
  );
  await git(h.project, "add", "docs/accepted.md");
  await git(h.project, "commit", "-m", "ignored-only accepted revision");
  const a = await h.deliver();
  writeFileSync(join(h.project, "application.txt"), "B\n");
  await git(h.project, "commit", "-am", "descendant B");
  const b = (await git(h.project, "rev-parse", "HEAD")).stdout.trim();
  const pending = attempt(ancestor, "pending", queuePolicy);
  const success = attempt(b, "success", queuePolicy);
  h.setSnapshot({
    attempts: [pending, success],
    queue: [queueEntry(a, "queued", queuePolicy)],
  });
  await h.advancePoll();
  // Unread failure is this test's starting retention precondition, allowing
  // the real observer to poll after completion has saved applicable success.
  h.mailbox.publishMailboxEvent(h.directory, {
    type: "CI_FAILURE",
    sha: "f".repeat(40),
  });
  assert.equal(
    h.mailbox.readRevisionCoverage(h.directory)[0].integrated.state,
    "success",
  );
  const options = {
    root: h.project,
    storage: h.storage,
    now: () => clock,
    workerLiveness: () => "alive",
    sleep: async () =>
      assert.fail("applicable success must already be observable"),
  };
  const first = await h.mailbox.completeRevision(h.directory, a, options);
  assert.equal(first.verdict, "success");
  assert.equal(first.effectiveEvidence.source, "integrated_state");
  assert.equal(first.effectiveEvidence.accepted.state, "undiscovered");
  assert.equal(first.effectiveEvidence.accepted.basis, undefined);
  assert.equal(first.shutdown.reason, "unread_actionable_failure");
  clock += 100;
  h.setSnapshot({
    attempts: [pending, success],
    queue: [queueEntry(a, "running", queuePolicy)],
  });
  await h.advancePoll();
  clock = 1000 + completionBudgetMs;
  const same = await h.mailbox.completeRevision(h.directory, a, options);
  assert.notDeepEqual(
    same.effectiveEvidence.accepted.queue,
    first.effectiveEvidence.accepted.queue,
  );
  assert.equal(
    same.verdict,
    "success",
    "progress changes cannot revoke the same proved result",
  );
  h.setSnapshot({
    attempts: [
      pending,
      attempt(b, "success", {
        ...queuePolicy,
        attemptId: "late",
        time: "2026-10-25T02:00:00Z",
      }),
    ],
    queue: [],
  });
  await h.advancePoll();
  const late = await h.mailbox.completeRevision(h.directory, a, options);
  assert.equal(late.effectiveEvidence.validated.attempt, "late");
  assert.equal(late.unresolvedReason, "completion_expired");
  assert.equal(late.verdict, undefined);
  assert.equal(late.shutdown.reason, "unread_actionable_failure");
});

// D's success inherited from A's green run, saved as D's completion result
// with A reported as registered by this execution or, by default, not.
async function savedInheritedSuccess(t, registered = false) {
  const history = await createPolledHistory(t);
  const tip = await history.registeredPlanning("note");
  const storage = join(history.repoDir, "..", "completion-storage");
  const options = { root: history.repoDir, storage };
  const state = completionState(
    createMailbox(
      { mode: "execution", repo: "owner/repo", branch: "main" },
      options,
    ),
    tip,
    options,
  );
  await history.poll({ listed: [history.pushedRun] });
  const { evidence: read, outcome } = history.effective(tip);
  const evidence = { ...read, inherited: { ...read.inherited, registered } };
  state.succeed({ ...outcome, effectiveEvidence: evidence });
  return { history, tip, state, evidence };
}

test("a saved inherited success is the same result under a changed integrated judgement, and a rerun of its source is a different one", async (t) => {
  const { history, tip, state, evidence } = await savedInheritedSuccess(t);

  const rejudged = {
    ...evidence,
    integrated: { state: "unresolved", reason: "not_current_success" },
  };
  assert.equal(state.success(rejudged)?.verdict, "success");

  await history.poll({
    listed: [history.pushedRun],
    current: async (listed) => ({ ...listed, ...currentFacts, attempt: 2 }),
  });
  const rerun = history.effective(tip);
  assert.equal(rerun.outcome.verdict, "success");
  assert.equal(state.success(rerun.evidence), undefined);
});

test("a saved inherited success is the same result once its source is reported as registered by this execution, and its receipt keeps who registered it", async (t) => {
  const { state, evidence } = await savedInheritedSuccess(t, false);

  const same = state.success({
    ...evidence,
    inherited: { ...evidence.inherited, registered: true },
  });

  assert.equal(same?.verdict, "success");
  assert.equal(same.effectiveEvidence.inherited.registered, false);
});
