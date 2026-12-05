// How Trunk Mode `finish` settles a selected supplier's visit: a clean visit
// continues, any other stops for the agent's judgment, and `--visit-settled`
// continues only for an accepted SHA no later publication of this closure's
// observers follows. The installed journeys live in
// supplier-trunk-closure-visit.test.mjs and its recovery file.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "./makeMe.mjs";
import { materializeLocalCheckout } from "./repository-fixture.mjs";
import { consumer, supplier } from "./supplier-dependency-fixture.mjs";
import {
  settledVisit,
  visitOutcome,
} from "../../src/skills/dough-story-wrap-up/scripts/trunk-closure-visit.mjs";
import { registerPushedRevision } from "../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";

const acceptedSha = "a".repeat(40);
const visited = (facts = {}) => ({
  status: "visited",
  consumers: [],
  problems: [],
  ...facts,
});

test("a clean visit with no consumers and no problems continues to completion", () => {
  const visit = visited();
  assert.deepEqual(visitOutcome(visit, acceptedSha), { visit });
});

test("a visit with consumers or a discovery problem stops for judgment before completion", () => {
  for (const visit of [
    visited({ consumers: [{ identity: consumer.identity }] }),
    visited({ problems: [{ path: "stray.md", problem: "unreadable" }] }),
  ]) {
    const outcome = visitOutcome(visit, acceptedSha);
    assert.equal(outcome.stopped, "visit");
    assert.equal(outcome.visit, visit);
    assert.match(outcome.recovery, /judge each visited consumer/);
    assert.match(outcome.recovery, /--visit-settled/);
  }
});

test("a stopped visit keeps the closure at the visit and points to its own recovery", () => {
  const visit = { status: "stopped", reason: "error" };
  const outcome = visitOutcome(visit, acceptedSha);
  assert.equal(outcome.stopped, "visit");
  assert.match(outcome.recovery, /^follow visit\.recovery/);
});

// Trunk holds a base, the accepted final closure, this closure's consumer
// publication registered on its observer, then another writer's commit.
async function settledTrunk(t) {
  const { integration, revisions } = await materializeLocalCheckout(
    t,
    makeMe.aRepository
      .withRevision("base", { backlog: null })
      .withRevision("accepted", { files: { "closure.md": "closed\n" } })
      .withRevision("consumers", { files: { "consumers.md": "judged\n" } })
      .withRevision("other", { files: { "other.txt": "another writer\n" } })
      .please(),
  );
  const observer = mkdtempSync(join(tmpdir(), "visit-observer-"));
  registerPushedRevision(observer, revisions.consumers);
  // Trunk as `tracking` holds it: by default every revision above.
  const settle = (visitSettled, tracking = "HEAD") =>
    settledVisit({
      workspace: integration,
      inspection: integration,
      tracking,
      acceptedSha: revisions.accepted,
      supplierIdentity: supplier.identity,
      visitSettled,
      observerDirectories: [observer],
    });
  return { revisions, settle };
}

test("--visit-settled earlier than this closure's registered consumer publication is refused, naming that publication", async (t) => {
  const { revisions, settle } = await settledTrunk(t);

  const early = await settle(revisions.accepted);

  assert.equal(early.stopped, "visit");
  assert.ok(early.reason.includes(revisions.consumers));
  assert.ok(!early.reason.includes(revisions.other));
  assert.ok(early.recovery.includes(revisions.consumers));
});

test("--visit-settled naming the registered consumer publication settles even after another writer moved trunk past it", async (t) => {
  const { revisions, settle } = await settledTrunk(t);

  assert.deepEqual(await settle(revisions.consumers), {
    finalSha: revisions.consumers,
  });
});

test("--visit-settled that does not contain the accepted final closure is refused", async (t) => {
  const { revisions, settle } = await settledTrunk(t);

  const before = await settle(revisions.base);
  const unknown = await settle("1".repeat(40));

  for (const refused of [before, unknown]) {
    assert.equal(refused.stopped, "visit");
    assert.match(refused.reason, /contains the accepted final closure/);
  }
});

test("--visit-settled continues past a registered consumer publication the tracked trunk does not hold", async (t) => {
  const { revisions, settle } = await settledTrunk(t);

  assert.deepEqual(await settle(revisions.accepted, revisions.accepted), {
    finalSha: revisions.accepted,
  });
});
