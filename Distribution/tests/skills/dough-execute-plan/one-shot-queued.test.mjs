// Queued one-shot work landed on request: the backlog completion and spent
// story and plan wait in the owned workspace for review, and an explicit
// landing delivers them to remote trunk as one commit under the delivery's
// ownership guard, reconciled over unrelated queue changes, with no Taken
// transition and unfinished siblings intact. The start's ownership check is
// proven in one-shot-ownership.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import {
  backlog,
  backlogFile,
  commitQueuedResult,
  deliverQueued,
  identityB,
  identityB2,
  planB,
  queuedDelivery,
  remoteCommitsSince,
  remoteLists,
  seedB,
  startQueuedOneShot,
  trunkTarget,
} from "./one-shot-queued-test-fixtures.mjs";
import {
  git,
  lsRemoteSha,
  remoteHeads,
  revParse,
} from "./publication-test-fixtures.mjs";
import { queuedRepositoryWithUnrefinedB2 } from "../../support/one-shot-queued-repository.mjs";
import { configureDeveloper } from "./workspace-publication-startup-test-fixtures.mjs";

const changedPaths = async (origin, sha) =>
  (await git(origin, "show", "--name-only", "--format=", sha)).stdout
    .trim()
    .split("\n")
    .sort();
// The done record B's backlog completion writes beside the backlog, and the
// done catalog that completion rebuilds beside it.
const doneRecordB = ".planning/done/SEED-B_b.json";
const doneCatalog = ".planning/done/.catalog.json";

test("an unrelated remote queue change survives reconciliation of the guarded result", async (t) => {
  const trunk = await materializeRepository(queuedRepositoryWithUnrefinedB2());
  t.after(trunk.cleanup);
  await configureDeveloper(trunk.integration);
  const started = await startQueuedOneShot(trunk);
  assert.equal(started.receipt.ok, true, started.stdout);
  const result = await commitQueuedResult(started.workspace);

  // Another developer moves B2 ahead of A on remote trunk.
  await backlog(
    trunk.integration,
    "place",
    "--identity",
    identityB2,
    "--position",
    "first",
  );
  await git(trunk.integration, "commit", "-qam", "prioritize B2");
  await git(trunk.integration, "push", "-q", "origin", "main");
  const reordered = await lsRemoteSha(trunk.origin, trunkTarget);

  const fixture = await queuedDelivery(trunk, started.workspace);
  const reconciled = await deliverQueued(
    fixture,
    started.receipt.startingRevision,
  );
  assert.equal(
    reconciled.delivered?.status,
    "needs-validation",
    reconciled.stderr,
  );
  // The rebased candidate is validated, then delivered as held proof.
  const delivered = await deliverQueued(fixture, reordered, [
    "--validated-candidate",
    reconciled.delivered.candidate,
  ]);
  assert.equal(delivered.delivered?.ok, true, delivered.stderr);
  const accepted = delivered.delivered.receipt.sha;
  assert.notEqual(accepted, result);
  assert.deepEqual(await remoteCommitsSince(trunk.origin, reordered), [
    accepted,
  ]);
  assert.deepEqual(await remoteLists(trunk), {
    taken: [],
    queued: [identityB2, "SEED-A#a"],
  });
});

test("a queued no-change conclusion retains its closure for review until an explicit landing publishes it under the guard", async (t) => {
  const trunk = await materializeRepository(queuedRepositoryWithUnrefinedB2());
  t.after(trunk.cleanup);
  await configureDeveloper(trunk.integration);
  const headsBefore = await remoteHeads(trunk.origin);
  const started = await startQueuedOneShot(trunk, { pushAuthorized: false });
  assert.equal(started.receipt.ok, true, started.stdout);

  const cleanup = await commitQueuedResult(started.workspace, {
    result: false,
  });
  // Stopped for review: remote trunk still lists B queued and untaken while
  // its closure waits in the retained workspace.
  assert.equal(await remoteHeads(trunk.origin), headsBefore);
  assert.deepEqual(await remoteLists(trunk), {
    taken: [],
    queued: ["SEED-A#a", identityB, identityB2],
  });
  assert.equal(await revParse(started.workspace, "HEAD"), cleanup);

  const fixture = await queuedDelivery(trunk, started.workspace);
  const { delivered, stderr } = await deliverQueued(
    fixture,
    started.receipt.startingRevision,
  );
  assert.equal(delivered?.ok, true, stderr);
  assert.deepEqual(await remoteCommitsSince(trunk.origin, trunk.trunkSha), [
    cleanup,
  ]);
  assert.deepEqual(
    await changedPaths(trunk.origin, cleanup),
    [backlogFile, doneCatalog, doneRecordB, seedB, planB].sort(),
  );
  assert.deepEqual((await remoteLists(trunk)).queued, ["SEED-A#a", identityB2]);
});
