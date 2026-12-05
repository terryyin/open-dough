// Which accepted final closures `parentValidatedExclusion` completes from
// their parent's push run: a real repository holds the published workflow,
// the parent, and the closure; GitHub's Actions API answers in-process. Only
// a closure whose every change the push trigger excludes, with no push run of
// its own, whose parent's current attempt of the selected workflow on the
// target is a completed success, yields evidence. How `finish` completes and
// retires on that evidence is proven in
// `trunk-closure-path-exclusion.test.mjs`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import { githubApi } from "../dough-execute-plan/github-actions-api-test-fixtures.mjs";
import { parentValidatedExclusion } from "../../../src/skills/dough-story-wrap-up/scripts/trunk-closure-path-exclusion.mjs";

const workflowPath = ".github/workflows/ci.yml";
const bookkeeping = ".planning/closure-record.md";
const supportedWorkflow = `name: CI
on:
  push:
    paths-ignore:
      - ".planning/**"
  workflow_dispatch:
jobs:
  covered:
    runs-on: ubuntu-latest
    steps:
      - run: true
`;
const selectedWorkflowId = 7001;

// A checkout whose parent publishes `workflow` and whose closure then
// changes `changed`.
async function closureChanging(
  t,
  changed = bookkeeping,
  workflow = supportedWorkflow,
) {
  const { integration, revisions } = await materializeLocalCheckout(
    t,
    makeMe.aRepository
      .withRevision("parent", { files: { [workflowPath]: workflow } })
      .withRevision("closure", { files: { [changed]: "closure\n" } })
      .please(),
  );
  return { root: integration, ...revisions };
}

const pushRun = (headSha, facts = {}) =>
  makeMe.aCiRun
    .with({ databaseId: 41, headSha, headBranch: "main", ...facts })
    .please();

// GitHub listing `listed` push runs and answering each run's current attempt
// as listed, with `current` facts over it.
const github = (listed, current = {}) =>
  githubApi((request) =>
    request.kind === "runs"
      ? listed
      : {
          ...listed.find((run) => run.databaseId === request.runId),
          workflowId: selectedWorkflowId,
          ...current,
        },
  );

const evidenceFor = (checkout, gh) =>
  parentValidatedExclusion({
    inspection: checkout.root,
    root: checkout.root,
    sha: checkout.closure,
    repo: "owner/project",
    targetRef: "refs/heads/main",
    gh,
  });

test("an excluded closure takes its parent's current successful push attempt as evidence with its provenance", async (t) => {
  const checkout = await closureChanging(t);

  const evidence = await evidenceFor(
    checkout,
    github([pushRun(checkout.parent)]),
  );

  assert.equal(evidence.source, "excluded_closure_parent");
  assert.deepEqual(evidence.accepted, {
    sha: checkout.closure,
    branch: "main",
  });
  assert.deepEqual(
    [evidence.parent.sha, evidence.parent.runId, evidence.parent.attempt],
    [checkout.parent, 41, 1],
  );
  assert.deepEqual(evidence.exclusion.paths, [bookkeeping]);
});

test("a parent push run's successful rerun supplies the evidence from its current attempt", async (t) => {
  const checkout = await closureChanging(t);

  const evidence = await evidenceFor(
    checkout,
    github([pushRun(checkout.parent, { attempt: 2 })]),
  );

  assert.equal(evidence.parent.attempt, 2);
});

test("a closure changing a path the push trigger runs for has no parent evidence", async (t) => {
  const checkout = await closureChanging(t, "closure.txt");

  assert.equal(
    await evidenceFor(checkout, github([pushRun(checkout.parent)])),
    null,
  );
});

test("a push trigger policy the reader does not support gives no parent evidence", async (t) => {
  const checkout = await closureChanging(
    t,
    bookkeeping,
    supportedWorkflow.replace("push:", "push: # bookkeeping"),
  );

  assert.equal(
    await evidenceFor(checkout, github([pushRun(checkout.parent)])),
    null,
  );
});

test("a parent that was never a pushed tip gives no evidence, since the closure's push may carry more", async (t) => {
  const checkout = await closureChanging(t);

  assert.equal(await evidenceFor(checkout, github([])), null);
});

test("a push run at the closure itself leaves it to its exact evidence", async (t) => {
  const checkout = await closureChanging(t);
  const listed = [
    pushRun(checkout.closure, { databaseId: 42, conclusion: "failure" }),
    pushRun(checkout.parent),
  ];

  assert.equal(await evidenceFor(checkout, github(listed)), null);
});

for (const [name, current] of [
  ["still running", { status: "in_progress", conclusion: null }],
  ["failed", { conclusion: "failure" }],
  [
    "a newer running attempt",
    { attempt: 2, status: "in_progress", conclusion: null },
  ],
  ["of a different workflow", { workflowId: 7002 }],
  ["on a different target", { headBranch: "rel" }],
])
  test(`a parent push run whose current attempt is ${name} gives no evidence`, async (t) => {
    const checkout = await closureChanging(t);

    assert.equal(
      await evidenceFor(checkout, github([pushRun(checkout.parent)], current)),
      null,
    );
  });
