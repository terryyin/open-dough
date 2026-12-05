// Completion of an accepted revision whose push CI started no run for: the
// installed `complete-revision` and completion recovery act on the observer's
// inherited evidence, so success retires the observer, a running source hands
// off as pending, and a failed source is retained and named with its owner.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { completionBudgetMs } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-completion-state.mjs";
import {
  readMailboxEvents,
  readWorkerIdentity,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import { checkMailboxWorkerLiveness } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-worker-process.mjs";
import {
  createExcludedRevisionJourney,
  endSourceRun,
  publishThreeExcludedPushes,
  ran,
  running,
} from "./ci-excluded-revision-test-fixtures.mjs";
import { waitForFailureEvent } from "./execution-increment-managed-delivery-test-fixtures.mjs";
import { lsRemoteSha } from "./publication-test-fixtures.mjs";

const liveness = (directory) =>
  checkMailboxWorkerLiveness(readWorkerIdentity(directory), directory);

// D's receipt answers from A's run while D keeps its own exact gap.
function assertInheritedFromA(receipt, { a, run, d }) {
  const evidence = receipt.effectiveEvidence;
  assert.equal(receipt.requestedSha, d);
  assert.equal(evidence.source, "inherited");
  assert.deepEqual(
    [evidence.inherited.sha, evidence.inherited.runId],
    [a, run],
  );
  assert.equal(evidence.requested.sha, d);
  assert.equal(evidence.requested.state, "undiscovered");
  assert.equal(evidence.requested.checkedBy, undefined);
}

async function assertNoRunOrPushForD(journey, { a, d }) {
  assert.deepEqual(
    journey.observedRuns().map(({ headSha }) => headSha),
    [a],
  );
  assert.equal(await lsRemoteSha(journey.fixture.origin, "refs/heads/main"), d);
}

test("completing D behind three excluded pushes succeeds on A's run and stops the observer, with no run or push for D", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
  const chain = await publishThreeExcludedPushes(journey, ran(journey));
  const directory = await journey.observe(chain.d);
  journey.claim(directory);

  const receipt = await journey.completeRevision(directory, chain.d);

  assert.equal(receipt.verdict, "success");
  assertInheritedFromA(receipt, chain);
  assert.equal(receipt.effectiveEvidence.inherited.outcome, "success");
  assert.equal(receipt.shutdown.status, "confirmed");
  assert.equal(liveness(directory), "dead");
  await assertNoRunOrPushForD(journey, chain);
});

test("one failed read of A's run delays completion of D to the next clean poll: success on A's run, the observer stopped, and no lost-observation event", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
  const chain = await publishThreeExcludedPushes(journey, ran(journey));
  const sourceRoute = `runs/${chain.run}`;
  journey.answer(sourceRoute, {
    head: "HTTP/2.0 503 Unavailable",
    code: 1,
    stderr: "gh: Service Unavailable (HTTP 503)",
  });
  const directory = await journey.observe(chain.d);
  journey.claim(directory);
  await journey.awaitCoverage(
    directory,
    chain.d,
    () => journey.github.asked().some((call) => call.includes(sourceRoute)),
    "the failed read of A's run",
  );

  const completing = journey.completeRevision(directory, chain.d);
  journey.answer(sourceRoute, undefined);
  const receipt = await completing;

  assert.equal(receipt.verdict, "success");
  assertInheritedFromA(receipt, chain);
  assert.equal(receipt.shutdown.status, "confirmed");
  assert.equal(liveness(directory), "dead");
  assert.deepEqual(readMailboxEvents(directory), []);
});

test("a replacement observer resumes the already completed D on A's run, with no run or push for D", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
  const chain = await publishThreeExcludedPushes(journey, ran(journey));
  const directory = await journey.observe(chain.d);
  journey.claim(directory);
  await journey.completeRevision(directory, chain.d);

  const resumed = await journey.recoverCompletion(chain.d);

  assert.notEqual(resumed.observation.directory, directory);
  assert.equal(resumed.receipt.verdict, "success");
  assertInheritedFromA(resumed.receipt, chain);
  assert.equal(resumed.receipt.shutdown.status, "confirmed");
  assert.equal(liveness(resumed.observation.directory), "dead");
  await assertNoRunOrPushForD(journey, chain);
});

