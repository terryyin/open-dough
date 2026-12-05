// A docs-only accepted B with no exact run, whose parent A failed or was
// replaced (cancelled). A's run never decides B: B completes only once its
// same-target descendant C ran green under the declared policy, while the
// poll's discovery still holds; a failure of A registered by this execution
// stays A's own verdict beside B's.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createMailbox } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs";
import {
  observeRevisionCoverage,
  withdrawIntegratedState,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-coverage.mjs";
import {
  readRevisionCoverage,
  registerPushedRevision,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-revision-records.mjs";
import { awaitRevision } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-await.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";

const declared = { check: "ci.yml", context: "push" };

const request = (root) => ({
  mode: "execution",
  repo: "owner/repo",
  branch: "main",
  maxDurationMs: 60_000,
  root,
});

const run = (headSha, databaseId, conclusion) =>
  makeMe.aCiRun
    .with({
      headSha,
      headBranch: "main",
      databaseId,
      attempt: 1,
      status: "completed",
      conclusion,
      event: "push",
    })
    .please();

const readCurrentAttempt = async (listed) => ({
  ...listed,
  ...makeMe.anIntegratedStatePolicy.with(declared).please(),
});

async function unprovedBasisHistory(t) {
  const repository = await materializeRepository(
    makeMe.aRepository
      .withRevision("a", {
        backlog: null,
        files: { "app.js": "a\n" },
      })
      .withRevision("b", { files: { "docs/b.md": "b\n" } })
      .withRevision("c", { files: { "app.js": "c\n" } })
      .please(),
  );
  t.after(repository.cleanup);
  return { repo: repository.integration, ...repository.revisions };
}

// One poll over `runs` under `integratedPolicy`, with `registered` this
// execution's own pushed revisions besides B; `afterPoll(directory)` runs
// before B's completion. Returns the completion and every recorded own state.
async function complete(
  t,
  repo,
  b,
  runs,
  { registered = [], integratedPolicy = declared, afterPoll } = {},
) {
  const storage = mkdtempSync(join(tmpdir(), "ci-unproved-basis-"));
  t.after(() => rmSync(storage, { recursive: true, force: true }));
  const directory = createMailbox(request(repo), { root: repo, storage });
  for (const sha of registered) registerPushedRevision(directory, sha);
  registerPushedRevision(directory, b);
  await observeRevisionCoverage(directory, runs, request(repo), Date.now(), {
    integratedPolicy,
    readCurrentAttempt,
  });
  const record = readRevisionCoverage(directory).find(({ sha }) => sha === b);
  assert.equal(record.state, "undiscovered");
  afterPoll?.(directory);
  let now = 0;
  const completion = await awaitRevision(directory, b, {
    root: repo,
    storage,
    deadlineMs: 20,
    now: () => now,
    sleep: async (ms) => {
      now += ms;
    },
    workerLiveness: () => "alive",
  });
  return { completion, own: readRevisionCoverage(directory) };
}

for (const parent of ["failure", "cancelled"])
  test(`docs-only B on an unregistered ${parent} parent completes from a validated descendant`, async (t) => {
    const { repo, a, b, c } = await unprovedBasisHistory(t);
    const { completion, own } = await complete(t, repo, b, [
      run(c, 3, "success"),
      run(a, 1, parent),
    ]);
    assert.equal(completion.verdict, "success");
    assert.equal(completion.effectiveEvidence.source, "integrated_state");
    assert.equal(completion.effectiveEvidence.accepted.state, "undiscovered");
    assert.equal(completion.effectiveEvidence.accepted.basis, undefined);
    assert.equal(completion.effectiveEvidence.validated.sha, c);
    assert.deepEqual(
      own.map(({ sha }) => sha),
      [b],
    );
  });

test("docs-only B on a failed unregistered parent stays without a verdict while no descendant validates it", async (t) => {
  const { repo, a, b } = await unprovedBasisHistory(t);
  const { completion } = await complete(t, repo, b, [run(a, 1, "failure")]);
  assert.equal(completion.verdict, undefined);
});

test("without a declared policy, C's green leaves docs-only B on a replaced parent without a verdict", async (t) => {
  const { repo, a, b, c } = await unprovedBasisHistory(t);
  const { completion } = await complete(
    t,
    repo,
    b,
    [run(c, 3, "success"), run(a, 1, "cancelled")],
    { integratedPolicy: null },
  );
  assert.equal(completion.verdict, undefined);
  assert.equal(completion.unresolvedReason, "timeout");
  assert.equal(completion.effectiveEvidence.source, "exact");
  assert.equal(completion.effectiveEvidence.revision.state, "undiscovered");
});

test("a failed discovery withdraws C's green, so B stays without a verdict", async (t) => {
  const { repo, a, b, c } = await unprovedBasisHistory(t);
  const { completion } = await complete(
    t,
    repo,
    b,
    [run(c, 3, "success"), run(a, 1, "cancelled")],
    {
      afterPoll: (directory) =>
        withdrawIntegratedState(directory, new Error("discovery failed")),
    },
  );
  assert.equal(completion.verdict, undefined);
  assert.deepEqual(completion.effectiveEvidence.integrated, {
    state: "unresolved",
    policy: declared,
    reason: "candidate_lookup_unavailable",
    detail: "Error: discovery failed",
  });
});

test("a separately registered failed parent keeps its own failure while B completes from the validated descendant", async (t) => {
  const { repo, a, b, c } = await unprovedBasisHistory(t);
  const { completion, own } = await complete(
    t,
    repo,
    b,
    [run(c, 3, "success"), run(a, 1, "failure")],
    { registered: [a] },
  );
  assert.equal(completion.verdict, "success");
  assert.equal(completion.effectiveEvidence.validated.sha, c);
  assert.equal(own.find(({ sha }) => sha === a).state, "failure");
  assert.equal(own.find(({ sha }) => sha === b).state, "undiscovered");
});
