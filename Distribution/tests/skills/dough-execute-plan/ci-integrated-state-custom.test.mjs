// Accepted B is published and registered; the project's custom provider never
// runs B and actually executes the counted covered command for descendant C.
// Under the declared integrated-state policy, the installed completion command
// completes B from the custom adapter's own target, check, context and
// current-attempt facts for C. How the adapter's attempts become another
// target, a contradicted rerun or an unattested legacy branch is proved at
// ci-command-attempts.test.mjs; the judge's reasons at the judge tests.
import assert from "node:assert/strict";
import { test } from "node:test";
import { completeThroughCli } from "./execution-increment-managed-delivery-cli-test-fixtures.mjs";
import { checkMailboxWorkerLiveness } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-worker-process.mjs";
import { readWorkerIdentity } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import { createIntegratedStateJourney } from "./ci-integrated-state-journey-test-fixtures.mjs";
import {
  customPolicy,
  customProvider,
} from "./ci-integrated-state-custom-test-fixtures.mjs";

test("declared policy: custom C green with E pending completes accepted B as validated C outside the startup stream", async (t) => {
  const journey = await createIntegratedStateJourney(t, {
    declared: customPolicy,
    provider: customProvider(),
  });
  const b = await journey.publishIncrement();
  const c = await journey.publishIncrement("c.txt");
  const cAttempt = await journey.validate(c);
  const d = await journey.publishIncrement("d.txt");
  await journey.validate(d, { failed: true });
  const e = await journey.publishIncrement("e.txt");
  await journey.holdPending(e);
  // The ordinary startup stream keeps E (unfinished) and D (newest
  // completed), so C's evidence must come from the retained discovery.
  const { targetCommandAttempts, latestCommandAttempts } =
    await journey.installedModule("ci-command-attempts.mjs");
  const { startupCiRuns } = await journey.installedModule("ci-runs.mjs");
  const discovered = targetCommandAttempts(journey.discover().attempts, "main");
  assert.deepEqual(
    startupCiRuns(latestCommandAttempts(discovered)).map(
      ({ headSha }) => headSha,
    ),
    [e, d],
  );

  const directory = await journey.observe(b);
  assert.equal(
    (await journey.afterTwoPolls(directory, b)).integrated?.state,
    "success",
    "B must have integrated-state evidence from C",
  );
  const completion = await completeThroughCli(journey.fixture, directory, b);
  assert.equal(completion.requestedSha, b);
  assert.equal(completion.verdict, "success");
  const evidence = completion.effectiveEvidence;
  assert.equal(evidence.source, "integrated_state");
  assert.equal(evidence.accepted.sha, b);
  assert.equal(evidence.accepted.state, "undiscovered");
  assert.equal(evidence.accepted.checkedBy, undefined, "no invented B run");
  assert.deepEqual(evidence.validated, {
    sha: c,
    branch: "main",
    runId: cAttempt.runId,
    attempt: cAttempt.attemptId,
    url: cAttempt.url,
    check: "project-checks",
    context: "push",
  });
  assert.deepEqual(evidence.policy, customPolicy);
  assert.deepEqual(evidence.ancestry, {
    ancestor: b,
    descendant: c,
    basis: "git merge-base --is-ancestor",
  });
  assert.equal(completion.shutdown.status, "confirmed");
  assert.equal(
    checkMailboxWorkerLiveness(readWorkerIdentity(directory), directory),
    "dead",
  );
  assert.equal(journey.commands.count(b), 0, "B's check never ran");
  assert.equal(journey.commands.count(c), 1);
  assert.equal(journey.commands.count(e), 0, "E is still waiting");
});
