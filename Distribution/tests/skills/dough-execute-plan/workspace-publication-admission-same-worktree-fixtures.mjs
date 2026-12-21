// An agent placed in a linked worktree that holds its draft and is its owned
// workspace: the worktree, the drafts and other edits it holds, and what a
// refused start must leave as it was. Shared by the same-worktree admission
// tests.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { snapshot } from "./default-checkout-test-fixtures.mjs";
import { git } from "./publication-test-fixtures.mjs";
import { startCliResult } from "./workspace-publication-fixtures.mjs";
import {
  draftLateStory,
  storySection,
} from "./workspace-publication-admission-fixtures.mjs";

export const output = async (checkout, ...args) =>
  (await git(checkout, ...args)).stdout;

export const pendingChanges = (checkout) =>
  output(checkout, "status", "--porcelain", "-uall");

// An agent placed in linked worktree `placed` on `branch` drafts the late
// story there. `start` names that worktree in both roles; `extra` adds flags
// such as a resume's.
export async function placedAgent(t, { branch = "placed" } = {}) {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const placed = join(trunk.fixture, "placed");
  if (branch === "main") {
    await git(trunk.integration, "switch", "-qc", "elsewhere");
    await git(trunk.integration, "worktree", "add", "-q", placed, "main");
  } else await git(trunk.integration, "worktree", "add", "-qb", branch, placed);
  const story = draftLateStory({ integration: placed });
  const start = async ({
    mode = "story-branch",
    integration = placed,
    extra = [],
    env = process.env,
  } = {}) =>
    (
      await startCliResult(trunk, mode, [...story.args, ...extra], {
        integration,
        workspace: placed,
        branch,
        env,
      })
    ).receipt;
  return { trunk, placed, story, start };
}

// The placed agent also drafts a sibling story in the seed, before the late one.
export function draftSibling({ placed, story }) {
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

// What a refused start must leave: the repository's state and the text of every
// untracked file in the worktree.
async function heldState({ trunk, placed }) {
  const listed = await output(placed, "ls-files", "--others", "-z");
  const untracked = listed.split("\0").filter(Boolean);
  return {
    ...(await snapshot(placed, trunk.origin)),
    untracked: untracked.map((path) => [
      path,
      readFileSync(join(placed, path), "utf8"),
    ]),
  };
}

// The start is refused for `reason`, leaving the worktree's HEAD, index and
// files, and remote trunk, as they were.
export async function refusedUnchanged(agent, reason) {
  const before = await heldState(agent);
  const receipt = await agent.start();
  assert.equal(receipt.status, "setup-failed", JSON.stringify(receipt));
  assert.match(receipt.recovery.error, reason);
  assert.deepEqual(await heldState(agent), before);
}
