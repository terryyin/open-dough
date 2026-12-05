// Git mechanics (not guidance-following): Dough Land runs from the worktree's
// repository management context and its named remote target rather than a
// default checkout. Without one, landing publishes, reports refresh not
// applicable, and retires the repository's last worktree; a named non-default remote and branch are published, refreshed,
// and retired against. Native agent evidence is not this file.
import assert from "node:assert/strict";
import { existsSync, realpathSync } from "node:fs";
import { test } from "node:test";
import { ownedWorktreeOnly } from "../dough-execute-plan/default-checkout-test-fixtures.mjs";
import {
  advanceOriginFromAnotherWriter,
  assertRemoteCandidate,
  authorizedRemote,
  git,
  lsRemoteSha,
  revParse,
} from "../dough-execute-plan/publication-test-fixtures.mjs";
import {
  assertRetiredFrom,
  landWorktree,
  planReviewedEdits,
  reviewedSeedDraft,
} from "./dough-land-test-fixtures.mjs";
import {
  cloneFile,
  createPreparationFixture,
  worktreeCount,
} from "./preparation-publication-test-fixtures.mjs";

test("Dough Land without a default checkout publishes, reports refresh not applicable, and retires the repository's last worktree from its retained Git directory", async (t) => {
  const prepared = await createPreparationFixture(reviewedSeedDraft);
  t.after(prepared.cleanup);
  const { repository, workspace, branch } = await ownedWorktreeOnly(
    prepared,
    "owned-landing",
    "prep/owned-landing",
  );
  planReviewedEdits(workspace);
  const siblingSha = await advanceOriginFromAnotherWriter(prepared.origin);
  assert.equal(await worktreeCount(repository), 2);

  const landed = await landWorktree({
    worktree: workspace,
    branch,
    message: "Land reviewed owned-only refinement",
  });

  assert.equal(landed.stopped, null);
  assert.equal(landed.commit, "created");
  assert.equal(landed.publication.publication, "accepted");
  const acceptedSha = landed.publication.receipt.sha;
  await assertRemoteCandidate(prepared.origin, acceptedSha);
  await git(
    prepared.origin,
    "merge-base",
    "--is-ancestor",
    siblingSha,
    acceptedSha,
  );
  assert.equal(
    await cloneFile(prepared.origin, "plan-draft.md"),
    "PLAN-1: two slices\n",
  );
  assert.deepEqual(landed.refresh, { result: "not applicable" });
  assert.equal(landed.repository, realpathSync(repository));
  assert.equal(landed.cleanup.removed, true);
  assert.equal(existsSync(workspace), false);
  assert.equal(await worktreeCount(repository), 1);
  await assertRetiredFrom(repository, branch, acceptedSha, "origin/main");
});

test("Dough Land publishes to a named non-default remote and branch, refreshes a default checkout on that branch, and retires against that target", async (t) => {
  const prepared = await createPreparationFixture(reviewedSeedDraft);
  const {
    origin,
    integration,
    preparation,
    preparationBranch,
    trunkSha,
    cleanup,
  } = prepared;
  t.after(cleanup);
  const upstream = await authorizedRemote(prepared, "upstream", "trunk");
  await git(
    integration,
    "push",
    "-q",
    "upstream",
    `${trunkSha}:refs/heads/trunk`,
  );
  await git(integration, "fetch", "-q", "upstream");
  await git(integration, "switch", "-q", "-c", "trunk", "upstream/trunk");
  planReviewedEdits(preparation);
  const siblingSha = await advanceOriginFromAnotherWriter(upstream, {
    file: "sibling.txt",
    branch: "trunk",
  });

  const landed = await landWorktree({
    worktree: preparation,
    branch: preparationBranch,
    defaultCheckout: integration,
    remote: "upstream",
    target: "refs/heads/trunk",
  });

  assert.equal(landed.stopped, null);
  assert.equal(landed.publication.publication, "accepted");
  const acceptedSha = landed.publication.receipt.sha;
  assert.equal(landed.publication.receipt.target, "refs/heads/trunk");
  assert.equal(await lsRemoteSha(upstream, "refs/heads/trunk"), acceptedSha);
  await git(upstream, "merge-base", "--is-ancestor", siblingSha, acceptedSha);
  assert.equal(
    (await git(upstream, "show", `${acceptedSha}:plan-draft.md`)).stdout,
    "PLAN-1: two slices\n",
  );
  assert.equal(await lsRemoteSha(origin, "refs/heads/main"), trunkSha);
  assert.equal(landed.refresh.result, "advanced");
  assert.equal(await revParse(integration, "HEAD"), acceptedSha);
  assert.equal(landed.cleanup.removed, true);
  assert.equal(existsSync(preparation), false);
  await assertRetiredFrom(
    integration,
    preparationBranch,
    acceptedSha,
    "upstream/trunk",
  );
});
