import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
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
import { githubApi } from "./github-actions-api-test-fixtures.mjs";
import { run } from "./watch-ci-test-fixtures.mjs";
import {
  deferWorkerStop,
  fixtureTeardown,
} from "./fixture-teardown-test-fixtures.mjs";
import { controllableSleep } from "./ci-observer-poll-sleep-test-fixtures.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import {
  acceptedWorkflow,
  workflowPath,
} from "./ci-path-applicability-test-fixtures.mjs";

// A real temporary Git repository supplies the ancestry. GitHub stays faked
// through watchCiExecution's own `gh` seam: this never injects a coverage
// record, event log or terminal report, only GitHub responses the real worker
// drives through. The fake lists A's green run only in the bounded-history
// listing (limit 100, no `created` bound) that integrated-state candidates
// use, as real GitHub drops old completed runs from the short-window listing.
function ancestorHistoryGithub({ repo, branch, shaA, databaseIdA }) {
  let historyCalls = 0;
  let exactRun;
  const gh = githubApi((request) => {
    if (request.kind === "runs") {
      if (request.limit === 100 && request.created === undefined) {
        historyCalls += 1;
        return [
          run({
            headSha: shaA,
            headBranch: branch,
            databaseId: databaseIdA,
            workflowName: "CI",
            event: "push",
            status: "completed",
            conclusion: "success",
            url: `https://github.com/${repo}/actions/runs/${databaseIdA}`,
          }),
        ];
      }
      return exactRun ? [exactRun] : [];
    }
    throw new Error(`unexpected gh call ${JSON.stringify(request)}`);
  });
  return {
    gh,
    historyCallCount: () => historyCalls,
    setExactRun: (overrides) => {
      exactRun = run(overrides);
    },
  };
}

// A's green run never stands in for a registered descendant without its own
// exact run. A declared integrated-state policy changes none of this: A is no
// descendant of B or C, so neither has a candidate and both stay undiscovered.
for (const declared of [false, true])
  test(`an ignored-only descendant of a successful ancestor and a mixed descendant both stay undiscovered on a green ancestor, and a late exact attempt decides B${declared ? " under a declared integrated-state policy" : ""}`, async (t) => {
    const storage = mkdtempSync(join(tmpdir(), "ci-missing-exact-run-"));
    const {
      integration: repo,
      fixture,
      revisions: { a: shaA, b: shaB, c: shaC },
    } = await materializeRepository(
      makeMe.aRepository
        .withRevision("a", {
          backlog: null,
          files: {
            "app.js": "console.log('base');\n",
            [workflowPath]: acceptedWorkflow,
          },
        })
        // Ignored-only descendant of A.
        .withRevision("b", {
          files: {
            ".planning/note.md": "note\n",
            "docs/readme.md": "docs\n",
          },
        })
        // Mixed descendant of B: touches both an ignored path and app.js.
        .withRevision("c", {
          files: {
            "app.js": "console.log('changed');\n",
            ".planning/note2.md": "note2\n",
          },
        })
        .please(),
    );
    const teardown = fixtureTeardown(storage, fixture);
    t.after(teardown.cleanup);

    if (declared)
      writeFileSync(
        join(repo, ".planning", "open-dough.json"),
        JSON.stringify({
          integratedStateCompletion: { check: "ci.yml", context: "push" },
        }),
      );
    const branch = "feature/path-filter";
    const directory = createMailbox(
      {
        mode: "execution",
        repo: "owner/project",
        branch,
        maxDurationMs: 60_000,
      },
      { root: repo, storage },
    );
    // A is never registered in this mailbox at all: it is ordinary GitHub CI
    // history the worker discovers, not a revision this execution pushed.
    registerPushedRevision(directory, shaB);
    registerPushedRevision(directory, shaC);

    const polls = controllableSleep();
    const github = ancestorHistoryGithub({
      repo: "owner/project",
      branch,
      shaA,
      databaseIdA: 701,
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

    const poll = polls.of(worker, () => readMailboxEvents(directory));
    await poll.reached();
    const advancePoll = poll.advance;

    const coverageOf = (sha) =>
      readRevisionCoverage(directory).find((revision) => revision.sha === sha);

    // Both revisions stay undiscovered and quiet across repeated polls; only
    // the declared policy asks for the history that lists A's green run.
    for (let round = 0; round < 3; round += 1) {
      for (const sha of [shaB, shaC]) {
        assert.equal(coverageOf(sha).state, "undiscovered");
        assert.equal(coverageOf(sha).basis, undefined);
        assert.equal(
          coverageOf(sha).integrated?.reason,
          declared ? "no_candidate" : undefined,
        );
      }
      assert.deepEqual(readMailboxEvents(directory), []);
      if (round < 2) await advancePoll();
    }
    assert.equal(github.historyCallCount() > 0, declared);

    // A late exact attempt for B itself decides B.
    github.setExactRun(
      makeMe.aCiRun
        .with({
          headSha: shaB,
          headBranch: branch,
          databaseId: 900,
          workflowName: "CI",
          event: "push",
          status: "completed",
          conclusion: "success",
          url: "https://github.com/owner/project/actions/runs/900",
        })
        .please(),
    );
    await advancePoll();
    const afterExact = coverageOf(shaB);
    assert.equal(afterExact.state, "success");
    assert.deepEqual(afterExact.checkedBy, { runId: 900, attemptId: 1 });
    assert.equal(afterExact.basis, undefined);
    assert.deepEqual(readMailboxEvents(directory), []);

    requestMailboxStop(directory, { root: repo, storage });
    await worker;
    const terminal = JSON.parse(
      readFileSync(join(directory, "result.json"), "utf8"),
    );
    // B is proved by its own exact attempt; C still needs an exact run.
    assert.deepEqual(terminal.coverage.unproved, [
      { sha: shaC, state: "undiscovered" },
    ]);
  });
