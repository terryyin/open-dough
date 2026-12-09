// The limits of a proven interval and of its source attempt: what a cancelled
// or contradicted source yields, and where a merge or the edge bound ends the
// proof. Polled directly over real local Git with provider facts only.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createPolledHistory,
  currentFacts,
} from "./ci-excluded-revision-polled-history-fixtures.mjs";
import { git } from "./publication-test-fixtures.mjs";

test("a cancelled source attempt leaves the requested revision unresolved as incomplete, naming that source", async (t) => {
  const history = await createPolledHistory(t);
  const tip = await history.registeredPlanning("note");
  await history.poll({
    listed: [{ ...history.pushedRun, conclusion: "cancelled" }],
  });
  const { evidence, outcome } = history.effective(tip);
  assert.deepEqual(outcome, { unresolvedReason: "incomplete" });
  assert.equal(evidence.inherited.sha, history.pushed);
  assert.equal(evidence.inherited.runId, history.pushedRun.databaseId);
});

test("a contradicted current-attempt read is a source gap for that poll and is recomputed on the next clean poll", async (t) => {
  const history = await createPolledHistory(t);
  const tip = await history.registeredPlanning("note");
  const listed = [history.pushedRun];
  await history.poll({
    listed,
    current: async (run) => ({ ...run, ...currentFacts, contradicted: true }),
  });
  const contradicted = history.effective(tip);
  assert.equal(contradicted.evidence.gap.reason, "source_unavailable");
  assert.equal(
    contradicted.outcome.unresolvedReason,
    "inherited_source_unavailable",
  );

  await history.poll({ listed });
  const clean = history.effective(tip);
  assert.equal(clean.outcome.verdict, "success");
  assert.equal(clean.evidence.gap, undefined);
});

test("a merge edge inside the interval leaves the skip unproven on its exact path", async (t) => {
  const history = await createPolledHistory(t);
  await git(history.repoDir, "checkout", "-q", "-b", "side");
  await history.planning("side");
  await git(history.repoDir, "checkout", "-q", "main");
  await history.planning("main");
  await git(history.repoDir, "merge", "-q", "--no-ff", "-m", "merge", "side");
  const tip = await history.planning("tip");
  history.register(tip);
  await history.poll({ listed: [history.pushedRun] });
  assert.equal(history.record(tip).inherited, undefined);
  assert.equal(history.effective(tip).evidence.source, "exact");
  assert.equal(history.effective(tip).outcome, undefined);
});

test("an interval one edge longer than the bound is unproven while the bounded one behind it inherits", async (t) => {
  const history = await createPolledHistory(t);
  const chain = [];
  for (let edge = 1; edge <= 51; edge += 1)
    chain.push(await history.planning(`edge-${edge}`));
  const [bounded, beyond] = chain.slice(-2);
  history.register(bounded);
  history.register(beyond);
  await history.poll({ listed: [history.pushedRun] });
  assert.equal(history.record(bounded).inherited.exclusion.edges.length, 50);
  assert.equal(history.record(beyond).inherited, undefined);
  assert.equal(history.effective(beyond).evidence.source, "exact");
  assert.equal(history.effective(beyond).outcome, undefined);
});
