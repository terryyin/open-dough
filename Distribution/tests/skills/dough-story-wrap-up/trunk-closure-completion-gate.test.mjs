// The completion receipt gate of Trunk Mode `finish`: only a `success`
// receipt with confirmed shutdown permits retirement, and every other receipt
// names its own recovery while the worktree and branch stay. The installed
// command, run as a child process, stops at completion on a failed CI
// receipt with the accepted final closure and both resources kept. Once the
// execution worktree is gone, an ended observer's lost coverage is reported
// rather than recovered.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import {
  completeFinalClosure,
  completionRecovery,
  receiptPermitsRetirement,
} from "../../../src/skills/dough-story-wrap-up/scripts/trunk-closure-completion.mjs";
import {
  branchSha,
  commitFinalClosure,
  createTrunkClosureFixture,
  deliverBeforeCleanupThroughCli,
  finishThroughCli,
  releaseCi,
} from "./trunk-closure-test-fixtures.mjs";

test("a failed CI receipt stops finish at completion and preserves the worktree and branch", async (t) => {
  const fixture = await createTrunkClosureFixture(t);
  const before = await deliverBeforeCleanupThroughCli(fixture);
  const final = await commitFinalClosure(fixture);
  releaseCi(fixture, { [before.receipt.sha]: "success", [final]: "failure" });

  const { result, code } = await finishThroughCli(fixture, {
    beforeCleanup: before.receipt.sha,
    final,
    extra: ["--created-for-work"],
  });

  assert.equal(code, 1);
  assert.equal(result.step, "completion");
  assert.equal(result.acceptedSha, final);
  assert.equal(result.completion.verdict, "failure");
  assert.match(result.recovery, /report the completion receipt/);
  assert.equal(result.cleanup, "not-performed");
  assert.equal(existsSync(fixture.execution), true);
  assert.equal(await branchSha(fixture), final);
});

test("a success receipt with confirmed shutdown permits retirement", () => {
  assert.equal(
    receiptPermitsRetirement({
      verdict: "success",
      shutdown: { status: "confirmed" },
    }),
    true,
  );
});

const handoff = {
  command:
    "node '/retained/ci-mailbox.mjs' complete-revision '/retained/watch-owned' f00d",
  deadline: 3601000,
};

for (const [receipt, completion, recovery] of [
  [
    "a failed CI receipt",
    { verdict: "failure", shutdown: { status: "retained" } },
    /report the completion receipt/,
  ],
  [
    "a success receipt whose shutdown an unread failure retained",
    {
      verdict: "success",
      shutdown: { status: "retained", reason: "unread_actionable_failure" },
    },
    /report the completion receipt/,
  ],
  [
    "a receipt with no CI verdict",
    { unresolvedReason: "observation_cancelled", handoff },
    /no verdict, rerun finish to repeat completion on this coordinator's observer, or report the closure's coverage as lost/,
  ],
  [
    "a pending receipt",
    {
      unresolvedReason: "pending",
      handoff,
      shutdown: { status: "retained", reason: "pending_completion" },
    },
    /resume with node .+ complete-revision .+, then rerun finish/,
  ],
  [
    "a receipt whose completion deadline expired",
    {
      unresolvedReason: "completion_expired",
      handoff,
      shutdown: { status: "confirmed" },
    },
    /later green cannot reopen this handoff/,
  ],
])
  test(`${receipt} keeps the worktree and branch and names its recovery`, () => {
    assert.equal(receiptPermitsRetirement(completion), false);
    const named = completionRecovery(completion);
    assert.match(named, recovery);
    assert.match(named, /the worktree and branch stay/);
  });

test("a closure whose worktree is gone reports its ended observer's lost coverage instead of recovering completion", async () => {
  const observation = {
    state: "unobserved",
    ownership: "ended",
    directories: ["/observers/ended"],
  };
  assert.deepEqual(
    await completeFinalClosure({
      observation,
      sha: "f".repeat(40),
      workspace: "/retired/execution-worktree",
      targetRef: "origin/main",
      repo: "owner/repo",
      host: "claude",
    }),
    { observation, completion: null },
  );
});
