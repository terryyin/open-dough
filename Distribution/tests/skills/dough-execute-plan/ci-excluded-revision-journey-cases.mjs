// A story target whose planning-only pushes GitHub starts no run for: the
// installed observer follows them to the revision that actually ran, and the
// installed read-only wait answers for the requested revision from it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkMailboxWorkerLiveness } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-worker-process.mjs";
import {
  readMailboxEvents,
  readWorkerIdentity,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import { freshPendingRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import { discoveryAdvisoryEmitted } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-coverage.mjs";
import { createExcludedRevisionJourney } from "./ci-excluded-revision-test-fixtures.mjs";
import { policy } from "./ci-integrated-state-journey-test-fixtures.mjs";

const runUrl = (id) => `https://github.test/owner/repo/actions/runs/${id}`;

// A ran; B, another writer's C and D each published only planning records.
async function publishThreeExcludedPushes(journey, sourceRun) {
  const a = await journey.publishWorkflow();
  const run = journey.recordRun(a, await sourceRun(a));
  const b = await journey.publishPlanning("b");
  const c = await journey.publishPlanningFromAnotherWriter("c");
  const d = await journey.publishPlanning("d");
  return { a, run, b, c, d };
}
const ran = (journey, failed) => async (sha) => ({
  state: "completed",
  executed: await journey.runCovered(sha, failed),
});
const running = async () => ({ state: "in_progress" });

for (const [name, declared] of [
  ["with integrated-state completion declared", policy],
  ["without integrated-state completion", undefined],
])
  test(`three excluded pushes after green A answer for D from A's run ${name}`, async (t) => {
    const journey = await createExcludedRevisionJourney(t, { declared });
    const { a, run, b, c, d } = await publishThreeExcludedPushes(
      journey,
      ran(journey),
    );
    const directory = await journey.observe(d);

    const receipt = await journey.awaitRevision(directory, d);
    assert.equal(receipt.requestedSha, d);
    assert.equal(receipt.verdict, "success");
    const evidence = receipt.effectiveEvidence;
    assert.equal(evidence.source, "inherited");
    assert.deepEqual(evidence.inherited, {
      sha: a,
      branch: "main",
      check: "ci.yml",
      event: "push",
      runId: run,
      attempt: 1,
      url: runUrl(run),
      outcome: "success",
    });
    // D's own exact gap stays: no run was invented for it.
    assert.equal(evidence.requested.sha, d);
    assert.equal(evidence.requested.state, "undiscovered");
    assert.equal(evidence.requested.checkedBy, undefined);
    assert.deepEqual(
      evidence.exclusion.edges.map(({ sha, parent, paths }) => ({
        sha,
        parent,
        paths,
      })),
      [
        { sha: d, parent: c, paths: [".planning/d.md"] },
        { sha: c, parent: b, paths: [".planning/c.md"] },
        { sha: b, parent: a, paths: [".planning/b.md"] },
      ],
    );
    assert.equal(
      checkMailboxWorkerLiveness(readWorkerIdentity(directory), directory),
      "alive",
    );
    assert.equal(discoveryAdvisoryEmitted(directory), false);
    assert.deepEqual(
      journey.observedRuns().map(({ headSha }) => headSha),
      [a],
    );
  });

test("a running source is followed to its failure without notifying its unregistered owner", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
  const { a, run, d } = await publishThreeExcludedPushes(journey, running);
  const directory = await journey.observe(d);
  await journey.inheritedOutcome(directory, d, "pending");
  const progress = freshPendingRevision(journey.coverage(directory, d));
  assert.equal(progress.sha, a);
  assert.deepEqual(progress.checkedBy, { runId: run, attemptId: 1 });

  journey.recordRun(a, { ...(await ran(journey, true)(a)), id: run });
  const receipt = await journey.awaitRevision(directory, d);
  assert.equal(receipt.verdict, "failure");
  assert.equal(receipt.effectiveEvidence.inherited.sha, a);
  assert.equal(receipt.effectiveEvidence.inherited.runId, run);
  assert.deepEqual(readMailboxEvents(directory), []);
});

test("a rerun of the green source replaces the inherited result with the current attempt", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
  const { a, run, d } = await publishThreeExcludedPushes(journey, ran(journey));
  const directory = await journey.observe(d);
  await journey.inheritedOutcome(directory, d, "success");

  journey.recordRun(a, { state: "in_progress", attempt: 2, id: run });
  await journey.inheritedOutcome(directory, d, "pending", 2);
  const { recordedVerdict } = await journey.installedModule(
    "ci-mailbox-await.mjs",
  );
  assert.equal(recordedVerdict(directory, d), undefined);

  journey.recordRun(a, {
    ...(await ran(journey, true)(a)),
    attempt: 2,
    id: run,
  });
  const receipt = await journey.awaitRevision(directory, d);
  assert.equal(receipt.verdict, "failure");
  assert.equal(receipt.effectiveEvidence.inherited.attempt, 2);
});

test("a late exact failure at the requested revision wins over the inherited green", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
  const { d } = await publishThreeExcludedPushes(journey, ran(journey));
  const directory = await journey.observe(d);
  await journey.inheritedOutcome(directory, d, "success");

  const exact = journey.recordRun(d, await ran(journey, true)(d));
  await journey.awaitCoverage(
    directory,
    d,
    ({ state }) => state === "failure",
    "D's own failed attempt",
  );
  const receipt = await journey.awaitRevision(directory, d);
  assert.equal(receipt.verdict, "failure");
  assert.equal(receipt.effectiveEvidence.source, "exact");
  assert.equal(receipt.effectiveEvidence.revision.checkedBy.runId, exact);
});

test("a later validated descendant still completes a revision behind a failed source", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
  const { d } = await publishThreeExcludedPushes(journey, ran(journey, true));
  const e = await journey.publish({ "e.txt": "e" });
  const eRun = journey.recordRun(e, await ran(journey)(e));
  const directory = await journey.observe(d);

  await journey.awaitCoverage(
    directory,
    d,
    ({ integrated }) => integrated?.state === "success",
    "E validating D",
  );
  const awaited = await journey.awaitRevision(directory, d);
  assert.equal(awaited.verdict, "success");
  assert.equal(awaited.effectiveEvidence.source, "integrated_state");
  assert.equal(awaited.effectiveEvidence.validated.sha, e);
  assert.equal(awaited.effectiveEvidence.validated.runId, eRun);
});
