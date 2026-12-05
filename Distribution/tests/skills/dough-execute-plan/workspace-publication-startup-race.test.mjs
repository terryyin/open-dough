// Real command races against a bare remote and canonical prepared stories.
// Which claims a publisher owns is proved at the ownership contract
// (workspace-publication-ownership.test.mjs); a rival publisher's stop through
// claim publication in workspace-publication-race.test.mjs.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { git, lsRemoteSha, revParse } from "./publication-test-fixtures.mjs";
import { identityA, identityB } from "./workspace-publication-fixtures.mjs";
import { takenIdentities } from "../../../src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";
import {
  assertPublishedAgent,
  holdFirstPush,
  remoteProfiles,
  startProcess,
} from "./workspace-publication-startup-test-fixtures.mjs";

test("real startup commands replay distinct claims from one base without losing either", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const barrier = await holdFirstPush(trunk);
  const a = startProcess(trunk, "a", identityA);
  await barrier.awaitArrival(a);
  const b = await startProcess(trunk, "b", identityB).result;
  assert.equal(b.receipt.ok, true, JSON.stringify(b));
  barrier.release();
  const first = await a.result;
  assert.equal(first.receipt.ok, true, JSON.stringify(first));
  assert.equal(
    first.receipt.publishedSha,
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
  );
  const backlog = (
    await git(
      first.workspace,
      "show",
      "origin/main:.planning/PRODUCT-BACKLOG.md",
    )
  ).stdout;
  // The loser rebuilt its Take on the winner's trunk, so its entry follows.
  assert.deepEqual(takenIdentities(backlog), [identityB, identityA]);
  const log = (await git(first.workspace, "log", "--format=%B", "origin/main"))
    .stdout;
  assert.equal((log.match(/Claim-Publisher: publisher-a/g) ?? []).length, 1);
  assert.equal((log.match(/Claim-Publisher: publisher-b/g) ?? []).length, 1);
  assert.equal(b.receipt.agent, "Yui-chan");
  assert.equal(first.receipt.agent, "Akiho-chan");
  assert.deepEqual(await remoteProfiles(first.workspace), [
    ".planning/agents/akiho-chan.json",
    ".planning/agents/yui-chan.json",
  ]);
  await assertPublishedAgent(first.workspace, "Akiho", identityA);
  await assertPublishedAgent(first.workspace, "Yui", identityB);
});

test("selected source changed while the claim's push is held stops before replay", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const barrier = await holdFirstPush(trunk);
  const a = startProcess(trunk, "a", identityA);
  await barrier.awaitArrival(a);
  const path = join(trunk.integration, ".planning/seeds/A.md");
  const source = (
    await git(trunk.integration, "show", "HEAD:.planning/seeds/A.md")
  ).stdout;
  writeFileSync(path, source.replace("Execute A.", "Execute changed A."));
  await git(trunk.integration, "add", ".planning/seeds/A.md");
  await git(trunk.integration, "commit", "-m", "change selected source");
  await git(trunk.integration, "push", "origin", "HEAD:refs/heads/main");
  barrier.release();
  const result = await a.result;
  assert.equal(result.receipt.status, "source-refused");
  assert.equal(
    await revParse(result.workspace, "HEAD"),
    result.receipt.recovery.candidateSha,
  );
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    await revParse(trunk.integration, "HEAD"),
  );
});