test("a running source hands completion of D off as pending, and after the observer is interrupted a replacement completes D on A's result within the original deadline", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
  const chain = await publishThreeExcludedPushes(journey, running);
  const directory = await journey.observe(chain.d);
  journey.claim(directory);
  await journey.inheritedOutcome(directory, chain.d, "pending");
  const { completeRevision } = await journey.installedModule(
    "ci-mailbox-complete.mjs",
  );

  // The foreground bound, shortened: A's fresh progress outlasts it.
  const pending = await completeRevision(directory, chain.d, {
    root: journey.fixture.execution,
    storage: journey.fixture.storage,
    deadlineMs: 200,
  });

  assert.equal(pending.verdict, undefined);
  assert.equal(pending.unresolvedReason, "pending");
  assert.equal(pending.pending.sha, chain.a);
  assert.deepEqual(pending.pending.checkedBy, {
    runId: chain.run,
    attemptId: 1,
  });
  assertInheritedFromA(pending, chain);
  assert.deepEqual(pending.shutdown, {
    status: "retained",
    reason: "pending_completion",
  });
  assert.equal(liveness(directory), "alive");
  const { startedAt, deadline } = pending.handoff;
  assert.equal(deadline, startedAt + completionBudgetMs);

  await journey.fixture.stopObserver(directory);
  await endSourceRun(journey, chain);
  const resumed = await journey.recoverCompletion(chain.d);

  const replacement = resumed.observation.directory;
  assert.notEqual(replacement, directory);
  assert.equal(resumed.receipt.verdict, "success");
  assertInheritedFromA(resumed.receipt, chain);
  assert.equal(resumed.receipt.shutdown.status, "confirmed");
  const handoff = JSON.parse(
    readFileSync(join(replacement, "completion", `${chain.d}.json`), "utf8"),
  );
  assert.deepEqual(
    [handoff.startedAt, handoff.deadline],
    [startedAt, deadline],
  );
});

test("a failed source this execution registered completes D as that owned failure, keeping the observer and the unread failure notification", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
  const chain = await publishThreeExcludedPushes(journey, running);
  const directory = await journey.observe(chain.d);
  await journey.registerPush(directory, chain.a);
  await endSourceRun(journey, chain, true);
  assert.equal((await waitForFailureEvent(directory)).sha, chain.a);

  const receipt = await journey.completeRevision(directory, chain.d);

  assert.equal(receipt.verdict, "failure");
  assertInheritedFromA(receipt, chain);
  assert.equal(receipt.effectiveEvidence.inherited.registered, true);
  assert.deepEqual(receipt.shutdown, { status: "retained" });
  assert.equal(liveness(directory), "alive");
  assert.deepEqual(
    readMailboxEvents(directory).map(({ event }) => [event.type, event.sha]),
    [["CI_FAILURE", chain.a]],
  );
});

test("a failed source another writer owns completes D as that source's failure, keeping the observer and raising no failure notification", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
  const chain = await publishThreeExcludedPushes(journey, ran(journey, true));
  const directory = await journey.observe(chain.d);

  const receipt = await journey.completeRevision(directory, chain.d);

  assert.equal(receipt.verdict, "failure");
  assertInheritedFromA(receipt, chain);
  assert.equal(receipt.effectiveEvidence.inherited.outcome, "failure");
  assert.equal(receipt.effectiveEvidence.inherited.registered, false);
  assert.deepEqual(receipt.shutdown, { status: "retained" });
  assert.equal(receipt.unreadActionableFailures, undefined);
  assert.equal(liveness(directory), "alive");
  assert.deepEqual(readMailboxEvents(directory), []);
});

test("a failed source the ended observer registered stays this execution's own on the replacement observer's receipt for D", async (t) => {
  const journey = await createExcludedRevisionJourney(t);
  const chain = await publishThreeExcludedPushes(journey, running);
  const directory = await journey.observe(chain.d);
  journey.claim(directory);
  await journey.registerPush(directory, chain.a);
  await journey.fixture.stopObserver(directory);
  await endSourceRun(journey, chain, true);

  const resumed = await journey.recoverCompletion(chain.d);

  assert.notEqual(resumed.observation.directory, directory);
  assert.equal(resumed.receipt.verdict, "failure");
  assertInheritedFromA(resumed.receipt, chain);
  assert.equal(resumed.receipt.effectiveEvidence.inherited.registered, true);
});
