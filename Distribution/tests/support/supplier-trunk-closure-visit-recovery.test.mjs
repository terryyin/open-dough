// Recovery of Trunk Mode `finish` around a selected supplier's visit: an
// execution worktree lost before the visit settled keeps the closure at the
// visit with nothing pushed; only `--visit-settled` for the clean visit an
// earlier finish printed lets the rerun retire.
import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { consumer } from "./supplier-dependency-fixture.mjs";
import {
  commitCompletedSupplier,
  commitSupplierCleanup,
} from "./supplier-closure-visit-fixture.mjs";
import { git } from "../skills/dough-execute-plan/execution-increment-managed-delivery-test-fixtures.mjs";
import {
  branchSha,
  createTrunkClosureFixture,
  deliverBeforeCleanupThroughCli,
  finishThroughCli,
  installInIntegration,
  recordPushes,
  releaseCi,
} from "../skills/dough-story-wrap-up/trunk-closure-test-fixtures.mjs";
import { targetHolds } from "../skills/dough-story-wrap-up/trunk-closure-session-record-test-fixtures.mjs";

test("a clean visit printed by finish lets its worktree-absent rerun name --visit-settled and finish retirement", async (t) => {
  const fixture = await createTrunkClosureFixture(t);
  installInIntegration(fixture);
  const project = await commitCompletedSupplier(
    fixture.execution,
    fixture.fixture,
  );
  const before = await deliverBeforeCleanupThroughCli(fixture);
  const final = await commitSupplierCleanup(project);
  releaseCi(fixture, { [before.receipt.sha]: "success", [final]: "success" });
  const selected = ["--supplier-identity", consumer.identity];
  // Without the caller's creation fact, retirement holds after the real
  // finish has printed its clean visit and completed CI. Removing only the
  // worktree supplies the state of an interruption before branch removal.
  const first = await finishThroughCli(fixture, {
    beforeCleanup: before.receipt.sha,
    final,
    extra: selected,
  });
  assert.equal(first.result.step, "retire");
  assert.equal(first.result.visit.status, "visited");
  assert.deepEqual(first.result.visit.consumers, []);
  assert.deepEqual(first.result.visit.problems, []);
  assert.equal(first.result.completion.verdict, "success");
  assert.equal(first.result.completion.shutdown.status, "confirmed");
  await git(fixture.integration, "worktree", "remove", fixture.execution);
  const recorded = recordPushes(fixture);
  const rerun = (extra = []) =>
    finishThroughCli(fixture, {
      beforeCleanup: before.receipt.sha,
      final,
      checkout: fixture.integration,
      env: recorded.env,
      extra: [
        ...selected,
        "--created-for-work",
        "--repository",
        join(fixture.integration, ".git"),
        ...extra,
      ],
    });

  const stopped = await rerun();
  assert.equal(stopped.code, 1);
  assert.equal(stopped.result.step, "visit");
  assert.equal(stopped.result.acceptedSha, final);
  assert.match(stopped.result.recovery, /clean visit.*earlier finish/);
  assert.ok(stopped.result.recovery.includes(`--visit-settled ${final}`));
  // The branch stays at the session record the first finish committed on it.
  assert.equal(await branchSha(fixture), first.result.record.sha);

  const finished = await rerun(["--visit-settled", final]);
  assert.equal(finished.code, 0, finished.stderr);
  assert.equal(finished.result.completion.requestedSha, final);
  assert.equal(finished.result.completion.shutdown.status, "confirmed");
  assert.equal(finished.result.cleanup.worktree, "already-absent");
  assert.equal(finished.result.cleanup.branch, "removed");
  assert.equal(await branchSha(fixture), "");
  assert.deepEqual(recorded.pushes(), []);
  assert.ok(await targetHolds(fixture, final));
});
