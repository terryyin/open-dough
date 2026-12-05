// A resumed Story Branch claim publishes the execution branch its profile
// names. Resumed agent naming and authorship are proved in
// workspace-publication-startup-recovery.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { git, lsRemoteSha } from "./publication-test-fixtures.mjs";
import { identityA } from "./workspace-publication-fixtures.mjs";
import {
  resumeArgs,
  startProcess,
} from "./workspace-publication-startup-test-fixtures.mjs";

test("a resumed Story Branch claim publishes the branch its interrupted start left unpublished", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const first = await startProcess(trunk, "b", identityA).result;
  assert.equal(first.receipt.ok, true, JSON.stringify(first));
  // Interrupted after trunk accepted the Take, before the branch was pushed.
  await git(trunk.origin, "branch", "-D", "exec/b");
  const resumed = await startProcess(
    trunk,
    "b",
    identityA,
    resumeArgs(first.receipt),
  ).result;
  assert.equal(resumed.receipt.status, "resumed", JSON.stringify(resumed));
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/exec/b"),
    first.receipt.publishedSha,
  );
});
