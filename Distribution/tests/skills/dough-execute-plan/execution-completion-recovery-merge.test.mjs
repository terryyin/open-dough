// Completion recovery of an ignored-only merge landing L: L has no run of its
// own, so its parent B's successful attempt supplies no verdict. The revision
// coverage rule itself, with failing and pending parents, is proven by the
// ci-revision-coverage worker tests.
import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeRecoveryFixture } from "./execution-completion-recovery-merge-test-fixtures.mjs";

test("command-adapter recovery of an ignored-only merge landing takes no verdict from its parent's success", async (t) => {
  const h = await mergeRecoveryFixture(t);
  h.releaseParentAttempts();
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
});
