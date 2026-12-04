// GitHub-shaped scenarios for Trunk Mode `finish` of a closure the published
// push trigger may wholly exclude: a delivered before-cleanup commit that
// publishes the workflow, its parent push run facts, and a bounded finish.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeMe } from "../../support/makeMe.mjs";
import { apiRun } from "../dough-execute-plan/github-actions-api-test-fixtures.mjs";
import {
  githubProvider,
  listedADozenMore,
} from "../dough-execute-plan/ci-integrated-state-github-test-fixtures.mjs";
import { git } from "../dough-execute-plan/execution-increment-managed-delivery-test-fixtures.mjs";
import { awaitWorkerState } from "../dough-execute-plan/watch-ci-test-fixtures.mjs";
import {
  branchSha,
  createTrunkClosureFixture,
  deliverBeforeCleanupThroughCli,
  finishThroughCli,
  session,
} from "./trunk-closure-test-fixtures.mjs";

export const main = "refs/heads/main";
export const bookkeeping = ".planning/closure-record.md";
export const supportedWorkflow = `name: CI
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
export const green = { state: "completed", executed: { success: true } };
export const failed = { state: "completed", executed: { success: false } };

// A delivered before-cleanup commit publishing `workflow`, observed through
// the GitHub default under the `declared` integrated-state policy, with its
// push run recorded as `parentRun` facts.
export async function deliveredParent(
  t,
  { workflow = supportedWorkflow, parentRun, declared },
) {
  const fixture = await createTrunkClosureFixture(t);
  const provider = await githubProvider(t, fixture, declared);
  fixture.env = { ...provider.env, CLAUDE_CODE_SESSION_ID: session };
  mkdirSync(join(fixture.execution, ".github/workflows"), { recursive: true });
  writeFileSync(join(fixture.execution, ".github/workflows/ci.yml"), workflow);
  await git(fixture.execution, "add", "-f", ".github/workflows/ci.yml");
  await git(fixture.execution, "commit", "-m", "publish the CI workflow");
  const before = await deliverBeforeCleanupThroughCli(fixture);
  const parent = before.receipt.sha;
  const runId = parentRun && provider.members.recordRun(parent, parentRun);
  return {
    fixture,
    github: provider.members,
    parent,
    runId,
    directory: before.observation.directory,
  };
}

// The parent run's current attempt answered with `facts` instead.
export function answerCurrentParent(scenario, facts) {
  const listed = scenario.github
    .observedRuns()
    .find((run) => run.databaseId === scenario.runId);
  const current = makeMe.aCiRun
    .with({ ...listed, workflowId: 7001, ...facts })
    .please();
  answerJson(scenario, `runs/${scenario.runId}`, apiRun(current));
}

export function answerJson(scenario, route, body) {
  scenario.github.answer(route, {
    head: "HTTP/2.0 200 OK",
    body: JSON.stringify(body),
  });
}

export function finish(scenario, final, env) {
  return finishThroughCli(scenario.fixture, {
    beforeCleanup: scenario.parent,
    final,
    extra: ["--created-for-work"],
    ...(env ? { env } : {}),
  });
}

// Finish, stopping the observer once completion of `final` began, so an
// ordinary wait ends instead of reaching its deadline. Completion records
// its handoff in the same step that applies or declines the parent rule.
export async function finishBounded(scenario, final) {
  const { directory } = scenario;
  const [finished] = await Promise.all([
    finish(scenario, final),
    (async () => {
      await awaitWorkerState(
        directory,
        () => existsSync(join(directory, "completion", `${final}.json`)),
        "completion of the accepted closure began",
      );
      await scenario.fixture.stopObserver(directory);
    })(),
  ]);
  return finished;
}

// Finish, stopping the observer only once completion of `final` began and
// only an erroneous wait for a run at the excluded closure is still waiting
// (see `listedADozenMore`).
export async function finishBeforeDiscoveryGuard(scenario, final, env) {
  const { directory, github } = scenario;
  const began = join(directory, "completion", `${final}.json`);
  const settled = new AbortController();
  const guard = listedADozenMore(github.listings, settled.signal, () =>
    existsSync(began),
  ).then(
    (outlasted) =>
      outlasted &&
      scenario.fixture.stopObserver(directory).catch((error) => {
        if (!settled.signal.aborted) throw error;
      }),
  );
  const finished = await finish(scenario, final, env).finally(() =>
    settled.abort(),
  );
  await guard;
  return finished;
}

export async function assertRetired(scenario, { result, code, stderr }, final) {
  assert.equal(code, 0, stderr);
  assert.equal(result.step, "done");
  assert.equal(result.acceptedSha, final);
  const { completion } = result;
  assert.equal(completion.verdict, "success");
  assert.equal(completion.shutdown.status, "confirmed");
  const evidence = completion.effectiveEvidence;
  assertInheritedFromParent(evidence, scenario, final);
  assert.equal(evidence.inherited.outcome, "success");
  assert.equal(
    scenario.github.observedRuns().some((run) => run.headSha === final),
    false,
  );
  // The ordinary session record may follow the closure on the target.
  await git(
    scenario.fixture.origin,
    "merge-base",
    "--is-ancestor",
    final,
    main,
  );
  assert.equal(existsSync(scenario.fixture.execution), false);
  assert.equal(await branchSha(scenario.fixture), "");
}

// The requested closure keeps its own exact gap; the source is the delivered
// parent's current attempt, reached through the closure's excluded edge.
export function assertInheritedFromParent(
  evidence,
  scenario,
  final,
  attempt = 1,
) {
  assert.equal(evidence.source, "inherited");
  assert.deepEqual(
    [
      evidence.inherited.sha,
      evidence.inherited.runId,
      evidence.inherited.attempt,
    ],
    [scenario.parent, scenario.runId, attempt],
  );
  assert.equal(evidence.requested.sha, final);
  assert.equal(evidence.requested.state, "undiscovered");
  assert.equal(evidence.requested.checkedBy, undefined);
  assert.equal(evidence.exclusion.edges[0].sha, final);
  assert.deepEqual(evidence.exclusion.edges[0].paths, [bookkeeping]);
}

export async function assertHeld({ result, code }, final, scenario) {
  assert.equal(code, 1);
  assert.equal(result.step, "completion");
  assert.equal(result.acceptedSha, final);
  assert.equal(result.cleanup, "not-performed");
  assert.equal(existsSync(scenario.fixture.execution), true);
  assert.equal(await branchSha(scenario.fixture), final);
}
