// Trunk Mode closure whose coordinator holds no live observer and one ended
// observer that registered the final closure, through the installed `finish`
// with real workers and a bare remote: when that ended record holds no CI
// verdict, finish recovers completion on a replacement while the execution
// worktree exists, and reports the coverage lost once it is gone. A sibling
// coordinator's live observer of the same target is never registered on,
// completed, or stopped for it. Which observer closure selects is proven in
// `trunk-closure-observer-selection.test.mjs`.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import {
  acceptedIncrement,
  coverage,
} from "../dough-execute-plan/execution-increment-managed-delivery-owner-test-fixtures.mjs";
import { git } from "../dough-execute-plan/execution-increment-managed-delivery-test-fixtures.mjs";
import {
  assertCompletedAndStopped,
  closureBesideSibling,
} from "./trunk-closure-owner-test-fixtures.mjs";
import {
  branchSha,
  commitFinalClosure,
  releaseCi,
} from "./trunk-closure-test-fixtures.mjs";

test("finish whose coordinator's one observer registered the final closure and ended with only a cancelled attempt completes on a replacement and retires; its rerun repeats the receipt without another observer", async (t) => {
  const journey = await closureBesideSibling(t, "claude");
  const { fixture, publisher } = journey;
  const beforeCleanup = await acceptedIncrement(fixture);
  const final = await commitFinalClosure(fixture);
  const finish = () =>
    journey.finish({ beforeCleanup, final, extra: ["--created-for-work"] });
  const established = async () => {
    const { delivered } = await journey.deliver(beforeCleanup);
    assert.equal(delivered.receipt.sha, final);
    return delivered.observation;
  };
  // The owner's one observer is told of the final closure, then stopped
  // before CI released a verdict for it.
  assert.equal((await established()).directory, publisher);
  await fixture.stopObserver(publisher);
  assert.deepEqual(coverage(publisher), [final]);
  const pushes = await journey.pushes();
  releaseCi(fixture, { [final]: "success" });

  const finished = await finish();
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

  const again = await journey.rerunFromManagement(
    { beforeCleanup, final },
    journey.owner,
  );
  assert.equal(again.code, 0, again.stderr);
  assert.equal(again.result.pushCount, 0);
  assert.equal(again.result.observation.directory, own);
  assert.equal(again.result.completion.requestedSha, final);
  assert.equal(again.result.completion.verdict, "success");
  assert.equal(again.result.completion.shutdown.status, "confirmed");
  assert.deepEqual(
    [again.result.cleanup.worktree, again.result.cleanup.branch],
    ["already-absent", "already-absent"],
  );
  assert.deepEqual(coverage(publisher), [final]);
  assert.deepEqual(coverage(own), [final]);
  journey.assertSiblingUntouched(4);
});

test("finish whose worktree is gone and whose ended observer holds no closure verdict reports lost coverage unchanged", async (t) => {
  const journey = await closureBesideSibling(t, "claude");
  const { fixture, publisher } = journey;
  const beforeCleanup = await acceptedIncrement(fixture);
  const final = await commitFinalClosure(fixture);
  const { delivered } = await journey.deliver(beforeCleanup);
  assert.equal(delivered.receipt.sha, final);
  assert.equal(delivered.observation.directory, publisher);
  await fixture.stopObserver(publisher);
  assert.deepEqual(coverage(publisher), [final]);
  await git(fixture.integration, "worktree", "remove", fixture.execution);
  assert.equal(existsSync(fixture.execution), false);

  const ended = await journey.ambientRerunFromManagement({
    beforeCleanup,
    final,
  });

  assert.equal(ended.code, 1);
  assert.equal(ended.result.ok, false);
  assert.equal(ended.result.step, "observation");
  assert.equal(ended.result.publication, "accepted");
  assert.equal(ended.result.acceptedSha, final);
  assert.equal(ended.result.observation.state, "unobserved");
  assert.equal(ended.result.observation.ownership, "ended");
  assert.match(
    ended.result.observation.reason,
    new RegExp(
      `${publisher} ended \\(.*its observer at ${publisher} registered this revision and its record holds no CI verdict for it.*next \`deliver\` from the execution worktree establishes its own.*rerunning this finish.*worktree is gone.*lost`,
    ),
  );
  assert.deepEqual(ended.result.observation.directories, [publisher]);
  assert.equal(ended.result.completion, null);
  assert.equal(ended.result.cleanup, "not-performed");
  assert.equal(existsSync(fixture.execution), false);
  assert.equal(await branchSha(fixture), final);
  journey.assertSiblingUntouched();
});
