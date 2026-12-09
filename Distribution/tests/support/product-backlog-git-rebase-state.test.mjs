// Where Git keeps a stopped rebase's state: under the apply backend it is
// another directory and file name than the merge backend's, and in a linked
// worktree it is that worktree's own rather than a directory under the
// checkout. Every case here stops a real `git rebase` on a genuine conflict
// through `product-backlog-git-rebase.mjs` and asserts that the stop is found
// and named by real revisions read from wherever Git really keeps them.
import assert from "node:assert/strict";
import { test } from "node:test";
import { rebaseInProgress } from "../../src/skills/dough-product-backlog/scripts/product-backlog-git-operation-state.mjs";
import { backlogOf } from "./product-backlog-fixture.mjs";
import {
  headSha,
  isMidRebase,
  linkedWorktree,
  refSha,
  runRebase,
  stageResolution,
  unresolvedPaths,
} from "./product-backlog-git-fixture.mjs";
import {
  buildConflictingFeature,
  itemD,
  resolvedC,
} from "./product-backlog-git-rebase-fixture.mjs";

test("rebase stopped under a project's apply backend is reported in progress and identified by real revisions", async (t) => {
  // `rebase.backend=apply` makes Git keep the stopped rebase in
  // `rebase-apply`, where the replayed commit is recorded under another
  // file name than the merge backend's.
  const repo = await buildConflictingFeature(t);
  const firstCommit = repo.git(["rev-parse", "HEAD^"]).trim();
  const firstCommitParent = repo.git(["rev-parse", "HEAD^^"]).trim();
  const destTip = refSha(repo, "dest");
  repo.git(["config", "rebase.backend", "apply"]);

  const rebased = await runRebase(repo, ["rebase", "--ref", "dest"]);

  assert.equal(rebased.code, 1);
  assert.equal(rebaseInProgress(repo.directory), "rebase-apply");
  const output = rebased.stdout + rebased.stderr;
  assert.ok(output.includes(firstCommit), "names the replayed commit's sha");
  assert.ok(output.includes(firstCommitParent), "names its real parent");
  assert.ok(output.includes(destTip), "names the real destination");
});

test("rebase stops on real revisions and continues to completion when run from a linked Git worktree", async (t) => {
  // In a linked worktree `.git` is a file, and the rebase's own state
  // directory is that worktree's, not a directory under the checkout. The
  // stop can only name the replayed commit, and `continue` can only find the
  // rebase it resumes, by reading that state where Git really keeps it.
  const repo = await buildConflictingFeature(t);
  const firstCommit = repo.git(["rev-parse", "feature^"]).trim();
  const destTip = refSha(repo, "dest");
  repo.git(["checkout", "-q", "main"]);
  const worktree = linkedWorktree(t, repo, "feature");

  const stopped = await runRebase(worktree, ["rebase", "--ref", "dest"]);

  assert.equal(stopped.code, 1);
  assert.equal(isMidRebase(worktree), true, "this worktree is mid-rebase");
  assert.notEqual(unresolvedPaths(worktree), "", "the path is left unmerged");
  const output = stopped.stdout + stopped.stderr;
  assert.ok(output.includes(firstCommit), "names the replayed commit's sha");
  assert.ok(output.includes(destTip), "names the real destination");

  const decided = backlogOf([], [resolvedC]);
  stageResolution(worktree, decided);
  const accepted = await runRebase(worktree, ["continue"]);

  assert.equal(accepted.code, 0, accepted.stdout + accepted.stderr);
  assert.match(accepted.stdout + accepted.stderr, /rebase completed/);
  assert.equal(isMidRebase(worktree), false, "the rebase finished");
  assert.equal(worktree.read(), backlogOf([], [resolvedC, itemD]));
  assert.equal(
    worktree.git(["merge-base", "feature", "dest"]).trim(),
    destTip,
    "feature now sits on top of dest",
  );
  assert.equal(refSha(worktree, "feature"), headSha(worktree));
});
