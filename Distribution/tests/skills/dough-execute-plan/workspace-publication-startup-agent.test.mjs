// The agent profile a real startup Take publishes. Which agent a Take selects
// on trunk, including the all-held refusal, is proved by
// agent-assignments.test.mjs and product-backlog-agent-rotation-cases.mjs.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { git, lsRemoteSha } from "./publication-test-fixtures.mjs";
import {
  identityA,
  startCliResult,
} from "./workspace-publication-fixtures.mjs";
import {
  coAuthors,
  configureDeveloper,
  developer,
} from "./workspace-publication-startup-test-fixtures.mjs";

async function remoteShow(trunk, ...args) {
  return (await git(trunk.origin, ...args)).stdout;
}

test("Take publishes the agent's profile and makes the agent the workspace author", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  await configureDeveloper(trunk.integration);
  const { receipt, workspace } = await startCliResult(trunk, "trunk", [
    "--host",
    "claude",
    "--model",
    "claude-opus-5-5",
  ]);
  assert.equal(receipt.ok, true, JSON.stringify(receipt));
  assert.equal(receipt.agent, "Yui-chan");
  // Ordinary configured authorship is not echoed; only the exception is.
  assert.equal("workspaceAuthorship" in receipt, false);
  assert.equal(
    await remoteShow(trunk, "show", "--name-status", "--format=", "main"),
    "M\t.planning/PRODUCT-BACKLOG.md\nA\t.planning/agents/yui-chan.json\n",
  );
  assert.deepEqual(
    JSON.parse(
      await remoteShow(trunk, "show", "main:.planning/agents/yui-chan.json"),
    ),
    {
      schemaVersion: 1,
      agent: "Yui-chan",
      email: "yui-chan@example.org",
      identity: identityA,
      mode: "trunk",
      branch: "origin/main",
      host: "claude",
      model: "claude-opus-5-5",
    },
  );
  const people = "--format=%an <%ae>|%cn <%ce>";
  assert.equal(
    (await remoteShow(trunk, "log", "-1", people, "main")).trim(),
    `Yui-chan <yui-chan@example.org>|${developer}`,
  );
  // The agent authors the Take; the configured developer is its co-author.
  assert.equal(await coAuthors(trunk.origin, "main"), developer);
  writeFileSync(join(workspace, "slice.txt"), "slice\n");
  await git(workspace, "add", "slice.txt");
  await git(workspace, "commit", "-m", "slice work");
  assert.equal(
    (await git(workspace, "log", "-1", people)).stdout.trim(),
    `Yui-chan <yui-chan@example.org>|${developer}`,
  );
  await git(trunk.integration, "commit", "--allow-empty", "-m", "integration");
  assert.equal(
    (await git(trunk.integration, "log", "-1", people)).stdout.trim(),
    `${developer}|${developer}`,
  );
  assert.equal(await coAuthors(trunk.integration, "HEAD"), "");
});

test("Take from a bare repository's linked worktree authors only the Take commit and leaves every checkout working", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  // The developer keeps a bare clone and works in its linked worktrees, so
  // the shared config sets core.bare=true.
  const bare = join(trunk.fixture, "bare.git");
  const checkout = join(trunk.fixture, "bare-main");
  await git(trunk.fixture, "clone", "--quiet", "--bare", trunk.origin, bare);
  await git(
    bare,
    "config",
    "remote.origin.fetch",
    "+refs/heads/*:refs/remotes/origin/*",
  );
  await git(bare, "config", "user.name", "Integration Checkout");
  await git(bare, "config", "user.email", "integration@example.test");
  await git(bare, "worktree", "add", "--quiet", checkout, "main");
  const { receipt, workspace } = await startCliResult(
    { ...trunk, integration: checkout },
    "trunk",
  );
  assert.equal(receipt.ok, true, JSON.stringify(receipt));
  assert.equal(receipt.agent, "Yui-chan");
  assert.equal(receipt.workspaceAuthorship, "not-configured");
  assert.equal(
    (
      await remoteShow(trunk, "log", "-1", "--format=%an <%ae>|%cn", "main")
    ).trim(),
    "Yui-chan <yui-chan@example.org>|Integration Checkout",
  );
  assert.equal(
    await coAuthors(trunk.origin, "main"),
    "Integration Checkout <integration@example.test>",
  );
  await git(workspace, "status");
  await git(checkout, "status");
  await assert.rejects(git(bare, "config", "extensions.worktreeConfig"));
});

test("Story Branch Mode Take publishes the branch its profile records and leaves unreported host and model unrecorded", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const { receipt } = await startCliResult(trunk, "story-branch");
  assert.equal(receipt.ok, true, JSON.stringify(receipt));
  assert.equal(receipt.agent, "Yui-chan");
  // Readers of the published profile find the branch it names on origin.
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/exec/story-branch"),
    receipt.publishedSha,
  );
  assert.deepEqual(
    JSON.parse(
      await remoteShow(trunk, "show", "main:.planning/agents/yui-chan.json"),
    ),
    {
      schemaVersion: 1,
      agent: "Yui-chan",
      email: "yui-chan@example.org",
      identity: identityA,
      mode: "story-branch",
      branch: "exec/story-branch",
    },
  );
});
