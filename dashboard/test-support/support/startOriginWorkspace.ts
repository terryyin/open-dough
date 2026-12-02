// What a start origin's execution checkout holds beyond the published trunk:
// the trunk it has fetched, and each described workspace as a start leaves
// a story's, a linked worktree `.worktrees/<slug>` on its branch.

import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import {
  commitDeclaredRevision,
  configureDeclaredAgentAuthorship,
  configureIdentity,
  declaredParents,
} from "../../../Distribution/tests/support/repository-revision-commit.mjs";
import {
  type WorkspaceWithLocalState,
  writeLocalState,
} from "../../../Distribution/tests/support/repository-local-state.mjs";
import { dashboardDeveloper } from "./startOriginInstallation.ts";
import type { StartRepository } from "./startOriginPreparation.ts";

const exec = promisify(execFile);
const git = (cwd: string, ...args: string[]) =>
  exec("git", ["-C", cwd, ...args]);

export const startWorkspacePath = (project: string, branch: string) =>
  path.join(project, ".worktrees", path.basename(branch));

// Match the copied origin's declared main after building its suffix. A
// revision stating `fetched: false` keeps both local refs at the previous one.
export async function materializeStartTrunk(
  project: string,
  revisions: StartRepository["revisions"],
  commits: ReadonlyMap<string, string>,
  declaredTrunk?: string,
) {
  const unfetched = revisions.findIndex(({ fetched }) => fetched === false);
  const fetched =
    unfetched > 0 ? revisions[unfetched - 1]?.name : declaredTrunk;
  if (fetched === undefined) return;
  const head = commits.get(fetched) as string;
  await git(project, "reset", "--quiet", "--hard", head);
  await git(project, "update-ref", "refs/remotes/origin/main", head);
}

// The workspace's branch from its named trunk revision, checked out at
// `.worktrees/<slug>`, with its declared agent authorship when stated, its
// revisions committed there and never pushed, then its declared local state
// written over them.
export async function materializeStartWorkspace(
  project: string,
  {
    branch,
    from,
    checkoutIdentity,
    agent,
    revisions,
    local,
  }: WorkspaceWithLocalState,
  commits: Map<string, string>,
) {
  const worktree = startWorkspacePath(project, branch);
  await git(
    project,
    "worktree",
    "add",
    "--quiet",
    "-b",
    branch,
    worktree,
    commits.get(from) as string,
  );
  if (checkoutIdentity)
    await configureIdentity(worktree, checkoutIdentity, { worktreeOnly: true });
  if (agent !== undefined)
    await configureDeclaredAgentAuthorship(worktree, agent);
  for (const revision of revisions)
    commits.set(
      revision.name,
      await commitDeclaredRevision(
        worktree,
        revision,
        checkoutIdentity ?? dashboardDeveloper,
        declaredParents(revision, commits),
      ),
    );
  writeLocalState(worktree, local);
}
