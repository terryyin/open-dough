// A story target whose planning-only pushes GitHub starts no run for: the
// installed observer follows them to the revision that actually ran, and the
// installed read-only wait answers for the requested revision from it. How the
// verdict changes as a rerun, an exact run or a validated descendant appears is
// proven over polled history (ci-excluded-revision-poll-cases.mjs).
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkMailboxWorkerLiveness } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-worker-process.mjs";
import {
  readMailboxEvents,
  readWorkerIdentity,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import { freshPendingRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import { discoveryAdvisoryEmitted } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-coverage.mjs";
import {
  createExcludedRevisionJourney,
  endSourceRun,
  publishExcludedPush,
  publishThreeExcludedPushes,
  ran,
  running,
} from "./ci-excluded-revision-test-fixtures.mjs";

const runUrl = (id) => `https://github.test/owner/repo/actions/runs/${id}`;

test("three excluded pushes after green A answer for D from A's run", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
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
    registered: false,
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
  const chain = await publishExcludedPush(journey, running);
  const { a, run, d } = chain;
  const directory = await journey.observe(d);
  await journey.inheritedOutcome(directory, d, "pending");
  const progress = freshPendingRevision(journey.coverage(directory, d));
  assert.equal(progress.sha, a);
  assert.deepEqual(progress.checkedBy, { runId: run, attemptId: 1 });

  await endSourceRun(journey, chain, true);
  const receipt = await journey.awaitRevision(directory, d);
  assert.equal(receipt.verdict, "failure");
  assert.equal(receipt.effectiveEvidence.inherited.sha, a);
  assert.equal(receipt.effectiveEvidence.inherited.runId, run);
  assert.deepEqual(readMailboxEvents(directory), []);
});
