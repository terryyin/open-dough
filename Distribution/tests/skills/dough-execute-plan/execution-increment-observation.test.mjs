// Which observer a command uses, over mailboxes with no running worker: a
// Codex command observes only the stream its coordinator retained, a
// coordinator owning several live observers gets a gap, not a choice, and a
// resume names the owned observer behind its gap.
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
import { recoverObservationForResume } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-observation-recovery.mjs";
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

test("a Codex resume without its retained coordinator and directory reports that gap beside its own live stream, naming the inputs and the arming that recover it", () => {
  stream().claimedBy(owner).please();

  const gap = recoverObservationForResume({
    ...target,
    host: "codex",
    root,
    storage,
  });

  assert.equal(gap.state, "unobserved");
  assert.equal(gap.ownership, "unidentified");
  assert.equal(gap.directory, undefined);
  for (const named of [
    /Codex resume registers only on the stream this coordinator retained, and --coordinator and --observer-directory were not supplied/,
    /ci-mailbox\.mjs stream --execution owner\/project main --coordinator <value>/,
    /the next resume registers on it/,
  ])
    assert.match(gap.reason, named);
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

test("a resume whose coordinator owns two live or one ended observer reports that gap with the owned directories, and recovers its one live observer", () => {
  const live = [];
  const owned = (session_id) => {
    const session = { session_id };
    const claimedBy = hostSessionOwner({ host: "claude", session, root });
    return {
      session,
      observer: () => stream().claimedBy(claimedBy),
    };
  };
  const recover = ({ session }) =>
    recoverObservationForResume({
      ...target,
      host: "claude",
      session,
      env: {},
      root,
      storage,
      liveness: (worker, directory) =>
        worker && live.includes(directory) ? "alive" : "unknown",
    });
  const twice = owned("resume-two-live");
  live.push(twice.observer().please(), twice.observer().please());
  const once = owned("resume-ended");
  const ended = once
    .observer()
    .endedWith({ status: "stopped", coverage: { state: "complete" } })
    .please();
  const recovering = owned("resume-live");
  const own = recovering.observer().please();
  live.push(own);

  const ambiguous = recover(twice);
  assert.equal(ambiguous.state, "unobserved");
  assert.equal(ambiguous.ownership, "ambiguous");
  assert.deepEqual(
    ambiguous.directories.toSorted(),
    live.slice(0, 2).toSorted(),
  );
  assert.equal(ambiguous.directory, undefined);
  assert.match(
    ambiguous.reason,
    /owns 2 live observers.*next resume reuses it/,
  );

  const stopped = recover(once);
  assert.equal(stopped.state, "unobserved");
  assert.equal(stopped.ownership, "ended");
  assert.equal(stopped.directory, ended);
  assert.match(
    stopped.reason,
    /this coordinator's observer at .* ended \(stopped\).*resume starts no observer.*next `deliver`.*rerunning/,
  );

  const recovered = recover(recovering);
  assert.equal(recovered.state, "recovered");
  assert.equal(recovered.directory, own);
});
