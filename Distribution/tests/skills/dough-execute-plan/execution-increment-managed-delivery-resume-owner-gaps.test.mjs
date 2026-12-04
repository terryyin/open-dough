// A resume recovers only an observer its session input verifies as its
// coordinator's: installed `resume`, an owner claim written from the other
// worktree, and real workers. Resume adopts no unclaimed observer and keeps
// the accepted publication on its receipt.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  coverage,
  revisions,
  writeLegacyClaim,
} from "./execution-increment-managed-delivery-owner-test-fixtures.mjs";
import {
  assertCoverageGap,
  interruptedRegistration,
} from "./execution-increment-managed-delivery-resume-owner-test-fixtures.mjs";

test("a resume recovers an older observer by the owner claim its session input verifies, and adopts no unclaimed observer for an owner without one", async (t) => {
  const journey = await interruptedRegistration(t, "claude");
  const { fixture, publisher, accepted, startObserver, resume, isLive } =
    journey;
  const explicit = { session_id: "earlier-session", agent_id: "publisher" };
  // Carries only the claim an earlier hook wrote, from the other worktree.
  const legacy = await startObserver("sibling");
  await writeLegacyClaim(fixture, legacy, explicit);
  // Started in the publisher's own checkout, and claimed by nobody.
  const unclaimed = await startObserver("publisher");
  const sessionInput = (session) => ["--session-json", JSON.stringify(session)];

  const unverified = await resume(
    undefined,
    sessionInput({ ...explicit, agent_id: "another-agent" }),
  );
  await journey.assertAcceptedAndSiblingUntouched(unverified, 4);
  assertCoverageGap(
    unverified,
    "missing",
    /holds no observer of owner\/project main.*4 unclaimed or other coordinators' observers.*not adopted.*--session-json with its session_id, and the agent_id its observer was claimed with, if any.*replaced the coordinator/,
  );
  assert.equal(unverified.resumed.observation.directory, undefined);
  for (const directory of [legacy, unclaimed, publisher])
    assert.deepEqual(coverage(directory), []);

  const verified = await resume(undefined, sessionInput(explicit));
  await journey.assertAcceptedAndSiblingUntouched(verified, 4);
  assert.equal(verified.resumed.observation.state, "recovered");
  assert.equal(verified.resumed.observation.directory, legacy);
  assert.deepEqual(coverage(legacy), revisions(accepted));
  for (const directory of [unclaimed, publisher]) {
    assert.deepEqual(coverage(directory), []);
    assert.equal(isLive(directory), true);
  }
  assert.equal(existsSync(join(unclaimed, "owner")), false);
});
