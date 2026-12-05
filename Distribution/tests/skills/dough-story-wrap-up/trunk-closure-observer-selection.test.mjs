// Which of its coordinator's observers closure selects for the final closure,
// over observer mailboxes with no running worker: each is claimed, live by
// injected liveness or ended with its terminal result, and records what it
// registered and observed through the observer's own writers. Beside any
// ended observers, the coordinator's one live observer is selected; several
// live ones or one that went live after listing are a gap. With none live,
// the ended observers whose records hold a CI verdict for the closure
// decide: the first of them when those verdicts agree, none when they
// differ, and a record without a verdict (nothing yet, or a cancelled
// attempt) neither identifies one nor counts against one. How `finish`
// settles or stops on a selection is proven through the installed command
// in `trunk-closure-owner*.test.mjs`.
import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { hostSessionOwner } from "../../../src/skills/dough-execute-plan/scripts/ci-host-bridge.mjs";
import { observeRevisionCoverage } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-coverage.mjs";
import { registerPushedRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import { closureObservers } from "../../../src/skills/dough-story-wrap-up/scripts/trunk-closure-observer.mjs";

const root = realpathSync(mkdtempSync(join(tmpdir(), "closure-selection-")));
after(() => rmSync(root, { recursive: true, force: true }));

const target = { repo: "owner/project", branch: "main" };
const final = "a".repeat(40);
const ownerOf = (coordinator) =>
  hostSessionOwner({
    host: "cursor",
    session: { conversation_id: coordinator },
    root,
  });

// One coordinator's observers in their own storage, and what closure selects
// among them for the final closure.
function coordinatorObservers(coordinator = "coordinator") {
  const storage = mkdtempSync(join(root, "observers-"));
  const live = new Set();
  const observer = (owner = coordinator) =>
    makeMe.aCiObserverMailbox
      .armedAt({ root, storage })
      .observing(target)
      .claimedBy(ownerOf(owner));
  const observers = (session = { conversation_id: coordinator }) =>
    closureObservers({
      ...target,
      host: "cursor",
      session,
      env: {},
      root,
      storage,
      liveness: (worker, directory) =>
        worker && live.has(directory) ? "alive" : "dead",
    });
  return {
    live: (owner) => {
      const directory = observer(owner).please();
      live.add(directory);
      return directory;
    },
    ended: () =>
      observer()
        .endedWith({ status: "stopped", coverage: { state: "complete" } })
        .please(),
    observers,
    select: () => observers().select(final),
  };
}

// An observer that registered the final closure, then observed attempts of
// it with each `conclusion` in turn, as its worker polled.
async function registered(directory, ...conclusions) {
  registerPushedRevision(directory, final);
  for (const conclusion of conclusions)
    await observeRevisionCoverage(
      directory,
      [
        makeMe.aCiRun
          .with({ headSha: final, conclusion, databaseId: 1, attempt: 1 })
          .please(),
      ],
      target,
    );
  return directory;
}

for (const [record, conclusions] of [
  ["nothing yet", []],
  ["a verdict", ["success"]],
  ["only a cancelled attempt", ["cancelled"]],
])
  test(`closure selects its coordinator's one live observer that has yet to register the final closure beside ended ones that registered it with ${record}`, async () => {
    const coordinator = coordinatorObservers();
    await registered(coordinator.ended(), ...conclusions);
    await registered(coordinator.ended(), ...conclusions);
    const live = coordinator.live();

    assert.equal(coordinator.select().directory, live);
  });

test("closure selects none of its coordinator's several live observers, naming them as ambiguous", async () => {
  const coordinator = coordinatorObservers();
  await registered(coordinator.ended(), "success");
  const live = [coordinator.live(), coordinator.live()];

  const { gap, directory } = coordinator.select();

  assert.equal(directory, undefined);
  assert.equal(gap.ownership, "ambiguous");
  assert.match(gap.reason, /owns 2 live observers of owner\/project main/);
  assert.deepEqual(gap.directories.toSorted(), live.toSorted());
});

test("closure names an observer its coordinator claimed after its observers were listed as one that went live, with the rerun that registers on it", () => {
  const coordinator = coordinatorObservers();
  const listed = coordinator.observers();
  const late = coordinator.live();

  const { gap } = listed.select(final);

  assert.equal(gap.ownership, "live");
  assert.deepEqual(gap.directories, [late]);
  assert.match(
    gap.reason,
    new RegExp(
      `observer at ${late} went live while this finish ran; rerunning this finish registers on it$`,
    ),
  );
});

test("closure without its coordinator's identity selects none and names the missing identity", () => {
  const coordinator = coordinatorObservers();
  coordinator.live();

  const { gap, directory } = coordinator.observers(null).select(final);

  assert.equal(directory, undefined);
  assert.equal(gap.ownership, "unidentified");
  assert.match(gap.reason, /CURSOR_CONVERSATION_ID is unset/);
});

test("closure as a coordinator holding no observer selects none of another coordinator's and names none of them", async () => {
  const coordinator = coordinatorObservers("stranger");
  const sibling = await registered(coordinator.live("sibling"));

  const { gap, directory } = coordinator.select();

  assert.equal(directory, undefined);
  assert.equal(gap.ownership, "missing");
  assert.match(gap.reason, /holds no observer of owner\/project main/);
  assert.doesNotMatch(gap.reason, new RegExp(sibling));
});

// Ended observers in listing order: `null` never registered the final
// closure; otherwise the conclusions its record observed after registering.
const endedRecords = async (records) => {
  const coordinator = coordinatorObservers();
  records.map(() => coordinator.ended());
  const listed = coordinator.observers().directories;
  for (const [index, record] of records.entries())
    if (record) await registered(listed[index], ...record);
  return { listed, selected: coordinator.select() };
};

for (const [name, records, chosen] of [
  ["one whose record holds a verdict", [["success"]], 0],
  [
    "one with a verdict beside one that never registered",
    [null, ["success"]],
    1,
  ],
  [
    "the only one of several whose record holds a verdict",
    [[], ["success"], []],
    1,
  ],
  [
    "the first of several whose verdicts agree",
    [["success"], [], ["success"]],
    0,
  ],
  ["a failure beside a cancelled attempt", [["cancelled"], ["failure"], []], 1],
])
  test(`closure selects, among its coordinator's ended observers, ${name}`, async () => {
    const { listed, selected } = await endedRecords(records);

    assert.equal(selected.directory, listed[chosen]);
  });

for (const [name, records] of [
  ["one whose record holds nothing yet", [[]]],
  ["one whose record holds only a cancelled attempt", [["cancelled"]]],
  [
    "one whose failure a later cancelled attempt replaced",
    [["failure", "cancelled"]],
  ],
  ["one with no verdict beside one that never registered", [null, []]],
  [
    "several whose records hold only cancelled attempts",
    [["cancelled"], ["cancelled"]],
  ],
  ["several whose verdicts differ", [["success"], ["success"], ["failure"]]],
])
  test(`closure selects none of its coordinator's ended observers, naming those that registered the final closure, for ${name}`, async () => {
    const { listed, selected } = await endedRecords(records);

    assert.equal(selected.directory, undefined);
    assert.equal(selected.gap.ownership, "ended");
    assert.deepEqual(
      selected.gap.directories.toSorted(),
      records
        .flatMap((record, index) => (record ? [listed[index]] : []))
        .toSorted(),
    );
  });
