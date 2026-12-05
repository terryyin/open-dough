// Delayed cleanup after the same name is reused for the same story: through
// the production commands, a release staged for the earlier assignment never
// lands as the end of the later one, even though both profiles hold
// identical bytes. Which allocation a workspace owns is decided in
// preparation-assignment-ownership.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  queuedRepositoryWithRoughStory,
  roughStoryC,
} from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { landWorktree } from "./dough-land-test-fixtures.mjs";
import {
  abandonPreparation,
  createWorkspace,
  git,
  identityC,
  lsRemoteSha,
  profileOf,
  refineStoryC,
  releasePreparation,
  remoteFile,
  seedC,
  startPreparation,
} from "./preparation-assignment-test-fixtures.mjs";
import { occupyAllBut } from "./preparation-assignment-recovery-fixtures.mjs";

const tool = ["--host", "claude", "--model", "claude-opus-5-5"];
const yui = profileOf("Yui");

test("a staged release that outlived its assignment is stopped before a landing could end the later allocation, and lands once restored", async (t) => {
  const trunk = await materializeRepository(
    queuedRepositoryWithRoughStory(roughStoryC).please(),
  );
  t.after(trunk.cleanup);
  // Assignment A of Yui stages its release with the refined seed, then the
  // developer abandons it instead.
  const first = await createWorkspace(trunk, "c1");
  const { receipt: a } = await startPreparation(
    trunk,
    first.workspace,
    identityC,
    tool,
  );
  assert.equal(a.agent, "Yui-chan", JSON.stringify(a));
  const bytesA = await remoteFile(trunk, "main", yui);
  refineStoryC(first.workspace);
  const staged = await releasePreparation(first.workspace, identityC);
  assert.equal(staged.receipt.status, "release-staged");
  const abandoned = await abandonPreparation(trunk, first.workspace, identityC);
  assert.equal(abandoned.receipt.status, "abandoned");
  // Every other name is held, so assignment B of the same story from a
  // second workspace reuses Yui with the same tool and model.
  await occupyAllBut(trunk, "Yui");
  const second = await createWorkspace(trunk, "c2");
  const { receipt: b } = await startPreparation(
    trunk,
    second.workspace,
    identityC,
    tool,
  );
  assert.equal(b.agent, "Yui-chan", JSON.stringify(b));
  assert.notEqual(b.allocation, a.allocation);
  assert.equal(await remoteFile(trunk, "main", yui), bytesA);
  const tip = await lsRemoteSha(trunk.origin, "refs/heads/main");

  const release = await releasePreparation(first.workspace, identityC);
  assert.equal(release.code, 1);
  assert.equal(release.receipt.status, "release-conflict");
  assert.equal(release.receipt.successor, b.allocation);
  assert.equal(await lsRemoteSha(trunk.origin, "refs/heads/main"), tip);

  // Following the stop, the developer takes the staged removal out of the
  // workspace, keeping the refined seed, then keeps.
  await git(
    first.workspace,
    "restore",
    "--staged",
    "--worktree",
    "--source=HEAD",
    "--",
    yui,
  );
  const restored = await releasePreparation(first.workspace, identityC);
  assert.equal(restored.receipt.status, "already-released");
  const landing = await landWorktree({
    worktree: first.workspace,
    branch: first.branch,
    defaultCheckout: trunk.integration,
  });
  assert.equal(landing.stopped, null, JSON.stringify(landing));
  const landed = await lsRemoteSha(trunk.origin, "refs/heads/main");
  assert.match(await remoteFile(trunk, landed, seedC), /C is useful/);
  assert.equal(
    (
      await git(
        trunk.origin,
        "log",
        "-1",
        "--format=%H",
        "--diff-filter=A",
        landed,
        "--",
        yui,
      )
    ).stdout.trim(),
    b.allocation,
  );
  assert.equal(
    (await git(trunk.origin, "diff", "--name-status", tip, landed)).stdout,
    `M\t${seedC}\n`,
  );
});
