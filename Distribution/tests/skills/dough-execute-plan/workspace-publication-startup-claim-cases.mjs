// Claim publication on a non-default remote, the installed CLI, and the
// workspace setup boundary. Each mode's accepted claim is proved by the
// journey it starts (workspace-publication-startup-journey-cases.mjs).
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { git, lsRemoteSha } from "./publication-test-fixtures.mjs";
import { startCliResult } from "./workspace-publication-fixtures.mjs";
import { exec } from "../../../src/skills/dough-execute-plan/scripts/publication-git.mjs";

test("startup resolves a non-default remote and trunk branch", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  await git(trunk.integration, "branch", "-m", "trunk");
  await git(trunk.integration, "remote", "rename", "origin", "upstream");
  await git(trunk.integration, "push", "upstream", "HEAD:refs/heads/trunk");
  const { receipt } = await startCliResult(trunk, "story-branch", [
    "--remote",
    "upstream",
    "--target",
    "trunk",
  ]);
  assert.equal(receipt.ok, true, JSON.stringify(receipt));
  // Supplied remote and target are invocation context, not echoed back.
  assert.equal("remote" in receipt, false);
  assert.equal("target" in receipt, false);
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/trunk"),
    receipt.publishedSha,
  );
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    trunk.trunkSha,
  );
});

test("candidate installation runs the startup CLI without source-tree imports", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const repository = resolve(
    fileURLToPath(new URL("../../../..", import.meta.url)),
  );
  await exec("bash", [
    join(repository, "install.sh"),
    "--target",
    trunk.integration,
    "--source",
    repository,
    "--platform",
    "codex",
  ]);
  const installed = join(
    trunk.integration,
    ".agents/skills/dough-execute-plan/scripts/execution-start.mjs",
  );
  assert.equal(existsSync(installed), true);
  const { receipt } = await startCliResult(trunk, "trunk", [], {
    cli: installed,
  });
  assert.equal(receipt.ok, true, JSON.stringify(receipt));
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    receipt.publishedSha,
  );
});

test("workspace setup failure preserves recovery context and leaves trunk unpublished", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const workspace = join(trunk.fixture, "start-trunk");
  writeFileSync(workspace, "not a directory\n");
  const { receipt } = await startCliResult(trunk, "trunk");
  assert.equal(receipt.status, "setup-failed", JSON.stringify(receipt));
  assert.equal(receipt.implemented, false);
  assert.equal(receipt.recovery.workspace, workspace);
  assert.match(receipt.recovery.error, /start-trunk|exists|Not a directory/i);
  assert.equal(readFileSync(workspace, "utf8"), "not a directory\n");
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    trunk.trunkSha,
  );
});
