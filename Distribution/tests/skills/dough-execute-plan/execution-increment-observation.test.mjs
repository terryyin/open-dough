// Which observer a command uses, over mailboxes with no running worker: a
// Codex command observes only the stream its coordinator retained, and a
// coordinator owning several live observers gets a gap, not a choice.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { hostSessionOwner } from "../../../src/skills/dough-execute-plan/scripts/ci-host-bridge.mjs";
import { codexStreamOwner } from "../../../src/skills/dough-execute-plan/scripts/ci-observer-owner.mjs";
import {
  establishObservation,
  retainedStreamObservation,
} from "../../../src/skills/dough-execute-plan/scripts/execution-increment-observation.mjs";
import { makeMe } from "../../support/makeMe.mjs";

const root = mkdtempSync(join(tmpdir(), "execution-increment-observation-"));
after(() => rmSync(root, { recursive: true, force: true }));

const storage = join(root, "observers");
const target = { repo: "owner/project", branch: "main" };
const coordinator = "publisher";
const owner = codexStreamOwner({ root, coordinator });
const stream = () =>
  makeMe.aCiObserverMailbox.armedAt({ root, storage }).observing(target);
const observe = (observerDirectory) =>
  retainedStreamObservation({
    ...target,
    coordinator,
    observerDirectory,
    root,
    storage,
  });

test("a Codex delivery whose retained directory is not its coordinator's live stream of the target reports that gap and the arming that recovers it", () => {
  const sibling = stream()
    .claimedBy(codexStreamOwner({ root, coordinator: "sibling" }))
    .please();
  const otherTarget = stream()
    .observing({ branch: "release" })
    .claimedBy(owner)
    .please();
  const legacy = stream().please();
  const detached = stream().claimedBy(owner).detached().please();
  const ended = stream()
    .claimedBy(owner)
    .endedWith({ status: "stopped", coverage: { state: "complete" } })
    .please();

  for (const [directory, ownership, reason] of [
    [sibling, "foreign", /belongs to another coordinator/],
    [otherTarget, "wrong-target", /observes owner\/project release/],
    [legacy, "unclaimed", /armed without --coordinator/],
    [detached, "detached", /is not a yielded stream/],
    [join(storage, "watch-absent"), "missing", /is not a CI observer/],
    [ended, "ended", /this coordinator's stream at .* ended \(stopped\)/],
  ]) {
    const observation = observe(directory);
    assert.equal(observation.state, "unobserved", ownership);
    assert.equal(observation.pendingCi, "unobserved");
    assert.equal(observation.ownership, ownership);
    for (const pattern of [
      reason,
      /--observer-directory/,
      /ci-mailbox\.mjs stream --execution owner\/project main --coordinator <value>/,
      /ci-notify-codex\.md/,
    ])
      assert.match(observation.reason, pattern);
    // Only this coordinator's own stream carries a directory.
    assert.equal(
      observation.directory,
      ownership === "ended" ? ended : undefined,
    );
  }
});

test("a coordinator owning two live observers of its target gets an ambiguous gap naming both, and no observer is chosen or started", async () => {
  const session = { session_id: "publisher-coordinator" };
  const claimed = () =>
    stream()
      .claimedBy(hostSessionOwner({ host: "claude", session, root }))
      .please();
  const live = [claimed(), claimed()];

  const { observation, startReceipt } = await establishObservation({
    ...target,
    host: "claude",
    session,
    env: {},
    root,
    storage,
    liveness: (worker, directory) =>
      worker && live.includes(directory) ? "alive" : "unknown",
  });

  assert.equal(observation.state, "unobserved");
  assert.equal(observation.pendingCi, "unobserved");
  assert.equal(observation.ownership, "ambiguous");
  assert.deepEqual(observation.directories.toSorted(), live.toSorted());
  assert.equal(observation.directory, undefined);
  for (const directory of live)
    assert.match(observation.reason, new RegExp(directory));
  assert.equal(startReceipt, null);
});
