// Accepted B is published and registered; GitHub replaces its waiting run
// with C's, which actually executes the covered command. Under the declared
// integrated-state policy the installed completion command completes B from
// C's current evidence, naming both. Every reason C cannot validate B is
// proved at the judge (ci-integrated-state-judge*.test.mjs) and the GitHub
// current-attempt read (ci-github-current-attempt.test.mjs).
import assert from "node:assert/strict";
import { test } from "node:test";
import { git } from "./publication-test-fixtures.mjs";
import { checkMailboxWorkerLiveness } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-worker-process.mjs";
import { readWorkerIdentity } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-store.mjs";
import { completeThroughCli } from "./execution-increment-managed-delivery-cli-test-fixtures.mjs";
import {
  createIntegratedStateJourney,
  policy,
  publishReplacedBAndValidatedC,
} from "./ci-integrated-state-journey-test-fixtures.mjs";

test("declared policy: unregistered C green with E running completes accepted B as validated C, then shuts down", async (t) => {
  const journey = await createIntegratedStateJourney(t);
  const { b, c, cRun, d, e } = await publishReplacedBAndValidatedC(journey);
  const directory = await journey.observe(b);
  // Each poll judges B before the next poll lists runs again.
  assert.equal(
    (await journey.afterTwoPolls(directory, b)).integrated?.state,
    "success",
    "B must have integrated-state evidence from C",
  );
  // The ordinary startup stream omits C (D is the newest completed run); the
  // evidence came from the bounded candidate lookup and C's current attempt.
  const { startupCiRuns } = await journey.installedModule("ci-runs.mjs");
  assert.deepEqual(
    startupCiRuns(journey.observedRuns()).map(({ headSha }) => headSha),
    [e, d],
  );
  const asked = journey.github.asked();
  assert.ok(
    asked.some((call) =>
      call.endsWith("runs?branch=main&event=push&per_page=100&page=1"),
    ),
  );
  assert.deepEqual(
    asked.filter(
      (call) => call.includes("/runs?") && !call.includes("runs?branch=main&"),
    ),
    [],
    "candidate lookup must list only the target branch's history",
  );
  assert.ok(asked.some((call) => call.endsWith(`actions/runs/${cRun}`)));
  assert.ok(
    asked.some((call) => call.includes(`actions/runs/${cRun}/attempts/1/jobs`)),
  );
  const { recordedVerdict } = await journey.installedModule(
    "ci-mailbox-await.mjs",
  );
  assert.equal(recordedVerdict(directory, b), "success");

  const completion = await completeThroughCli(journey.fixture, directory, b);
  assert.equal(completion.requestedSha, b);
  assert.equal(completion.verdict, "success");
  assert.deepEqual(completion.target, { repo: "owner/repo", branch: "main" });
  const evidence = completion.effectiveEvidence;
  assert.equal(evidence.source, "integrated_state");
  assert.equal(evidence.accepted.sha, b);
  assert.equal(evidence.accepted.state, "undiscovered");
  assert.equal(evidence.accepted.checkedBy, undefined, "no invented B run");
  assert.deepEqual(evidence.validated, {
    sha: c,
    branch: "main",
    runId: cRun,
    attempt: 1,
    url: `https://github.test/owner/repo/actions/runs/${cRun}`,
    check: "ci.yml",
    context: "push",
    jobs: [
      {
        name: "covered",
        jobId: cRun * 10 + 1,
        conclusion: "success",
        url: `https://github.test/owner/repo/actions/runs/${cRun}/job/${cRun * 10 + 1}`,
      },
    ],
  });
  assert.deepEqual(evidence.policy, policy);
  assert.deepEqual(evidence.ancestry, {
    ancestor: b,
    descendant: c,
    basis: "git merge-base --is-ancestor",
  });
  await git(journey.fixture.execution, "merge-base", "--is-ancestor", b, c);
  assert.equal(completion.shutdown.status, "confirmed");
  assert.equal(completion.shutdown.terminal.coverage.unproved, undefined);
  assert.equal(
    checkMailboxWorkerLiveness(readWorkerIdentity(directory), directory),
    "dead",
  );
  assert.equal(journey.commands.count(b), 0, "B's check never ran");
  assert.equal(journey.commands.count(c), 1);
});
