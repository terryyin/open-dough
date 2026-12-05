import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runMailboxWorker } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-operations.mjs";
import { requestMailboxStop } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-complete.mjs";
import { createMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs";
import {
  readMailboxEvents,
  readRevisionCoverage,
  registerPushedRevision,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import { watchCiExecution } from "../../../src/skills/dough-execute-plan/scripts/watch-ci-execution.mjs";
import { freshPendingRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import {
  unregisteredParentLateFailureGithub,
  otherOwnerFailedGithub,
} from "./ci-revision-coverage-late-github-failure-test-fixtures.mjs";
import { controllableSleep } from "./ci-observer-poll-sleep-test-fixtures.mjs";
import {
  deferWorkerStop,
  fixtureTeardown,
} from "./fixture-teardown-test-fixtures.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";

// With no published push exclusion, a parent's run answers for no docs-only
// descendant: each waits for its own exact run, and the failure of a parent
// this execution never registered is no event here.
test("with no published push exclusion, docs-only descendants of an unregistered pending-then-failing parent stay undiscovered with no failure event, while another owner's failure stays in its own mailbox", async (t) => {
  const storage = mkdtempSync(
    join(tmpdir(), "ci-unregistered-parent-failure-"),
  );
  const {
    integration: repo,
    fixture,
    revisions: { a: shaA, b: shaB, c: shaC, d: shaD },
  } = await materializeRepository(
    makeMe.aRepository
      // A: the only revision with a real CI attempt.
      .withRevision("a", {
        backlog: null,
        files: { "app.js": "console.log('base');\n" },
      })
      // B: docs-only descendant of A, registered up front.
      .withRevision("b", { files: { ".planning/note.md": "note\n" } })
      // C: another docs-only descendant of A.
      .withRevision("c", { files: { "docs/readme.md": "docs\n" } })
      // D is registered after A fails, proving late registration adds no
      // failure.
      .withRevision("d", { files: { ".planning/note2.md": "note2\n" } })
      .please(),
  );
  const teardown = fixtureTeardown(storage, fixture);
  t.after(teardown.cleanup);

  const shaOther = "c".repeat(40);
  const branch = "feature/ignored-failure";
  const directory = createMailbox(
    {
      mode: "execution",
      repo: "owner/project",
      branch,
      maxDurationMs: 60_000,
    },
    { root: repo, storage },
  );
  const otherDirectory = createMailbox(
    {
      mode: "execution",
      repo: "owner/project",
      branch: "feature/other-owner",
      maxDurationMs: 60_000,
    },
    { storage },
  );
  // A is never registered in this mailbox: it is ordinary GitHub CI history
  // the worker lists beside B and C (and later D), not a revision this
  // execution pushed.
  registerPushedRevision(directory, shaB);
  registerPushedRevision(directory, shaC);
  registerPushedRevision(otherDirectory, shaOther);

  const coverageOf = (sha) =>
    readRevisionCoverage(directory).find((revision) => revision.sha === sha);
  const failureEvents = () =>
    readMailboxEvents(directory)
      .map(({ event }) => event)
      .filter(({ type }) => type === "CI_FAILURE");

  const polls = controllableSleep();
  const github = unregisteredParentLateFailureGithub({
    branch,
    shaA,
    databaseIdA: 801,
  });
  const worker = runMailboxWorker(directory, {
    root: repo,
    storage,
    observe: (request) =>
      watchCiExecution({ ...request, gh: github.gh, sleep: polls.sleep }),
  });
  deferWorkerStop(teardown, worker, () =>
    requestMailboxStop(directory, { root: repo, storage }),
  );
  // Another owner's revision whose run is already discoverable and failed on
  // the first poll: a real, independent journey, not a synthesized event.
  const otherOwnerGithub = otherOwnerFailedGithub({
    sha: shaOther,
    branch: "feature/other-owner",
  });
  const otherPolls = controllableSleep();
  const otherWorker = runMailboxWorker(otherDirectory, {
    storage,
    observe: (request) =>
      watchCiExecution({
        ...request,
        gh: otherOwnerGithub.gh,
        sleep: otherPolls.sleep,
      }),
  });
  deferWorkerStop(teardown, otherWorker, () =>
    requestMailboxStop(otherDirectory, { storage }),
  );

  const poll = polls.of(worker, () => readMailboxEvents(directory));
  await poll.reached();
  const advancePoll = poll.advance;

  // While A is still pending, B and C have no exact run: neither borrows
  // A's attempt as its state or its pending progress.
  const undiscovered = () =>
    [shaB, shaC, shaD]
      .map(coverageOf)
      .filter(Boolean)
      .forEach((record) => {
        assert.equal(record.state, "undiscovered");
        assert.equal(record.basis, undefined);
        assert.equal(freshPendingRevision(record), undefined);
      });
  undiscovered();
  assert.deepEqual(readMailboxEvents(directory), []);

  await advancePoll();
  await advancePoll();
  undiscovered();
  assert.deepEqual(readMailboxEvents(directory), []);

  // A now fails. A is no revision of this execution, so its failure is no
  // event here, and B and C stay undiscovered.
  github.failNow();
  await advancePoll();
  await advancePoll();
  undiscovered();
  assert.deepEqual(failureEvents(), []);

  // A further docs-only descendant of the failed A stays undiscovered too.
  registerPushedRevision(directory, shaD);
  await advancePoll();
  assert.equal(coverageOf(shaD)?.state, "undiscovered", "D own state");
  undiscovered();
  assert.deepEqual(failureEvents(), []);

  await otherPolls
    .of(otherWorker, () => readMailboxEvents(otherDirectory))
    .reached();
  assert.ok(
    readMailboxEvents(otherDirectory).some(
      ({ event }) => event.type === "CI_FAILURE",
    ),
    "other coordinator's real failure",
  );

  // Owners see only their own failures. Host-hook delivery is proved by
  // ci-revision-coverage-late-github-failure.test.mjs against the real checkout;
  // this test's Git ancestry needs a disposable repository instead.
  const otherFailureEvents = readMailboxEvents(otherDirectory)
    .map(({ event }) => event)
    .filter(({ type }) => type === "CI_FAILURE");
  assert.deepEqual(failureEvents(), []);
  assert.deepEqual(
    otherFailureEvents.map(({ sha, runId }) => ({ sha, runId })),
    [{ sha: shaOther, runId: 900 }],
  );

  requestMailboxStop(directory, { root: repo, storage });
  requestMailboxStop(otherDirectory, { storage });
  await worker;
  await otherWorker;

  // B, C, and D each still need their own exact run.
  const terminal = JSON.parse(
    readFileSync(join(directory, "result.json"), "utf8"),
  );
  assert.deepEqual(
    terminal.coverage.unproved.map(({ sha, state }) => ({ sha, state })),
    [shaB, shaC, shaD]
      .map((sha) => ({ sha, state: "undiscovered" }))
      .sort((left, right) => left.sha.localeCompare(right.sha)),
  );
});
