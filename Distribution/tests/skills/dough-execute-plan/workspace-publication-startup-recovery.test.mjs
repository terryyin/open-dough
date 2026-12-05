// Interrupted and uncertain starts recover without duplicating an owned claim.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import {
  assertCheckoutUnchanged,
  captureCheckout,
  git,
  lsRemoteSha,
  revParse,
} from "./publication-test-fixtures.mjs";
import { identityA, identityB } from "./workspace-publication-fixtures.mjs";
import { busyCheckout } from "./default-checkout-test-fixtures.mjs";
import { takenIdentities } from "../../../src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";
import {
  advanceRemote,
  assertPublishedAgent,
  interruptFirstPush,
  lostPushResponse,
  profilePath,
  remoteProfiles,
  resumeArgs,
  startProcess,
} from "./workspace-publication-startup-test-fixtures.mjs";

const akiho = "Akiho-chan <akiho-chan@example.org>";

// Another agent already holds Yui-chan, so the claim under test is Akiho's.
function repositoryHoldingYui() {
  return queuedReadyRepository().withRevision("hold Yui", {
    agentProfiles: [
      makeMe.anAgentProfile
        .executing({ name: "Yui", identity: identityB })
        .please(),
    ],
  });
}

async function workspaceCommitAuthor(workspace) {
  writeFileSync(join(workspace, "slice.txt"), "slice\n");
  await git(workspace, "add", "slice.txt");
  await git(workspace, "commit", "--quiet", "-m", "slice after resume");
  return (
    await git(workspace, "log", "-1", "--format=%an <%ae>")
  ).stdout.trim();
}

test("a pre-push interruption in a busy checkout returns compact recovery that resumes without another Take and restores its agent's authorship", async (t) => {
  const trunk = await materializeRepository(repositoryHoldingYui().please());
  t.after(trunk.cleanup);
  await busyCheckout(trunk, 1);
  await interruptFirstPush(trunk);
  const before = await captureCheckout(trunk.integration);
  const interrupted = await startProcess(trunk, "a", identityA).result;
  assert.equal(interrupted.code, 1);
  assert.equal(interrupted.receipt.status, "unpublished");
  assert.deepEqual(interrupted.receipt.maintenance, {
    result: "deferred",
    reason: "pending-edit",
  });
  assert.doesNotMatch(
    JSON.stringify(interrupted.receipt),
    /staged\.txt|unrelated patch/,
  );
  const { recovery } = interrupted.receipt;
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    recovery.startingRevision,
  );
  assert.equal(
    recovery.startingRevision,
    await revParse(trunk.integration, "HEAD"),
  );
  assert.equal(
    recovery.candidateSha,
    await revParse(interrupted.workspace, "HEAD"),
  );
  const { workspace } = interrupted;
  await git(workspace, "config", "--worktree", "--unset", "author.name");
  await git(workspace, "config", "--worktree", "--unset", "author.email");
  const resumed = await startProcess(
    trunk,
    "a",
    identityA,
    resumeArgs(recovery),
  ).result;
  assert.equal(resumed.receipt.ok, true, JSON.stringify(resumed));
  assert.equal(resumed.receipt.created, false);
  assert.equal(resumed.receipt.agent, "Akiho-chan");
  assert.equal(resumed.receipt.publishedSha, recovery.candidateSha);
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    recovery.candidateSha,
  );
  const log = (
    await git(resumed.workspace, "log", "--format=%B", "origin/main")
  ).stdout;
  assert.equal((log.match(/Claim-Publisher: publisher-a/g) ?? []).length, 1);
  assertCheckoutUnchanged(before, await captureCheckout(trunk.integration));
  await git(workspace, "fetch", "origin");
  assert.deepEqual(await remoteProfiles(workspace), [
    ".planning/agents/akiho-chan.json",
    ".planning/agents/yui-chan.json",
  ]);
  await assertPublishedAgent(workspace, "Akiho", identityA);
  assert.equal(await workspaceCommitAuthor(workspace), akiho);
});

test("a claim made without a profile resumes without naming an agent", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  await interruptFirstPush(trunk);
  const interrupted = await startProcess(trunk, "a", identityA).result;
  assert.equal(interrupted.receipt.status, "unpublished");
  const { workspace } = interrupted;
  // Rebuild the retained claim as one made before profiles existed.
  await git(workspace, "rm", "--quiet", profilePath("Yui"));
  await git(workspace, "commit", "--quiet", "--amend", "--no-edit");
  const legacy = await revParse(workspace, "HEAD");
  const resumed = await startProcess(
    trunk,
    "a",
    identityA,
    resumeArgs({ ...interrupted.receipt.recovery, candidateSha: legacy }),
  ).result;
  assert.equal(resumed.receipt.ok, true, JSON.stringify(resumed));
  assert.equal(resumed.receipt.publishedSha, legacy);
  assert.equal("agent" in resumed.receipt, false);
  await git(workspace, "fetch", "origin");
  assert.deepEqual(await remoteProfiles(workspace), [""]);
});

