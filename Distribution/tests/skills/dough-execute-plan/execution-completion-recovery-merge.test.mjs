import assert from "node:assert/strict";
import { test } from "node:test";
import { completionBudgetMs } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-completion-state.mjs";
import { createMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs";
import { registerPushedRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import { completeRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-complete.mjs";
import { claimMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-observer-owner.mjs";
import { publishJson } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-json-file.mjs";
import { mergeRecoveryFixture } from "./execution-completion-recovery-merge-test-fixtures.mjs";
import { repo } from "./execution-completion-recovery-test-fixtures.mjs";

// A bounded recovery on a virtual clock: the merge landing L has no run of its
// own, so neither parent's attempt may supply its verdict.
async function recoverWithoutOwnRun(h) {
  let clock = 0;
  const recovered = await h.recoverMerge({
    now: () => clock,
    sleep: async (ms) => {
      clock += ms;
    },
    deadlineMs: 80,
  });
  assert.equal(recovered.ok, true, recovered.observation?.reason);
  assert.equal(recovered.receipt.verdict, undefined);
  assert.ok(recovered.receipt.unresolvedReason);
  // The receipt names L's own absent run, not either parent's attempt.
  const { source, revision } = recovered.receipt.effectiveEvidence;
  assert.deepEqual(
    { source, sha: revision.sha, state: revision.state },
    { source: "exact", sha: h.shaL.toLowerCase(), state: "undiscovered" },
  );
  assert.equal(revision.checkedBy, undefined);
  assert.ok(
    recovered.receipt.shutdown.status === "retained" ||
      recovered.receipt.shutdown.terminal?.coverage?.unproved?.some(
        (entry) =>
          entry.sha === h.shaL.toLowerCase() && entry.state === "undiscovered",
      ),
    "resources stay retained or unproved undiscovered is named",
  );
  return recovered;
}

test("command-adapter recovery of an ignored-only merge landing", async (t) => {
  for (const outcome of ["success", "failure"])
    await t.test(`a ${outcome} of parent B supplies no verdict`, async () => {
      const h = await mergeRecoveryFixture(t);
      h.releaseParentAttempts(outcome);
      await recoverWithoutOwnRun(h);
    });

  await t.test(
    "pending parent B keeps the first completion start deadline",
    async () => {
      const h = await mergeRecoveryFixture(t);
      const ended = createMailbox(
        {
          mode: "execution",
          repo,
          branch: "main",
          maxDurationMs: 5_000,
        },
        { root: h.root, storage: h.storage },
      );
      assert.ok(claimMailbox(ended, h.owner));
      registerPushedRevision(ended, h.shaL);
      // Real wall time so the carried deadline remains open for recovery.
      const startedAt = Date.now();
      let seedClock = startedAt;
      const first = await completeRevision(ended, h.shaL, {
        root: h.root,
        storage: h.storage,
        now: () => seedClock,
        workerLiveness: () => "alive",
        deadlineMs: 20,
        sleep: async (ms) => {
          seedClock += ms;
        },
      });
      assert.equal(first.handoff.startedAt, startedAt);
      assert.equal(first.handoff.deadline, startedAt + completionBudgetMs);

      h.releaseParentAttempts("pending");
      const recovered = await recoverWithoutOwnRun(h);
      assert.equal(recovered.receipt.handoff.startedAt, startedAt);
      assert.equal(
        recovered.receipt.handoff.deadline,
        startedAt + completionBudgetMs,
      );
    },
  );

  await t.test(
    "no attempted parent stays unresolved with resources retained",
    async () => {
      const h = await mergeRecoveryFixture(t);
      publishJson(h.fixture.fixture, "release.json", { attempts: [] });
      await recoverWithoutOwnRun(h);
    },
  );
});

test("GitHub Actions recovery of the same ignored-only merge shape", async (t) => {
  const h = await mergeRecoveryFixture(t, { provider: "github" });
  h.holdGithub({ bOutcome: "success" });
  await recoverWithoutOwnRun(h);
});
