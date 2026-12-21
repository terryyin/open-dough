// Trunk gains a commit between the claim commit and its push while a worktree
// admits the story drafted in it, driven through the real startup CLI: the
// claim is rebuilt on that commit with every other edit in place, or the start
// stops at its claim with nothing lost and resumes once its cause is settled.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { git, lsRemoteSha, revParse } from "./publication-test-fixtures.mjs";
import {
  appendSiblingElsewhere,
  assertAdmittedOnce,
  pushFromElsewhere,
  remoteText,
} from "./workspace-publication-admission-fixtures.mjs";
import {
  assertEditsKept,
  draftSibling,
  editBeside,
  heldState,
  output,
  pendingChanges,
  placedAgent,
} from "./workspace-publication-admission-same-worktree-fixtures.mjs";
import { identityB } from "./workspace-publication-fixtures.mjs";
import {
  assertPublishedAgent,
  holdFirstPush,
  profilePath,
  publishProfiles,
  resumeArgs,
} from "./workspace-publication-startup-test-fixtures.mjs";

// An agent placed on the branch whose first push `startDuring` holds.
const racingAgent = (t) => placedAgent(t, { branch: "exec/a" });

// Runs the start with its first push held while `rival` acts.
async function startDuring({ trunk, start }, rival) {
  const barrier = await holdFirstPush(trunk);
  const result = start();
  await barrier.awaitArrival({ result });
  await rival();
  barrier.release();
  return result;
}

const publishElsewhere = ({ trunk }) =>
  pushFromElsewhere(trunk, "elsewhere.txt", () => "Published elsewhere.\n");
const publishSeedSection = ({ trunk, story }) =>
  appendSiblingElsewhere(trunk, story.seedPath, "next");

// The claim at `sha` stands directly on the rival's commit.
const assertOnRival = async ({ trunk }, sha, rivalSha) =>
  assert.equal(await revParse(trunk.origin, `${sha}^`), rivalSha);

for (const { change, publish, rivalFile, rivalText } of [
  {
    change: "elsewhere",
    publish: publishElsewhere,
    rivalFile: "elsewhere.txt",
    rivalText: /Published elsewhere\./,
  },
  {
    change: "in another section of its seed",
    publish: publishSeedSection,
    rivalFile: ".planning/seeds/A.md",
    rivalText: /<a id="next"><\/a>/,
  },
])
  test(`a trunk change ${change} during the push leaves the draft published and nothing pending`, async (t) => {
    const agent = await racingAgent(t);
    const { trunk, placed, story } = agent;
    let rivalSha;
    const receipt = await startDuring(agent, async () => {
      rivalSha = await publish(agent);
    });
    assert.equal(receipt.status, "published", JSON.stringify(receipt));
    const sha = receipt.publishedSha;
    assert.equal(await lsRemoteSha(trunk.origin, "refs/heads/main"), sha);
    await assertOnRival(agent, sha, rivalSha);
    await assertAdmittedOnce(trunk, sha, story, "publisher-story-branch");
    assert.match(await remoteText(trunk, sha, rivalFile), rivalText);
    assert.equal(await revParse(placed, "HEAD"), sha);
    assert.equal(await output(placed, "branch", "--show-current"), "exec/a\n");
    assert.equal(await pendingChanges(placed), "");
  });

test("a trunk change during the push keeps every pending edit, a sibling draft included", async (t) => {
  const agent = await racingAgent(t);
  const { trunk, placed, story } = agent;
  const { file, drafted } = draftSibling(agent);
  await editBeside(placed);
  let rivalSha;
  const receipt = await startDuring(agent, async () => {
    rivalSha = await publishElsewhere(agent);
  });
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  const sha = receipt.publishedSha;
  await assertOnRival(agent, sha, rivalSha);
  await assertEditsKept(agent, sha, {
    draftEdits: ` M ${story.seedPath}\n`,
  });
  assert.equal(readFileSync(file, "utf8"), drafted);
  assert.doesNotMatch(
    await remoteText(trunk, sha, story.seedPath),
    /<a id="sibling">/,
  );
});