test("lost push response and later remote descendant resume as owned without another push, naming its agent and restoring missing worktree config", async (t) => {
  const trunk = await materializeRepository(repositoryHoldingYui().please());
  t.after(trunk.cleanup);
  const first = await startProcess(
    trunk,
    "a",
    identityA,
    [],
    lostPushResponse(trunk),
  ).result;
  assert.equal(first.receipt.ok, true, JSON.stringify(first));
  assert.equal(first.receipt.status, "resumed");
  assert.equal(first.receipt.agent, "Akiho-chan");
  const accepted = first.receipt.publishedSha;
  await git(trunk.integration, "fetch", "origin");
  await git(trunk.integration, "merge", "--ff-only", "origin/main");
  await advanceRemote(trunk, "later.txt");
  const descendant = await lsRemoteSha(trunk.origin, "refs/heads/main");
  await git(
    trunk.integration,
    "config",
    "--unset",
    "extensions.worktreeConfig",
  );
  const resumed = await startProcess(
    trunk,
    "a",
    identityA,
    resumeArgs(first.receipt),
  ).result;
  assert.equal(resumed.receipt.ok, true, JSON.stringify(resumed));
  assert.equal(resumed.receipt.status, "resumed");
  assert.equal(resumed.receipt.publishedSha, accepted);
  assert.equal(resumed.receipt.agent, "Akiho-chan");
  assert.equal(await lsRemoteSha(trunk.origin, "refs/heads/main"), descendant);
  assert.equal(
    (
      await git(trunk.integration, "config", "extensions.worktreeConfig")
    ).stdout.trim(),
    "true",
  );
  assert.equal(await workspaceCommitAuthor(first.workspace), akiho);
  const log = (
    await git(trunk.integration, "log", "--format=%B", "origin/main")
  ).stdout;
  assert.equal((log.match(/Claim-Publisher: publisher-a/g) ?? []).length, 1);
});

test("a second remote race stops after one replay and preserves the rewritten candidate", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const later = join(trunk.fixture, "later");
  await git(trunk.integration, "clone", trunk.origin, later);
  await git(later, "config", "user.name", "Later Writer");
  await git(later, "config", "user.email", "later@example.test");
  const bin = join(trunk.fixture, "bin");
  const count = join(trunk.fixture, "push-count");
  mkdirSync(bin);
  writeFileSync(
    join(bin, "git"),
    `#!/bin/sh\nset -e\nif [ "$1" = push ]; then\n  n=0\n  [ -f '${count}' ] && n=$(cat '${count}')\n  n=$((n + 1))\n  echo "$n" > '${count}'\n  /usr/bin/git -C '${later}' fetch origin >/dev/null 2>&1\n  /usr/bin/git -C '${later}' merge --ff-only origin/main >/dev/null 2>&1\n  echo "$n" > "${later}/advance-$n.txt"\n  /usr/bin/git -C '${later}' add "advance-$n.txt"\n  /usr/bin/git -C '${later}' commit -qm "advance $n"\n  /usr/bin/git -C '${later}' push -q origin HEAD:main\nfi\nexec /usr/bin/git "$@"\n`,
    { mode: 0o755 },
  );
  const result = await startProcess(trunk, "a", identityA, [], {
    ...process.env,
    PATH: `${bin}:${process.env.PATH}`,
  }).result;
  assert.equal(
    result.receipt.status,
    "unpublished",
    `${JSON.stringify(result)}; pushes=${existsSync(count) ? readFileSync(count, "utf8") : "none"}`,
  );
  assert.equal(readFileSync(count, "utf8").trim(), "2", JSON.stringify(result));
  assert.equal(
    await revParse(result.workspace, "HEAD"),
    result.receipt.recovery.candidateSha,
  );
  const remote = await lsRemoteSha(trunk.origin, "refs/heads/main");
  assert.notEqual(remote, result.receipt.recovery.candidateSha);
  await git(result.workspace, "fetch", "origin");
  assert.deepEqual(
    takenIdentities(
      (
        await git(
          result.workspace,
          "show",
          "origin/main:.planning/PRODUCT-BACKLOG.md",
        )
      ).stdout,
    ),
    [],
  );
});
