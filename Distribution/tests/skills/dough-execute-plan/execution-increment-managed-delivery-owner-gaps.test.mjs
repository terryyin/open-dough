// Managed delivery never borrows an observer its coordinator did not claim:
// foreign or unclaimed ownership through installed `deliver`,
// the installed host hook's own owner claims, and real workers. Observers are
// starting conditions only; every registration below is a product outcome.
// One Cursor journey covers the gap; ci-host-bridge.test.mjs and
// ci-host-hook*.test.mjs prove that each host's delivery owner agrees with its
// hook claim, and the Claude Code hook route keeps its journeys in
// execution-increment-managed-delivery-owner.test.mjs and
// execution-increment-managed-delivery-resume-owner.test.mjs.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { watchCount } from "./execution-increment-managed-delivery-test-fixtures.mjs";
import {
  commitIncrement,
  coverage,
  hosts,
  ownerClaim,
  revisions,
  siblingCheckouts,
  startReceipt,
  trunkTarget,
  writeLegacyClaim,
} from "./execution-increment-managed-delivery-owner-test-fixtures.mjs";
import { lsRemoteSha } from "./publication-test-fixtures.mjs";

test(`a cursor coordinator with only foreign or unclaimed observers of its target reports an ownership gap without its identity and establishes its own observer with it`, async (t) => {
  const { fixture, startObserver, hook, deliver, isLive } =
    await siblingCheckouts(t, "cursor");
  const sibling = await startObserver("sibling");
  assert.match(
    await hook("sibling", "sibling-coordinator", startReceipt(sibling)),
    /CI observer attached to this coordinator/,
  );
  // Started in the publisher's own checkout, and claimed by nobody.
  const unclaimed = await startObserver("publisher");

  const { delivered: unidentified } = await deliver(fixture.trunkSha);
  assert.equal(unidentified.publication, "accepted");
  assert.equal(unidentified.observation.state, "unobserved");
  assert.equal(unidentified.observation.pendingCi, "unobserved");
  assert.equal(unidentified.observation.ownership, "unidentified");
  assert.match(
    unidentified.observation.reason,
    new RegExp(
      `${hosts.cursor.variable} is unset.*--session-json with its conversation_id`,
    ),
  );
  assert.equal(unidentified.observation.directory, undefined);
  assert.equal(
    await lsRemoteSha(fixture.origin, trunkTarget),
    unidentified.receipt.sha,
  );
  assert.equal(watchCount(fixture.storage), 2);

  await commitIncrement(fixture, "second");
  const { delivered } = await deliver(
    unidentified.receipt.sha,
    "publisher-coordinator",
  );
  assert.equal(delivered.publication, "accepted");
  assert.equal(
    delivered.observation.state,
    "attached",
    delivered.observation.reason,
  );
  const own = delivered.observation.directory;
  assert.equal([sibling, unclaimed].includes(own), false);
  assert.notEqual(ownerClaim(own), ownerClaim(sibling));
  assert.deepEqual(coverage(own), revisions(delivered.receipt.sha));

  for (const other of [sibling, unclaimed]) {
    assert.deepEqual(coverage(other), []);
    assert.equal(isLive(other), true);
    assert.equal(existsSync(join(other, "stop")), false);
  }
  assert.equal(existsSync(join(unclaimed, "owner")), false);
});

test("explicit session JSON selects the observer its owner claimed from another worktree, not the ambient coordinator's observer in the delivering checkout", async (t) => {
  const { fixture, startObserver, hook, deliver } = await siblingCheckouts(
    t,
    "claude",
  );
  const session = "shared-session";
  const explicit = { session_id: session, agent_id: "publishing-agent" };
  // The ambient coordinator of that session owns an observer in the checkout
  // delivery runs from.
  const ambient = await startObserver("publisher");
  assert.match(
    await hook("publisher", session, startReceipt(ambient)),
    /CI observer attached to this coordinator/,
  );
  // The explicit owner's observer lives in the other worktree and carries
  // only the claim an earlier hook wrote: the repository's common Git
  // directory, host, session, and child identity.
  const retained = await startObserver("sibling");
  await writeLegacyClaim(fixture, retained, explicit);

  const { delivered } = await deliver(fixture.trunkSha, session, [
    "--session-json",
    JSON.stringify(explicit),
  ]);
  assert.equal(delivered.publication, "accepted");
  assert.equal(
    delivered.observation.state,
    "reused",
    delivered.observation.reason,
  );
  assert.equal(delivered.observation.directory, retained);
  assert.deepEqual(coverage(retained), revisions(delivered.receipt.sha));
  assert.deepEqual(coverage(ambient), []);
  assert.equal(watchCount(fixture.storage), 2);
});
