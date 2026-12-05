// GitHub-shaped scenarios for Trunk Mode `finish` of a closure the published
// push trigger wholly excludes: a delivered before-cleanup commit that
// publishes the workflow with its green push run, and finish.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { githubProvider } from "../dough-execute-plan/ci-integrated-state-github-test-fixtures.mjs";
import { git } from "../dough-execute-plan/execution-increment-managed-delivery-test-fixtures.mjs";
import {
  createTrunkClosureFixture,
  deliverBeforeCleanupThroughCli,
  finishThroughCli,
  session,
} from "./trunk-closure-test-fixtures.mjs";

export const main = "refs/heads/main";
export const bookkeeping = ".planning/closure-record.md";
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
// A delivered before-cleanup commit publishing the workflow, observed
// through the GitHub default, with its green push run recorded.
export async function deliveredParent(t) {
  const fixture = await createTrunkClosureFixture(t);
  const provider = await githubProvider(t, fixture);
  fixture.env = { ...provider.env, CLAUDE_CODE_SESSION_ID: session };
  mkdirSync(join(fixture.execution, ".github/workflows"), { recursive: true });
  writeFileSync(
    join(fixture.execution, ".github/workflows/ci.yml"),
    supportedWorkflow,
  );
  await git(fixture.execution, "add", "-f", ".github/workflows/ci.yml");
  await git(fixture.execution, "commit", "-m", "publish the CI workflow");
  const before = await deliverBeforeCleanupThroughCli(fixture);
  const parent = before.receipt.sha;
  const runId = provider.members.recordRun(parent, {
    state: "completed",
    executed: { success: true },
  });
  return {
    fixture,
    github: provider.members,
    parent,
    runId,
  };
}

export function finish(scenario, final, env) {
  return finishThroughCli(scenario.fixture, {
    beforeCleanup: scenario.parent,
    final,
    extra: ["--created-for-work"],
    env,
  });
}
