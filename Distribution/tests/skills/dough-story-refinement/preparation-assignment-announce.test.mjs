// Preparation announcement through the production `start` command: what
// remote trunk holds at the announcement SHA, default-checkout refresh,
// continuation by a second preparation skill, and a rival taking the
// selected name. Which name is selected is decided in
// Distribution/tests/skills/dough-execute-plan/agent-assignments.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  queuedRepositoryWithRoughStory,
  roughStoryC,
} from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { renderAgentProfile } from "../../../src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import { configureDeveloper } from "../dough-execute-plan/workspace-publication-startup-test-fixtures.mjs";
import {
  backlogFile,
  createWorkspace,
  git,
  identityC,
  lsRemoteSha,
  profileOf,
  read,
  refineStoryC,
  remoteChanges,
  remoteCredit,
  remoteFile,
  remoteProfileNames,
  revParse,
  seedC,
  startPreparation,
  yuiCredited,
} from "./preparation-assignment-test-fixtures.mjs";
import { raceNextPush } from "./preparation-assignment-recovery-fixtures.mjs";
import { makeMe } from "../../support/makeMe.mjs";

test("the announcement publishes only the assignment before draft work, refreshes a clean default checkout, and a later preparation skill continues it", async (t) => {
  const trunk = await materializeRepository(
    queuedRepositoryWithRoughStory(roughStoryC).please(),
  );
  t.after(trunk.cleanup);
  const { workspace } = await createWorkspace(trunk, "c");
  await configureDeveloper(trunk.integration);
  const queue = await remoteFile(trunk, "main", backlogFile);

  const { code, receipt } = await startPreparation(
    trunk,
    workspace,
    identityC,
    ["--host", "claude", "--model", "claude-opus-5-5"],
  );
  assert.equal(code, 0, JSON.stringify(receipt));
  assert.equal(receipt.status, "announced");
  assert.equal(receipt.agent, "Yui-chan");
  const announced = receipt.publishedSha;
  assert.equal(await lsRemoteSha(trunk.origin, "refs/heads/main"), announced);
  assert.equal(receipt.allocation, announced);
  assert.equal(await revParse(trunk.origin, `${announced}^`), trunk.trunkSha);
  // The agent authors the announcement; the configured developer commits it
  // and is credited once as its co-author.
  assert.deepEqual(await remoteCredit(trunk, announced), yuiCredited);
  assert.deepEqual(await remoteChanges(trunk, announced), [
    "A\t.planning/agents/yui-chan.json",
  ]);
  assert.equal(await remoteFile(trunk, announced, backlogFile), queue);
  assert.deepEqual(
    JSON.parse(await remoteFile(trunk, announced, profileOf("Yui"))),
    {
      schemaVersion: 1,
      agent: "Yui-chan",
      email: "yui-chan@example.org",
      activity: "preparation",
      identity: identityC,
      host: "claude",
      model: "claude-opus-5-5",
    },
  );
  assert.equal(receipt.refresh.result, "advanced");
  assert.equal(await revParse(trunk.integration, "HEAD"), announced);

  // Refinement writes its draft; slice planning then starts in the same
  // workspace and keeps the assignment without publishing anything.
  refineStoryC(workspace);
  const draft = read(workspace, seedC);
  const again = await startPreparation(trunk, workspace, identityC, [
    "--host",
    "codex",
  ]);
  assert.equal(again.code, 0, JSON.stringify(again.receipt));
  assert.equal(again.receipt.status, "continued");
  assert.equal(again.receipt.agent, "Yui-chan");
  assert.equal(again.receipt.allocation, announced);
  assert.equal(await lsRemoteSha(trunk.origin, "refs/heads/main"), announced);
  assert.equal(read(workspace, seedC), draft);
  assert.doesNotMatch(await remoteFile(trunk, "main", seedC), /C is useful/);
});

test("when a rival claims the selected name during the push, the announcement is rebuilt on the new trunk under the next free name", async (t) => {
  const trunk = await materializeRepository(
    queuedRepositoryWithRoughStory(roughStoryC).please(),
  );
  t.after(trunk.cleanup);
  const { workspace } = await createWorkspace(trunk, "c");
  // Before the first push leaves, another developer publishes Yui-chan.
  const rivalYui = renderAgentProfile(
    makeMe.anAgentProfile
      .preparing({ name: "Yui", identity: "SEED-B#b" })
      .please(),
  );
  await raceNextPush(trunk, trunk.integration, {
    [profileOf("Yui")]: rivalYui,
  });

  const { receipt } = await startPreparation(trunk, workspace, identityC);
  assert.equal(receipt.status, "announced", JSON.stringify(receipt));
  assert.equal(receipt.agent, "Akiho-chan");
  const tip = await lsRemoteSha(trunk.origin, "refs/heads/main");
  assert.equal(receipt.publishedSha, tip);
  assert.deepEqual(await remoteChanges(trunk, tip), [
    "A\t.planning/agents/akiho-chan.json",
  ]);
  assert.equal(await remoteFile(trunk, "main", profileOf("Yui")), rivalYui);
  assert.equal(await revParse(workspace, "HEAD"), tip);
});

test("an announcement whose committer is the agent itself is refused before anything is published or committed", async (t) => {
  const trunk = await materializeRepository(
    queuedRepositoryWithRoughStory(roughStoryC).please(),
  );
  t.after(trunk.cleanup);
  const { workspace } = await createWorkspace(trunk, "c");
  await git(trunk.integration, "config", "user.name", "Yui-chan");
  await git(trunk.integration, "config", "user.email", "yui-chan@example.org");
  const head = await revParse(workspace, "HEAD");

  const { code, receipt } = await startPreparation(trunk, workspace, identityC);
  assert.equal(code, 1, JSON.stringify(receipt));
  assert.equal(receipt.status, "developer-identity-refused");
  assert.match(receipt.error, /agent's own/);
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    trunk.trunkSha,
  );
  assert.deepEqual(await remoteProfileNames(trunk), []);
  assert.equal(await revParse(workspace, "HEAD"), head);
  assert.equal((await git(workspace, "status", "--porcelain")).stdout, "");

  // Once a developer is configured, the same workspace announces normally.
  await configureDeveloper(trunk.integration);
  const again = await startPreparation(trunk, workspace, identityC);
  assert.equal(
    again.receipt.status,
    "announced",
    JSON.stringify(again.receipt),
  );
  assert.deepEqual(await remoteCredit(trunk, "main"), yuiCredited);
});
