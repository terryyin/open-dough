// A kept preparation whose landing push is refused, or accepted with its
// response lost: rerunning the production `release` command reports what
// trunk actually shows, and the assignment is never ended before the result
// is published. Landing uses the Dough Land Git model, whose own outcomes,
// including reruns, dough-land*.test.mjs owns; here only the release
// receipts and remote trunk are observed.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  queuedRepositoryWithRoughStory,
  roughStoryC,
} from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { landWorktree } from "./dough-land-test-fixtures.mjs";
import {
  backlogCli,
  backlogFile,
  createWorkspace,
  exec,
  git,
  identityC,
  lsRemoteSha,
  profileOf,
  refineStoryC,
  releasePreparation,
  remoteChanges,
  remoteFile,
  revParse,
  seedC,
  startPreparation,
} from "./preparation-assignment-test-fixtures.mjs";
import {
  loseNextResponse,
  refusePushes,
} from "./preparation-assignment-recovery-fixtures.mjs";

const message = "Keep story C preparation";

// A refined story C with its assignment's release staged, ready to land.
async function readyToLand(t) {
  const trunk = await materializeRepository(
    queuedRepositoryWithRoughStory(roughStoryC).please(),
  );
  t.after(trunk.cleanup);
  const { workspace, branch } = await createWorkspace(trunk, "c");
  const { receipt: announced } = await startPreparation(
    trunk,
    workspace,
    identityC,
  );
  assert.equal(announced.status, "announced", JSON.stringify(announced));
  refineStoryC(workspace);
  const staged = await releasePreparation(workspace, identityC);
  assert.equal(staged.receipt.staged, "staged");
  const queue = await remoteFile(trunk, "main", backlogFile);
  const land = (options = {}) =>
    landWorktree({
      worktree: workspace,
      branch,
      defaultCheckout: trunk.integration,
      message,
      ...options,
    });
  return { trunk, workspace, announced, queue, land };
}

test("a refused landing keeps the assignment published, and the rerun release reports it committed with the result", async (t) => {
  const { trunk, workspace, announced, land } = await readyToLand(t);
  refusePushes(trunk);

  const refused = await land();
  assert.equal(refused.stopped, "publish", JSON.stringify(refused));
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    announced.allocation,
  );
  assert.notEqual(await remoteFile(trunk, "main", profileOf("Yui")), null);
  assert.doesNotMatch(await remoteFile(trunk, "main", seedC), /C is useful/);

  // The release is committed with the result, not yet published.
  const rerun = await releasePreparation(workspace, identityC);
  assert.equal(rerun.receipt.status, "release-staged");
  assert.equal(rerun.receipt.staged, "already-committed");
  assert.equal(rerun.receipt.allocation, announced.allocation);
});

test("a landing accepted with its response lost is recognized on rerun: the release reports already released, even after the story completes", async (t) => {
  const { trunk, workspace, announced, queue, land } = await readyToLand(t);
  const lost = loseNextResponse(trunk);

  // The workspace is retained, so the rerun happens in it. The push reports
  // a dropped connection, not an acceptance.
  await assert.rejects(land({ createdForWork: false }), /hung up/);
  assert.equal(lost(), true);
  const landed = await lsRemoteSha(trunk.origin, "refs/heads/main");
  assert.equal(
    await revParse(trunk.origin, `${landed}^`),
    announced.allocation,
  );
  assert.deepEqual((await remoteChanges(trunk, landed)).sort(), [
    `D\t${profileOf("Yui")}`,
    `M\t${seedC}`,
  ]);

  const release = await releasePreparation(workspace, identityC);
  assert.equal(release.code, 0, JSON.stringify(release.receipt));
  assert.equal(release.receipt.status, "already-released");
  assert.equal(release.receipt.endedBy, landed);
  assert.equal("successor" in release.receipt, false);

  assert.equal(await remoteFile(trunk, landed, backlogFile), queue);

  // A later completion does not turn this already-landed result into a
  // retained-draft stop: its assignment ended with the preparation landing.
  await git(
    trunk.integration,
    "pull",
    "--quiet",
    "--ff-only",
    "origin",
    "main",
  );
  await exec(
    process.execPath,
    [backlogCli, "complete", "--identity", identityC],
    {
      cwd: trunk.integration,
    },
  );
  await git(trunk.integration, "commit", "--quiet", "-am", "complete story C");
  await git(trunk.integration, "push", "--quiet", "origin", "HEAD:main");
  const afterCompletion = await releasePreparation(workspace, identityC);
  assert.equal(
    afterCompletion.code,
    0,
    JSON.stringify(afterCompletion.receipt),
  );
  assert.equal(afterCompletion.receipt.status, "already-released");
  assert.equal(afterCompletion.receipt.endedBy, landed);
});