test("a rival taking the chosen agent name gives the claim the next one", async (t) => {
  const agent = await racingAgent(t);
  const { trunk, placed, story } = agent;
  await editBeside(placed);
  const receipt = await startDuring(agent, () =>
    publishProfiles(trunk, ["Yui"], identityB),
  );
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  assert.equal(receipt.agent, "Akiho-chan");
  await assertEditsKept(agent, receipt.publishedSha, { agent: "Akiho" });
  await assertPublishedAgent(placed, "Akiho", story.identity);
});

for (const { cause, hold, rival, status, reason, settle, agentName } of [
  {
    cause: "a file it edited",
    rival: ({ trunk }) =>
      pushFromElsewhere(trunk, "trunk.txt", () => "Changed elsewhere.\n"),
    status: "unpublished",
    reason: /would be overwritten by checkout[^]*trunk\.txt/,
    settle: ({ placed }) => writeFileSync(join(placed, "trunk.txt"), "base\n"),
  },
  {
    cause: "the seed holding a sibling draft",
    hold: draftSibling,
    rival: publishSeedSection,
    status: "unpublished",
    reason: /would be overwritten by checkout[^]*\.planning\/seeds\/A\.md/,
    settle: async ({ placed, story }) =>
      writeFileSync(
        join(placed, story.seedPath),
        await output(placed, "show", `HEAD:${story.seedPath}`),
      ),
  },
  {
    cause: "elsewhere, after the admitted plan was drafted further",
    rival(agent) {
      const { placed, story } = agent;
      writeFileSync(join(placed, story.planPath), "# Late plan\n\nMore.\n");
      return publishElsewhere(agent);
    },
    status: "unpublished",
    reason: /would be removed by checkout[^]*slice-plans\/late\/PLAN\.md/,
    settle: ({ placed, story }) =>
      writeFileSync(join(placed, story.planPath), story.plan),
  },
  {
    cause: "the agent name, with the next name's profile held",
    hold({ placed }) {
      const file = join(placed, profilePath("Akiho"));
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, "Mine.\n");
    },
    rival: ({ trunk }) => publishProfiles(trunk, ["Yui"], identityB),
    status: "setup-failed",
    reason: /the claim writes \.planning\/agents\/akiho-chan\.json/,
    settle: ({ placed }) => rmSync(join(placed, profilePath("Akiho"))),
    agentName: "Akiho-chan",
  },
  {
    cause: "elsewhere, with a hook refusing the rebuilt claim",
    hold: draftSibling,
    async rival(agent) {
      const hook = join(agent.trunk.fixture, "hooks/pre-commit");
      writeFileSync(hook, "#!/bin/sh\necho refused-by-hook >&2\nexit 1\n", {
        mode: 0o755,
      });
      await publishElsewhere(agent);
    },
    status: "unpublished",
    reason: /refused-by-hook/,
    settle: ({ trunk }) => rmSync(join(trunk.fixture, "hooks/pre-commit")),
  },
  {
    cause: "elsewhere, with the worktree moved past its claim",
    async rival(agent) {
      const empty = ["commit", "--allow-empty", "--only", "-qm", "Beyond."];
      await git(agent.placed, ...empty);
      await publishElsewhere(agent);
    },
    status: "unpublished",
    reason: /no longer stands at its claim/,
    settle: ({ placed }) => git(placed, "reset", "-q", "--soft", "HEAD^"),
  },
])
  test(`trunk changing ${cause}, during the push stops with nothing lost and resumes once settled`, async (t) => {
    const agent = await racingAgent(t);
    const { trunk, placed, start } = agent;
    await editBeside(placed);
    await hold?.(agent);
    let before;
    const stopped = await startDuring(agent, async () => {
      await rival(agent);
      before = await heldState(agent);
    });
    assert.equal(stopped.status, status, JSON.stringify(stopped));
    const { recovery } = stopped;
    assert.match(recovery.error, reason);
    assert.deepEqual(await heldState(agent), before);

    await settle(agent);
    assert.equal(await revParse(placed, "HEAD"), recovery.candidateSha);
    const rivalSha = await lsRemoteSha(trunk.origin, "refs/heads/main");
    const resumed = await start({ extra: resumeArgs(recovery) });
    assert.equal(resumed.status, "published", JSON.stringify(resumed));
    assert.equal(resumed.agent, agentName ?? "Yui-chan");
    await assertOnRival(agent, resumed.publishedSha, rivalSha);
    assert.equal(await revParse(placed, "HEAD"), resumed.publishedSha);
  });
