// The Take a hosted execution publishes on its provider branch.
import path from "node:path";
import { commitDeclaredRevision } from "../../Distribution/tests/support/repository-revision-commit.mjs";
import {
  storyA,
  storyB,
  takeRevision,
} from "../../Distribution/tests/support/queued-repository.mjs";
import { dashboardDeveloper } from "../../dashboard/test-support/support/startOriginInstallation.ts";
import { git } from "./cloudCursor.ts";

export async function publishProviderTake(
  project: string,
  branch: string,
): Promise<string> {
  const workspace = path.join(project, ".worktrees", "provider-take");
  git(project, "fetch", "--quiet", "origin", "main");
  git(
    project,
    "worktree",
    "add",
    "--quiet",
    "-b",
    branch,
    workspace,
    "origin/main",
  );
  await commitDeclaredRevision(
    workspace,
    takeRevision({
      story: storyA,
      queued: [storyB],
      agent: "Yui",
      committer: dashboardDeveloper,
      branch,
      host: "cursor",
      publisher: "cursor-cloud",
    }),
  );
  git(workspace, "push", "--quiet", "origin", `HEAD:refs/heads/${branch}`);
  const tip = git(workspace, "rev-parse", "HEAD");
  git(project, "worktree", "remove", "--force", workspace);
  return tip;
}

function listed(project: string, branch: string, directory: string): string[] {
  return git(project, "ls-tree", "--name-only", branch, directory)
    .split("\n")
    .filter((line) => line !== "");
}

export const providerTakes = (project: string, branch: string) =>
  listed(project, branch, ".planning/agents");

export const providerDone = (project: string, branch: string) =>
  listed(project, branch, ".planning/done");
