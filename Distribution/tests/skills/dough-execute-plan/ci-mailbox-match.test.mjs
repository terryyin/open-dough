// Selecting a coordinator's CI observer among mailboxes: its owner claim
// filters candidates before liveness, which each case states directly.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import {
  classifyOwnedObservation,
  classifyRetainedStream,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-match.mjs";
import { makeMe } from "../../support/makeMe.mjs";

const scratch = mkdtempSync(join(tmpdir(), "ci-mailbox-match-"));
after(() => rmSync(scratch, { recursive: true, force: true }));

const owner = "coordinator";
const target = { repo: "owner/project", branch: "main" };
let checkouts = 0;
// A fresh checkout and observer storage per case.
function aCheckout() {
  const root = join(scratch, `checkout-${++checkouts}`);
  mkdirSync(root);
  return { root, storage: join(root, "observers") };
}
// Liveness that runs the recorded workers of exactly these observers.
const aliveOnly =
  (...directories) =>
  (worker, directory) =>
    worker && directories.includes(directory) ? "alive" : "unknown";
const ownedIn = (location, liveness = aliveOnly()) =>
  classifyOwnedObservation({ ...target, owner, ...location, liveness });
const observer = (location) =>
  makeMe.aCiObserverMailbox.armedAt(location).observing(target);

test("an owner with no claimed observer has none, whatever else observes the target", () => {
  const location = aCheckout();
  const unclaimed = observer(location).please();

  assert.deepEqual(ownedIn(location, aliveOnly(unclaimed)), {
    kind: "missing",
  });
});

test("the one live claimed observer is the owner's", () => {
  const location = aCheckout();
  const live = observer(location).claimedBy(owner).please();

  assert.deepEqual(ownedIn(location, aliveOnly(live)), {
    kind: "live",
    directory: live,
  });
});

test("two live claimed observers are ambiguous", () => {
  const location = aCheckout();
  const first = observer(location).claimedBy(owner).please();
  const second = observer(location).claimedBy(owner).please();

  const observed = ownedIn(location, aliveOnly(first, second));

  assert.equal(observed.kind, "ambiguous");
  assert.deepEqual(observed.directories.toSorted(), [first, second].sort());
});

test("a claimed observer that ended reports its terminal", () => {
  const location = aCheckout();
  const terminal = { status: "stopped", coverage: { state: "complete" } };
  const ended = observer(location)
    .claimedBy(owner)
    .endedWith(terminal)
    .please();

  assert.deepEqual(ownedIn(location), {
    kind: "ended",
    directory: ended,
    terminal,
  });
});

test("a claimed observer whose worker was lost reports the loss", () => {
  const location = aCheckout();
  const loss = { status: "stopped", coverage: { state: "lost" } };
  const lost = observer(location).claimedBy(owner).endedWith(loss).please();

  assert.deepEqual(ownedIn(location), {
    kind: "lost",
    directory: lost,
    terminal: loss,
  });
});

test("a claimed observer neither live nor ended is unavailable", () => {
  const location = aCheckout();
  const quiet = observer(location).claimedBy(owner).please();

  assert.deepEqual(ownedIn(location), {
    kind: "unavailable",
    directories: [quiet],
  });
});

test("live foreign and unclaimed observers never stand in for the owner's", () => {
  const location = aCheckout();
  const own = observer(location)
    .claimedBy(owner)
    .endedWith({ status: "stopped" })
    .please();
  const foreign = observer(location).claimedBy("another").please();
  const unclaimed = observer(location).please();

  const observed = ownedIn(location, aliveOnly(foreign, unclaimed));

  assert.deepEqual([observed.kind, observed.directory], ["ended", own]);
});

test("an owner's observer of another target never matches", () => {
  const location = aCheckout();
  const elsewhere = observer(location)
    .observing({ branch: "release" })
    .claimedBy(owner)
    .please();

  assert.deepEqual(ownedIn(location, aliveOnly(elsewhere)), {
    kind: "missing",
  });
});

const retainedIn = (location, directory, liveness = aliveOnly(directory)) =>
  classifyRetainedStream({
    ...target,
    owner,
    directory,
    ...location,
    liveness,
  }).kind;

test("a retained stream classifies by mailbox, target, worker, and claim before liveness", () => {
  const location = aCheckout();
  const claimed = () => observer(location).claimedBy(owner);

  assert.deepEqual(
    {
      missing: retainedIn(location, join(location.storage, "watch-gone")),
      otherCheckout: retainedIn(
        location,
        observer(aCheckout()).claimedBy(owner).please(),
      ),
      wrongTarget: retainedIn(
        location,
        claimed().observing({ repo: "owner/other" }).please(),
      ),
      detached: retainedIn(location, claimed().detached().please()),
      unclaimed: retainedIn(location, observer(location).please()),
      foreign: retainedIn(
        location,
        observer(location).claimedBy("another").please(),
      ),
      live: retainedIn(location, claimed().please()),
    },
    {
      missing: "missing",
      otherCheckout: "foreign",
      wrongTarget: "wrong-target",
      detached: "detached",
      unclaimed: "unclaimed",
      foreign: "foreign",
      live: "live",
    },
  );
});
