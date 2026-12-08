// Interrupted registration recovers only the publishing coordinator's
// observer: installed `resume`, the installed host hook's own owner claims,
// real workers, and a bare remote that already accepted the increment.
// Observers and the accepted revision are starting conditions only; every
// registration and gap below is a product outcome.
// One Claude Code journey covers each behavior; ci-host-bridge.test.mjs and
// ci-host-hook*.test.mjs prove that each host's delivery owner agrees with its
// hook claim, and the Cursor hook route keeps its journey in
// execution-increment-managed-delivery-owner-gaps.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { publishMailboxEvent } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import {
  readDeliveryProgress,
  readMailboxEvents,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import {
  coverage,
  hosts,
  revisions,
} from "./execution-increment-managed-delivery-owner-test-fixtures.mjs";
import { interruptedRegistration } from "./execution-increment-managed-delivery-resume-owner-test-fixtures.mjs";

test(`a claude coordinator's resume registers its accepted increment once on its own observer, by ambient or explicit identity, while a sibling observes the same target`, async (t) => {
  const journey = await interruptedRegistration(t, "claude");
  const { publisher, accepted, resume } = journey;
  // A failure the publisher has not read yet.
  publishMailboxEvent(publisher, {
    type: "CI_FAILURE",
    runId: "run:unread",
    attempt: 1,
    sha: accepted,
  });
  const progress = readDeliveryProgress(publisher);

  const first = await resume("publisher-coordinator");
  await journey.assertAcceptedAndSiblingUntouched(first);
  assert.equal(first.resumed.runtime.root, hosts.claude.platform);
  assert.equal(first.resumed.observation.state, "recovered");
  assert.equal(first.resumed.observation.directory, publisher);
  assert.deepEqual(coverage(publisher), revisions(accepted));
  assert.match(
    first.resumed.observation.notifies,
    new RegExp(`publisher-coordinator, named by ${hosts.claude.variable}`),
  );

  // Explicit session input names the owner even where the ambient identity
  // is the sibling's; a repeated resume adds no second registration.
  const again = await resume("sibling-coordinator", [
    "--session-json",
    JSON.stringify({ session_id: "publisher-coordinator" }),
  ]);
  await journey.assertAcceptedAndSiblingUntouched(again);
  assert.equal(again.resumed.observation.directory, publisher);
  assert.match(
    again.resumed.observation.notifies,
    /publisher-coordinator, named by --session-json; a caller that is not that coordinator receives none of this observer's events/,
  );
  assert.deepEqual(coverage(publisher), revisions(accepted));
  assert.equal(readMailboxEvents(publisher).length, 1);
  assert.deepEqual(readDeliveryProgress(publisher), progress);
});

test(`a claude session that replaced the coordinator follows its resume gap: it stops the recorded observer, its deliver establishes its own without a push, and its rerun recovers on that observer`, async (t) => {
  const journey = await interruptedRegistration(t, "claude");
  const { fixture, publisher, accepted, resume, deliver } = journey;

  const gap = await resume("replacing-coordinator");
  await journey.assertAcceptedAndSiblingUntouched(gap);
  assert.equal(gap.resumed.observation.ownership, "missing");
  assert.match(
    gap.resumed.observation.reason,
    /replaced the coordinator.*ci-mailbox\.mjs stop <recorded directory>.*next `deliver` establishes its own.*rerunning this resume/,
  );

  await fixture.stopObserver(publisher);
  const { delivered } = await deliver(
    fixture.trunkSha,
    "replacing-coordinator",
  );
  assert.equal(delivered.publication, "accepted");
  assert.equal(delivered.receipt.sha, accepted);
  assert.equal(
    delivered.observation.state,
    "attached",
    delivered.observation.reason,
  );
  const own = delivered.observation.directory;
  assert.notEqual(own, publisher);
  assert.match(
    delivered.observation.notifies,
    new RegExp(`replacing-coordinator, named by ${hosts.claude.variable}`),
  );

  // That delivery added its readiness probe and its observer; resume none.
  const rerun = await resume("replacing-coordinator");
  await journey.assertAcceptedAndSiblingUntouched(rerun, 4);
  assert.equal(rerun.resumed.observation.state, "recovered");
  assert.equal(rerun.resumed.observation.directory, own);
  assert.deepEqual(coverage(own), revisions(accepted));
  assert.deepEqual(coverage(publisher), []);
});

test(`a claude resume without its coordinator's identity, or with another coordinator's reports the gap and never registers on the live sibling`, async (t) => {
  const journey = await interruptedRegistration(t, "claude");
  const { publisher, sibling, resume } = journey;

  const unidentified = await resume();
  await journey.assertAcceptedAndSiblingUntouched(unidentified);
  assert.equal(unidentified.resumed.observation.state, "unobserved");
  assert.equal(unidentified.resumed.observation.pendingCi, "unobserved");
  assert.equal(unidentified.resumed.observation.ownership, "unidentified");
  assert.match(
    unidentified.resumed.observation.reason,
    new RegExp(`${hosts.claude.variable} is unset.*run resume.*--session-json`),
  );

  const stranger = await resume("third-coordinator");
  await journey.assertAcceptedAndSiblingUntouched(stranger);
  assert.equal(stranger.resumed.observation.state, "unobserved");
  assert.equal(stranger.resumed.observation.ownership, "missing");
  assert.equal(stranger.resumed.observation.directory, undefined);
  assert.match(
    stranger.resumed.observation.reason,
    new RegExp(
      `holds no observer of owner/project main.*2 unclaimed or other coordinators' observers.*not adopted.*lacks this coordinator's own identity.*--session-json with its session_id.*replaced the coordinator.*receives none of its events.*ci-mailbox\\.mjs stop.*resume starts no observer.*next \`deliver\` establishes its own`,
    ),
  );
  assert.doesNotMatch(
    stranger.resumed.observation.reason,
    /naming the session/,
  );
  for (const directory of [publisher, sibling])
    assert.doesNotMatch(
      stranger.resumed.observation.reason,
      new RegExp(directory),
    );
});
