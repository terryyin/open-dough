// Admission from the linked worktree an agent was placed in, driven through
// the real startup CLI: one worktree holds the draft and is the owned
// workspace. It ends on its own branch at the published claim, without a
// second worktree or a leftover draft, and every refusal leaves its drafts in
// place.
import assert from "node:assert/strict";
import {
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { startRequest } from "../../../src/skills/dough-execute-plan/scripts/execution-start-request.mjs";
import { git, lsRemoteSha, revParse } from "./publication-test-fixtures.mjs";
import { startCliResult } from "./workspace-publication-fixtures.mjs";
import {
  appendSiblingElsewhere,
  changedPaths,
  draftLateStory,
  pushFromElsewhere,
  remoteText,
  storySection,
} from "./workspace-publication-admission-fixtures.mjs";

const output = async (checkout, ...args) =>
  (await git(checkout, ...args)).stdout;

const pendingChanges = (checkout) =>
  output(checkout, "status", "--porcelain", "-uall");

// An agent placed in linked worktree `placed` on `branch` drafts the late
// story there. `start` names that worktree in both roles.
async function placedAgent(t, { branch = "placed" } = {}) {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const placed = join(trunk.fixture, "placed");
  if (branch === "main") {
    await git(trunk.integration, "switch", "-qc", "elsewhere");
    await git(trunk.integration, "worktree", "add", "-q", placed, "main");
  } else await git(trunk.integration, "worktree", "add", "-qb", branch, placed);
  const story = draftLateStory({ integration: placed });
  const start = async ({ mode = "story-branch", integration = placed } = {}) =>
    (
      await startCliResult(trunk, mode, story.args, {
        integration,
        workspace: placed,
        branch,
      })
    ).receipt;
  return { trunk, placed, story, start };
}

test("a worktree admits the story drafted in it, without a leftover draft or a second worktree", async (t) => {
  const { trunk, placed, story, start } = await placedAgent(t);
  const worktrees = async () =>
    (await output(trunk.integration, "worktree", "list", "--porcelain")).match(
      /^worktree .*$/gm,
    );
  const before = await worktrees();
  const receipt = await start();
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  assert.equal(receipt.created, false);
  assert.deepEqual(receipt.admitted, [story.seedPath, story.planPath]);
  assert.deepEqual(receipt.withdrawn, [story.seedPath, story.planPath]);
  assert.deepEqual(receipt.kept, []);
  assert.deepEqual(receipt.maintenance, { result: "not applicable" });
  const sha = receipt.publishedSha;
  assert.equal(await lsRemoteSha(trunk.origin, "refs/heads/main"), sha);
  assert.deepEqual(await changedPaths(trunk, sha), [
    "A\t.planning/agents/yui-chan.json",
    `A\t${story.planPath}`,
    "M\t.planning/PRODUCT-BACKLOG.md",
    `M\t${story.seedPath}`,
  ]);
  assert.equal(await output(placed, "branch", "--show-current"), "placed\n");
  assert.equal(await revParse(placed, "HEAD"), sha);
  assert.equal(await pendingChanges(placed), "");
  assert.deepEqual(await worktrees(), before);
});

test("the same admission started again from its worktree answers the existing claim", async (t) => {
  const { placed, story, start } = await placedAgent(t);
  const { publishedSha: sha } = await start();
  const repeated = await start();
  assert.equal(repeated.status, "existing", JSON.stringify(repeated));
  assert.equal(repeated.publishedSha, sha);
  assert.deepEqual(repeated.withdrawn, [story.seedPath, story.planPath]);
  assert.deepEqual(repeated.kept, []);
  assert.deepEqual(repeated.maintenance, { result: "not applicable" });
  assert.equal(await revParse(placed, "HEAD"), sha);
  assert.equal(await pendingChanges(placed), "");
});

test("a worktree on the target branch, named through a link, admits its draft onto trunk advanced elsewhere", async (t) => {
  const { trunk, placed, start } = await placedAgent(t, { branch: "main" });
  const advanced = await pushFromElsewhere(
    trunk,
    "elsewhere.txt",
    () => "Published elsewhere.\n",
  );
  const linked = join(trunk.fixture, "linked");
  symlinkSync(placed, linked);
  const receipt = await start({ mode: "trunk", integration: linked });
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  assert.equal(receipt.startingRevision, advanced);
  assert.deepEqual(receipt.maintenance, { result: "not applicable" });
  const sha = receipt.publishedSha;
  assert.equal(await revParse(trunk.origin, `${sha}^`), advanced);
  assert.equal(await revParse(placed, "HEAD"), sha);
  assert.equal(await pendingChanges(placed), "");
});

// The placed agent also drafts a sibling story in the seed, before the late one.
function draftSibling({ placed, story }) {
  const file = join(placed, story.seedPath);
  const sibling = storySection(
    "sibling",
    "SEED-A#sibling",
    "Sibling",
    "Still being drafted.",
  );
  const drafted = readFileSync(file, "utf8").replace(
    '<a id="late">',
    `${sibling}\n<a id="late">`,
  );
  writeFileSync(file, drafted);
  return { file, drafted };
}

test("a sibling drafted in the admitted seed stays pending and unpublished", async (t) => {
  const agent = await placedAgent(t);
  const { trunk, placed, story, start } = agent;
  const { file, drafted } = draftSibling(agent);
  const receipt = await start();
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  assert.deepEqual(receipt.withdrawn, [story.seedPath, story.planPath]);
  const published = await remoteText(
    trunk,
    receipt.publishedSha,
    story.seedPath,
  );
  assert.ok(published.includes(story.section), published);
  assert.equal(published.includes("SEED-A#sibling"), false);
  assert.equal(readFileSync(file, "utf8"), drafted);
  assert.equal(await pendingChanges(placed), ` M ${story.seedPath}\n`);
});

test("a claim its commit hook refuses leaves the worktree as it was, ready to start again", async (t) => {
  const agent = await placedAgent(t);
  const { trunk, placed, start } = agent;
  const { file, drafted } = draftSibling(agent);
  const pending = await pendingChanges(placed);
  const hooks = join(trunk.fixture, "refusing-hooks");
  mkdirSync(hooks);
  const hook = join(hooks, "pre-commit");
  writeFileSync(hook, "#!/bin/sh\nexit 1\n", { mode: 0o755 });
  await git(placed, "config", "core.hooksPath", hooks);
  const refused = await start();
  assert.equal(refused.status, "claim-failed", JSON.stringify(refused));
  assert.equal(readFileSync(file, "utf8"), drafted);
  assert.equal(await pendingChanges(placed), pending);
  assert.equal(await revParse(placed, "HEAD"), trunk.trunkSha);

  rmSync(hook);
  const receipt = await start();
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
});

test("a worktree that cannot continue on fetched trunk is refused with its drafts and HEAD unchanged", async (t) => {
  const { trunk, placed, story, start } = await placedAgent(t);
  const refusedUnchanged = async (reason) => {
    const state = async () => [
      await revParse(placed, "HEAD"),
      await pendingChanges(placed),
      readFileSync(join(placed, story.seedPath), "utf8"),
      await lsRemoteSha(trunk.origin, "refs/heads/main"),
    ];
    const before = await state();
    const receipt = await start();
    assert.equal(receipt.status, "setup-failed", JSON.stringify(receipt));
    assert.match(receipt.recovery.error, reason);
    assert.deepEqual(await state(), before);
  };
  writeFileSync(join(placed, "unrelated.txt"), "pending\n");
  await refusedUnchanged(/pending-edit/);
  await git(placed, "add", "unrelated.txt");
  await git(placed, "commit", "-qm", "Work trunk lacks");
  await refusedUnchanged(/unpublished-commits/);
  await git(placed, "reset", "-q", "--keep", "HEAD^");
  await appendSiblingElsewhere(trunk, story.seedPath, "rival");
  // Git must refuse the overwrite even where merges stash edits by default.
  await git(placed, "config", "merge.autostash", "true");
  await refusedUnchanged(/would be overwritten by merge[^]*seeds\/A\.md/);
});

test("the main worktree is refused in both roles", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const story = draftLateStory(trunk);
  const { receipt } = await startCliResult(trunk, "trunk", story.args, {
    workspace: trunk.integration,
    branch: "main",
  });
  assert.equal(receipt.status, "invalid-request", JSON.stringify(receipt));
  assert.match(receipt.error, /main worktree/);
});

test("only an admission of its own drafts may name one worktree in both roles", () => {
  const shared = {
    integration: "/checkout",
    workspace: "/checkout/",
    branch: "placed",
    identity: "SEED-A#late",
    publisherId: "dana",
    mode: "story-branch",
    target: "main",
    link: "seeds/A.md#late",
    title: "Late story",
    pushAuthorized: true,
    workspaceAuthorized: true,
  };
  assert.equal(startRequest({ ...shared, admit: true }).ok, true);
  for (const kind of [
    {},
    { oneShot: true },
    { admit: true, carry: true },
    { admit: true, ownedDraft: "{}" },
  ]) {
    const refused = startRequest({ ...shared, ...kind });
    assert.equal(refused.status, "invalid-request", JSON.stringify(kind));
    assert.match(refused.error, /omit --integration/, JSON.stringify(kind));
  }
});
