import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { awaitRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-await.mjs";
import { runMailboxWorker } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-operations.mjs";
import { requestMailboxStop } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-complete.mjs";
import { createMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs";
import {
  readMailboxEvents,
  readRevisionCoverage,
  registerPushedRevision,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import {
  acceptedWorkflow,
  workflowPath,
} from "./ci-path-applicability-test-fixtures.mjs";
import { controllableSleep } from "./ci-observer-poll-sleep-test-fixtures.mjs";
import { watchCiExecution } from "../../../src/skills/dough-execute-plan/scripts/watch-ci-execution.mjs";
import {
  deferWorkerStop,
  fixtureTeardown,
} from "./fixture-teardown-test-fixtures.mjs";
import { githubApi } from "./github-actions-api-test-fixtures.mjs";
import { run } from "./watch-ci-test-fixtures.mjs";

test("docs-only revisions stay undiscovered while their unregistered parents succeed or fail, until their own exact attempt decides them", async (t) => {
  const storage = mkdtempSync(join(tmpdir(), "ci-await-missing-exact-"));
  const {
    integration: repo,
    fixture,
    revisions: {
      successfulAncestor,
      ignoredSuccess,
      failedAncestor,
      ignoredFailure,
    },
  } = await materializeRepository(
    makeMe.aRepository
      .withRevision("successfulAncestor", {
        backlog: null,
        files: {
          "application.js": "console.log('A');\n",
          [workflowPath]: acceptedWorkflow,
        },
      })
      .withRevision("ignoredSuccess", {
        files: { ".planning/ignored-success.md": "B1\n" },
      })
      .withRevision("failedAncestor", {
        files: { "application.js": "console.log('A2');\n" },
      })
      .withRevision("ignoredFailure", {
        files: { ".planning/ignored-failure.md": "B2\n" },
      })
      .please(),
  );
  const teardown = fixtureTeardown(storage, fixture);
  t.after(teardown.cleanup);
  const unrelated = "f".repeat(40);
  const directory = createMailbox(
    {
      mode: "execution",
      repo: "owner/project",
      branch: "feature/await",
      maxDurationMs: 60_000,
    },
    { root: repo, storage },
  );
  registerPushedRevision(directory, ignoredSuccess);
  registerPushedRevision(directory, ignoredFailure);
  registerPushedRevision(directory, unrelated);
  const attempts = new Map([
    [
      successfulAncestor,
      { status: "in_progress", conclusion: null, databaseId: 71 },
    ],
    [
      failedAncestor,
      { status: "in_progress", conclusion: null, databaseId: 72 },
    ],
    [unrelated, { status: "completed", conclusion: "success", databaseId: 73 }],
  ]);
  const gh = githubApi((request) => {
    if (request.kind === "runs")
      return [...attempts].map(([headSha, attempt]) =>
        run({
          headSha,
          headBranch: "feature/await",
          workflowName: "CI",
          event: "push",
          attempt: 1,
          ...attempt,
        }),
      );
    if (request.kind === "jobs") return { jobs: [] };
    throw new Error(`Unexpected gh call: ${JSON.stringify(request)}`);
  });
  const polls = controllableSleep();
  const worker = runMailboxWorker(directory, {
    root: repo,
    storage,
    observe: (request) =>
      watchCiExecution({ ...request, gh, sleep: polls.sleep }),
  });
  deferWorkerStop(teardown, worker, () =>
    requestMailboxStop(directory, { root: repo, storage }),
  );
  const poll = polls.of(worker, () => readMailboxEvents(directory));
  await poll.reached();
  const ownStates = () =>
    [ignoredSuccess, ignoredFailure].map(
      (revision) =>
        readRevisionCoverage(directory).find(({ sha }) => sha === revision)
          .state,
    );
  assert.deepEqual(ownStates(), ["undiscovered", "undiscovered"]);
  attempts.set(successfulAncestor, {
    status: "completed",
    conclusion: "success",
    databaseId: 71,
  });
  attempts.set(failedAncestor, {
    status: "completed",
    conclusion: "failure",
    databaseId: 72,
  });
  await poll.advance();
  assert.deepEqual(ownStates(), ["undiscovered", "undiscovered"]);

  attempts.set(ignoredSuccess, {
    status: "completed",
    conclusion: "failure",
    databaseId: 74,
  });
  await poll.advance();
  assert.equal(
    readRevisionCoverage(directory).find(({ sha }) => sha === ignoredSuccess)
      ?.state,
    "failure",
    "exact ignored revision attempt",
  );
  const exact = await awaitRevision(directory, ignoredSuccess, {
    root: repo,
    storage,
    workerLiveness: () => "alive",
  });
  assert.equal(exact.verdict, "failure");
  assert.equal(exact.effectiveEvidence.source, "exact");
  assert.equal(
    readRevisionCoverage(directory).find(({ sha }) => sha === unrelated).state,
    "success",
  );
});
