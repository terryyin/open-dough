// Which published histories prove a revision excluded from CI, and what the
// observer records when they do, polled directly over real local Git with
// provider facts only.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  discoveryDelayBoundMs,
  withdrawPollEvidence,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-coverage.mjs";
import { listRegisteredRevisions } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import {
  createPolledHistory,
  currentFacts,
} from "./ci-excluded-revision-polled-history-fixtures.mjs";
import {
  workflowIgnoring,
  workflowPath,
} from "./ci-excluded-revision-test-fixtures.mjs";

// Each history ends in a tip with no run of its own, after a green pushed
// basis; none proves the tip excluded.
const unproven = {
  "a commit mixing product code with an ignored path": (history) =>
    history.commit({ "src.txt": "2", ".planning/note.md": "note" }),
  "a multi-commit push whose last edge is planning-only": async (history) => {
    await history.commit({ "src.txt": "2" });
    return history.planning("note");
  },
  "an intervening covered edit then its revert": async (history) => {
    await history.commit({ "src.txt": "2" });
    await history.commit({ "src.txt": "1" });
    return history.planning("note");
  },
  "a workflow change inside an ignored path": async (history) => {
    await history.commit({
      [workflowPath]: workflowIgnoring(".planning/**", ".github/**", "docs/**"),
    });
    return history.commit({
      [workflowPath]: workflowIgnoring(".planning/**", ".github/**"),
    });
  },
};
for (const [name, publish] of Object.entries(unproven))
  test(`${name} inherits no earlier green while its own run is undiscovered`, async (t) => {
    const history = await createPolledHistory(t);
    const tip = await publish(history);
    history.register(tip);
    await history.poll({ listed: [history.pushedRun] });
    assert.equal(history.record(tip).inherited, undefined);
    const { evidence, outcome } = history.effective(tip);
    assert.equal(evidence.source, "exact");
    assert.equal(outcome, undefined, "the wait for the tip's own run goes on");
  });

// A planning-only tip directly after the green pushed basis: only the named
// fact is missing.
const inapplicable = {
  "a workflow outside the supported push policy": {
    workflow: "name: CI\non: [push]\n",
  },
  "a numeric workflow selector": {
    pushExclusionPolicy: { check: "7001", context: "push" },
  },
  "an adapter with no skip evidence": { pushExclusionPolicy: undefined },
  "an unreadable run listing": {
    discoverIntegratedCandidates: async () => {
      throw new Error("HTTP 502");
    },
  },
  "a history this checkout cannot read": { repoDir: "/nonexistent/checkout" },
  "a basis with no listed push run on the target": { listedBranch: "other" },
};
for (const [name, { workflow, listedBranch, ...poll }] of Object.entries(
  inapplicable,
))
  test(`${name} leaves an unproven skip on its exact path`, async (t) => {
    const history = await createPolledHistory(t, workflow);
    const tip = await history.registeredPlanning("note");
    const listed = [
      { ...history.pushedRun, headBranch: listedBranch ?? "main" },
    ];
    await history.poll({ listed, ...poll });
    assert.deepEqual(
      { ...history.record(tip), registeredAt: undefined },
      { sha: tip, state: "undiscovered", registeredAt: undefined },
    );
  });

test("a failed read of a proven skip's source is reported to the poll, which still publishes every record and leaves the skip without inherited evidence", async (t) => {
  const history = await createPolledHistory(t);
  const tip = await history.registeredPlanning("note");
  history.register(history.pushed);
  const readFailure = new Error("HTTP 502");

  await assert.rejects(
    history.poll({
      listed: [history.pushedRun],
      current: async () => {
        throw readFailure;
      },
    }),
    (failure) => failure.cause === readFailure,
  );

  assert.equal(history.record(history.pushed).registeredAt, 1_000);
  assert.equal(history.record(tip).registeredAt, 1_000);
  assert.equal(history.record(tip).inherited, undefined);
  const { evidence, outcome } = history.effective(tip);
  assert.equal(evidence.source, "exact");
  assert.equal(outcome, undefined, "the wait for a readable source goes on");
});

for (const [name, facts, detail] of [
  ["another target", { headBranch: "release" }, "different_target"],
  ["another workflow", { check: "release.yml" }, "context_incompatible"],
])
  test(`a source whose current attempt ran for ${name} is unavailable`, async (t) => {
    const history = await createPolledHistory(t);
    const tip = await history.registeredPlanning("note");
    await history.poll({
      listed: [history.pushedRun],
      current: async (listed) => ({ ...listed, ...currentFacts, ...facts }),
    });
    assert.equal(history.record(tip).inherited.gap.detail, detail);
    assert.equal(history.effective(tip).outcome.verdict, undefined);
  });

test("an established skip raises no missing-build advisory, an unproven one still does", async (t) => {
  const history = await createPolledHistory(t);
  await history.registeredPlanning("skipped");
  const listed = [history.pushedRun];
  await history.poll({ listed, at: 1_000 });
  const overdue = 1_001 + discoveryDelayBoundMs;
  assert.deepEqual(await history.poll({ listed, at: overdue }), []);

  const covered = await history.commit({ "src.txt": "2" });
  history.register(covered);
  await history.poll({ listed, at: overdue });
  const events = await history.poll({ listed, at: overdue * 2 });
  assert.deepEqual(
    events.map(({ type, revisions }) => ({ type, revisions })),
    [{ type: "CI_DISCOVERY_DELAYED", revisions: [covered] }],
  );
});

test("a record predating inherited evidence keeps its exact coverage and registration", async (t) => {
  const history = await createPolledHistory(t);
  const older = await history.planning("older");
  const tip = await history.planning("tip");
  // Registration writes the earlier record shape: SHA and exact state only.
  history.register(older);
  history.register(tip);
  await history.poll({ listed: [history.pushedRun] });
  assert.deepEqual(
    listRegisteredRevisions(history.directory),
    [older, tip].sort(),
  );
  for (const sha of [older, tip]) {
    const { inherited, ...exact } = history.record(sha);
    assert.deepEqual(exact, {
      sha,
      state: "undiscovered",
      registeredAt: 1_000,
    });
    assert.equal(inherited.source.sha, history.pushed);
  }
});

test("a failed discovery withdraws the inherited verdict until a poll observes the source again", async (t) => {
  const history = await createPolledHistory(t);
  const tip = await history.registeredPlanning("note");
  const listed = [history.pushedRun];
  await history.poll({ listed });
  assert.equal(history.effective(tip).outcome.verdict, "success");

  withdrawPollEvidence(history.directory, new Error("HTTP 502"));
  assert.equal(history.effective(tip).outcome, undefined);
  assert.equal(history.effective(tip).evidence.source, "exact");

  await history.poll({ listed });
  assert.equal(history.effective(tip).outcome.verdict, "success");
});
