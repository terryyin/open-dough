// Trunk Mode closure without its owner's identity, or whose coordinator holds
// no observer of the target, keeps the accepted publication beside an
// unresolved coverage obligation and the workspace, through the installed
// `finish` with real workers and a bare remote; the session that replaces
// that coordinator follows the gap to completion on its own observer. A
// sibling coordinator's live observer of the same target is never registered
// on, completed, or stopped for it. The gap each selection leaves is proven in
// `trunk-closure-observer-selection.test.mjs`.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import {
  acceptedIncrement,
  coverage,
} from "../dough-execute-plan/execution-increment-managed-delivery-owner-test-fixtures.mjs";
import {
  assertUnresolvedCoverage,
  closureBesideSibling,
} from "./trunk-closure-owner-test-fixtures.mjs";
import {
  commitFinalClosure,
  releaseCi,
} from "./trunk-closure-test-fixtures.mjs";

test("finish without the owner's identity or as another coordinator reports the accepted closure unobserved, keeps the worktree, and leaves the live sibling alone; a replacing session that follows the gap completes on its own observer", async (t) => {
  const journey = await closureBesideSibling(t, "claude");
  const { fixture, publisher, sibling } = journey;
  const beforeCleanup = await acceptedIncrement(fixture);
  const final = await commitFinalClosure(fixture);
  const pushes = await journey.pushes();
  const finish = (coordinator) =>
    journey.finish(
      { beforeCleanup, final, extra: ["--created-for-work"] },
      coordinator,
    );

  // The unpublished final closure is published once; nothing observes it.
  const unidentified = await finish(null);
  await assertUnresolvedCoverage(fixture, unidentified, {
    final,
    ownership: "unidentified",
    reason: /CLAUDE_CODE_SESSION_ID is unset/,
  });
  assert.equal(pushes(), 1);

  const stranger = await finish("third-coordinator");
  await assertUnresolvedCoverage(fixture, stranger, {
    final,
    ownership: "missing",
    reason:
      /holds no observer of owner\/project main.*--session-json with its session_id, and the agent_id its observer was claimed with, if any.*replaced the coordinator.*receives none of its events.*ci-mailbox\.mjs stop <recorded directory>.*next `deliver` from the execution worktree establishes its own.*rerunning this finish/,
  });
  assert.doesNotMatch(stranger.result.observation.reason, /naming the session/);
  for (const directory of [publisher, sibling])
    assert.doesNotMatch(
      stranger.result.observation.reason,
      new RegExp(directory),
    );
  assert.deepEqual(coverage(publisher), []);
  assert.equal(existsSync(`${publisher}/result.json`), false);
  journey.assertSiblingUntouched();

  // The owner's observer ended before it was told of the final closure. The
  // session that replaced that coordinator follows the missing gap: the
  // recorded observer is stopped, its `deliver` establishes its own without a
  // second push, and its finish completes there.
  await fixture.stopObserver(publisher);
  const { delivered } = await journey.deliver(
    beforeCleanup,
    [],
    "third-coordinator",
  );
  assert.equal(delivered.publication, "accepted");
  assert.equal(delivered.receipt.sha, final);
  assert.equal(
    delivered.observation.state,
    "attached",
    delivered.observation.reason,
  );
  const own = delivered.observation.directory;
  assert.match(
    delivered.observation.notifies,
    /^Claude Code session third-coordinator, named by CLAUDE_CODE_SESSION_ID/,
  );
  releaseCi(fixture, { [final]: "success" });
  const replaced = await finish("third-coordinator");
  assert.equal(replaced.code, 0, replaced.stderr);
  assert.equal(replaced.result.observation.directory, own);
  assert.equal(
    replaced.result.observation.notifies,
    delivered.observation.notifies,
  );
  assert.equal(replaced.result.completion.verdict, "success");
  assert.equal(replaced.result.completion.shutdown.status, "confirmed");
  assert.equal(replaced.result.cleanup.worktree, "removed");
  assert.deepEqual(coverage(publisher), []);
  assert.equal(pushes(), 1);
  // That delivery added its readiness probe and its observer; finish none.
  journey.assertSiblingUntouched(4);
});
