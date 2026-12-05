// Trunk Mode closure whose coordinator holds no live observer and one ended
// observer that registered the final closure, through the installed `finish`
// with real workers and a bare remote: when that ended record holds no CI
// verdict, finish recovers completion on a replacement while the execution
// worktree exists. A sibling coordinator's live observer of the same target
// is never registered on, completed, or stopped for it. Which observer
// closure selects is proven in `trunk-closure-observer-selection.test.mjs`,
// the lost coverage once the worktree is gone in
// `trunk-closure-completion-gate.test.mjs`, and a rerun after retirement in
// `trunk-closure-owner.test.mjs`.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  acceptedIncrement,
  coverage,
} from "../dough-execute-plan/execution-increment-managed-delivery-owner-test-fixtures.mjs";
import {
  assertCompletedAndStopped,
  closureBesideSibling,
} from "./trunk-closure-owner-test-fixtures.mjs";
import {
  commitFinalClosure,
  releaseCi,
} from "./trunk-closure-test-fixtures.mjs";

test("finish whose coordinator's one observer registered the final closure and ended with only a cancelled attempt completes on a replacement and retires", async (t) => {
  const journey = await closureBesideSibling(t, "claude");
  const { fixture, publisher } = journey;
  const beforeCleanup = await acceptedIncrement(fixture);
  const final = await commitFinalClosure(fixture);
  // The owner's one observer is told of the final closure, then stopped
  // before CI released a verdict for it.
  const { delivered } = await journey.deliver(beforeCleanup);
  assert.equal(delivered.receipt.sha, final);
  assert.equal(delivered.observation.directory, publisher);
  await fixture.stopObserver(publisher);
  assert.deepEqual(coverage(publisher), [final]);
  const pushes = await journey.pushes();
  releaseCi(fixture, { [final]: "success" });

  const finished = await journey.finish({
    beforeCleanup,
    final,
    extra: ["--created-for-work"],
  });
  assert.equal(finished.code, 0, finished.stderr);
  const own = finished.result.observation.directory;
  assert.notEqual(own, publisher);
  assert.equal(
    finished.result.observation.state,
    "attached",
    finished.result.observation.reason,
  );
  assert.deepEqual(coverage(own), [final]);
  assertCompletedAndStopped(finished.result, own, final);
  assert.equal(finished.result.cleanup.worktree, "removed");
  assert.deepEqual(coverage(publisher), [final]);
  assert.equal(pushes(), 0);
  // Recovery added its readiness probe and its observer; finish none more.
  journey.assertSiblingUntouched(4);
});
