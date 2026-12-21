// A worktree that admits the story drafted in it may hold other edits,
// driven through the real startup CLI: an untracked file, an unstaged edit
// and a staged file stay exactly as they were, outside the claim, and a start
// that could not keep one is refused before anything changes.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { git, revParse } from "./publication-test-fixtures.mjs";
import { pushFromElsewhere } from "./workspace-publication-admission-fixtures.mjs";
import {
  assertEditsKept,
  draftSibling,
  editBeside,
  pendingChanges,
  placedAgent,
  refusedUnchanged,
} from "./workspace-publication-admission-same-worktree-fixtures.mjs";
import {
  interruptFirstPush,
  lostPushResponse,
  profilePath,
  resumeArgs,
} from "./workspace-publication-startup-test-fixtures.mjs";

const backlog = ".planning/PRODUCT-BACKLOG.md";

const advanceElsewhere = (trunk) =>
  pushFromElsewhere(trunk, "elsewhere.txt", () => "Published elsewhere.\n");

for (const [when, advance] of [
  ["on unmoved trunk", ({ trunkSha }) => trunkSha],
  ["on trunk advanced elsewhere", advanceElsewhere],
])
  test(`edits beside the draft stay as they were, outside the claim, ${when}`, async (t) => {
    const agent = await placedAgent(t);
    const { trunk, placed, story, start } = agent;
    await editBeside(placed);
    const base = await advance(trunk);
    const receipt = await start();
    assert.equal(receipt.status, "published", JSON.stringify(receipt));
    assert.equal(receipt.startingRevision, base);
    assert.deepEqual(receipt.withdrawn, [story.seedPath, story.planPath]);
    await assertEditsKept(agent, receipt.publishedSha);
  });

test("a draft staged before the start ends committed", async (t) => {
  const { trunk, placed, story, start } = await placedAgent(t);
  await git(placed, "add", story.seedPath, story.planPath);
  await advanceElsewhere(trunk);
  const receipt = await start();
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  assert.deepEqual(receipt.withdrawn, [story.seedPath, story.planPath]);
  assert.equal(await revParse(placed, "HEAD"), receipt.publishedSha);
  assert.equal(await pendingChanges(placed), "");
});

test("an edit the start could not keep refuses it, naming the path", async (t) => {
  const agent = await placedAgent(t);
  const { trunk, placed, start } = agent;
  await editBeside(placed);
  // Behind trunk, a refusal that came too late would show in HEAD.
  await advanceElsewhere(trunk);

  const profile = join(placed, profilePath("Yui"));
  mkdirSync(dirname(profile), { recursive: true });
  writeFileSync(profile, "Mine.\n");
  await refusedUnchanged(agent, /claim writes \.planning\/agents\/yui-chan/);
  rmSync(profile);

  const entries = readFileSync(join(placed, backlog), "utf8");
  writeFileSync(join(placed, backlog), `${entries}\nMine.\n`);
  await refusedUnchanged(agent, /claim writes \.planning\/PRODUCT-BACKLOG\.md/);
  writeFileSync(join(placed, backlog), entries);

  await pushFromElsewhere(trunk, "trunk.txt", () => "Changed elsewhere.\n");
  await refusedUnchanged(agent, /would be overwritten by merge[^]*trunk\.txt/);

  writeFileSync(join(placed, "trunk.txt"), "base\n");
  const receipt = await start();
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
});

for (const { interruption, interrupt, resumedAs } of [
  {
    interruption: "after its claim commit, before the push",
    interrupt: async (trunk) => void (await interruptFirstPush(trunk)),
    resumedAs: "published",
  },
  {
    interruption: "after the push, its response lost",
    interrupt: (trunk) => lostPushResponse(trunk),
    resumedAs: "resumed",
  },
])
  test(`a start interrupted ${interruption} resumes with edits and a sibling draft pending`, async (t) => {
    const agent = await placedAgent(t);
    const { trunk, placed, story, start } = agent;
    const { file, drafted } = draftSibling(agent);
    await editBeside(placed);
    const env = await interrupt(trunk);
    const interrupted = await start({ env });
    assert.equal(
      interrupted.status,
      "unpublished",
      JSON.stringify(interrupted),
    );
    const { recovery } = interrupted;
    assert.equal(recovery.candidateSha, await revParse(placed, "HEAD"));
    const resumed = await start({ extra: resumeArgs(recovery) });
    assert.equal(resumed.status, resumedAs, JSON.stringify(resumed));
    assert.equal(resumed.publishedSha, recovery.candidateSha);
    assert.deepEqual(resumed.withdrawn, [story.seedPath, story.planPath]);
    await assertEditsKept(agent, resumed.publishedSha, {
      draftEdits: ` M ${story.seedPath}\n`,
    });
    assert.equal(readFileSync(file, "utf8"), drafted);
  });

test("a start killed between its claim commit and the index update resumes with only its other edits pending", async (t) => {
  const agent = await placedAgent(t);
  const { trunk, placed, story, start } = agent;
  await editBeside(placed);
  await interruptFirstPush(trunk);
  const { recovery } = await start();
  // The index such a kill leaves: the claim's paths as before its commit.
  const claimed = [backlog, profilePath("Yui"), story.seedPath, story.planPath];
  await git(placed, "reset", "-q", "HEAD^", "--", ...claimed);
  const resumed = await start({ extra: resumeArgs(recovery) });
  assert.equal(resumed.status, "published", JSON.stringify(resumed));
  assert.equal(resumed.publishedSha, recovery.candidateSha);
  await assertEditsKept(agent, resumed.publishedSha);
});
