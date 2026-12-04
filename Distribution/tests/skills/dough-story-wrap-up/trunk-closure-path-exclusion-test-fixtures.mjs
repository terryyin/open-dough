// GitHub-shaped scenarios for Trunk Mode `finish` of a closure the published
// push trigger may wholly exclude: a delivered before-cleanup commit that
// publishes the workflow, its parent push run facts, and a bounded finish.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeMe } from "../../support/makeMe.mjs";
import { apiRun } from "../dough-execute-plan/github-actions-api-test-fixtures.mjs";
import { githubProvider } from "../dough-execute-plan/ci-integrated-state-github-test-fixtures.mjs";
import { git } from "../dough-execute-plan/execution-increment-managed-delivery-test-fixtures.mjs";
import { awaitWorkerState } from "../dough-execute-plan/watch-ci-test-fixtures.mjs";
import {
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
// the GitHub default, with its push run recorded as `parentRun` facts.
export async function deliveredParent(
  t,
  { workflow = supportedWorkflow, parentRun },
) {
  const fixture = await createTrunkClosureFixture(t);
  const provider = await githubProvider(t, fixture);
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
