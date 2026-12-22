// A cloud host's execution start when the target moves past the revision its
// launch verified, or a push goes unanswered: the Take is made once on that
// revision, with its story branch, or not at all.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import {
  loseOriginDuringNextPush,
  raceNextPush,
} from "../dough-story-refinement/preparation-assignment-recovery-fixtures.mjs";
import { branchesOf, standing } from "./hosted-start-test-fixtures.mjs";
import {
  advanceOriginFromAnotherWriter,
  captureCheckout,
  git,
  lsRemoteSha,
  revParse,
} from "./publication-test-fixtures.mjs";
import {
  assertTakenOnceOn,
  branch,
  hostedClone,
  pinnedAt,
} from "./workspace-publication-startup-hosted-fixtures.mjs";
import { resumeArgs } from "./workspace-publication-startup-test-fixtures.mjs";

// The refusal names both revisions, and origin gained only the rival's commit.
async function assertRefusedFor(receipt, { trunk, pin }, rival) {
  assert.equal(
    receipt.status,
    "hosted-revision-moved",
    JSON.stringify(receipt),
  );
  assert.equal(receipt.requestedRevision, pin);
  assert.equal(receipt.observedRevision, rival);
  assert.equal(await revParse(trunk.origin, `${rival}^`), pin);
  assert.equal(await branchesOf(trunk.origin), `refs/heads/main ${rival}\n`);
}

// A start whose push leaves its fate unknown, and its recovery coordinates.
async function interruptedStart(hosted, lost) {
  const restore = loseOriginDuringNextPush(hosted.trunk, lost);
  const { receipt } = await hosted.start(pinnedAt(hosted.pin));
  restore();
  assert.equal(receipt.status, "unpublished", JSON.stringify(receipt));
  assert.equal(receipt.requestedRevision, hosted.pin);
  assert.equal(receipt.observedRevision, hosted.pin);
  return receipt.recovery;
}

// Both documented ways to run an interrupted start again.
const retries = [
  ["the same command", () => []],
  ["its recovery coordinates", resumeArgs],
];

test("a target that moved past the requested revision is refused with both revisions, on a retry too", async (t) => {
  const hosted = await hostedClone(t);
  const { trunk, workspace, start, pin } = hosted;
  const rival = await advanceOriginFromAnotherWriter(trunk.origin);
  const before = await standing(hosted);
  for (const attempt of ["first", "retry"]) {
    const { code, receipt } = await start(pinnedAt(pin));
    assert.equal(code, 1, attempt);
    await assertRefusedFor(receipt, hosted, rival);
    assert.deepEqual(await standing(hosted), before);
    assert.equal(existsSync(workspace), false);
  }
});

for (const [kind, existing] of [
  ["a workspace it created", false],
  ["an existing workspace", true],
])
  test(`another writer publishing between the start's fetch and its push refuses the Take from ${kind}`, async (t) => {
    const hosted = await hostedClone(t);
    const { trunk, clone, workspace, start, pin } = hosted;
    if (existing)
      await git(clone, "worktree", "add", "-q", "-b", branch, workspace, pin);
    const found = existing && (await captureCheckout(workspace));
    await raceNextPush(trunk, clone, { "rival.txt": "their work\n" });
    const before = await standing(hosted);

    const { code, receipt } = await start(pinnedAt(pin));
    assert.equal(code, 1, JSON.stringify(receipt));
    const rival = await revParse(trunk.origin, "main");
    await assertRefusedFor(receipt, hosted, rival);
    assert.equal("cleanupError" in receipt, false);
    const { clone: branches, worktrees } = await standing(hosted);
    assert.deepEqual(
      { branches, worktrees },
      { branches: before.clone, worktrees: before.worktrees },
    );
    assert.equal(existsSync(workspace), existing);
    if (existing) assert.deepEqual(await captureCheckout(workspace), found);
  });

for (const [way, argsOf] of retries) {
  test(`an accepted Take whose response was lost is recovered by ${way}, with its story branch, after another writer advanced the target`, async (t) => {
    const hosted = await hostedClone(t);
    const { trunk, start, pin } = hosted;
    const recovery = await interruptedStart(hosted, { accepted: true });
    assert.equal(await revParse(trunk.origin, "main"), recovery.candidateSha);
    const rival = await advanceOriginFromAnotherWriter(trunk.origin);

    const { receipt } = await start([...pinnedAt(pin), ...argsOf(recovery)]);
    assert.equal(receipt.status, "resumed", JSON.stringify(receipt));
    assert.equal(receipt.publishedSha, recovery.candidateSha);
    assert.equal(receipt.requestedRevision, pin);
    assert.equal(await revParse(trunk.origin, "main"), rival);
    await assertTakenOnceOn(trunk, pin, recovery.candidateSha);
  });

  for (const accepted of [true, false])
    test(`a Take whose story branch push was ${accepted ? "accepted" : "never received"} without an answer gets its branch by ${way}`, async (t) => {
      const hosted = await hostedClone(t);
      const { trunk, start, pin } = hosted;
      const recovery = await interruptedStart(hosted, { accepted, branch });
      assert.equal(
        await lsRemoteSha(trunk.origin, `refs/heads/${branch}`),
        accepted ? recovery.candidateSha : "",
      );
      await advanceOriginFromAnotherWriter(trunk.origin);

      const { receipt } = await start([...pinnedAt(pin), ...argsOf(recovery)]);
      assert.equal(receipt.status, "resumed", JSON.stringify(receipt));
      await assertTakenOnceOn(trunk, pin, recovery.candidateSha);
    });

  test(`a Take origin never received is published as the same commit by ${way}`, async (t) => {
    const hosted = await hostedClone(t);
    const { trunk, start, pin } = hosted;
    const recovery = await interruptedStart(hosted, { accepted: false });
    assert.equal(await revParse(trunk.origin, "main"), pin);

    const { receipt } = await start([...pinnedAt(pin), ...argsOf(recovery)]);
    assert.equal(receipt.status, "published", JSON.stringify(receipt));
    assert.equal(receipt.publishedSha, recovery.candidateSha);
    await assertTakenOnceOn(trunk, pin, recovery.candidateSha);
  });

  test(`a Take origin never received is withdrawn by ${way} once the target moved`, async (t) => {
    const hosted = await hostedClone(t);
    const { trunk, workspace, start, pin } = hosted;
    const recovery = await interruptedStart(hosted, { accepted: false });
    const rival = await advanceOriginFromAnotherWriter(trunk.origin);

    const { receipt } = await start([...pinnedAt(pin), ...argsOf(recovery)]);
    await assertRefusedFor(receipt, hosted, rival);
    assert.equal(existsSync(workspace), false);
  });
}

test("a lost story branch is restored from the clone when the Take's workspace is gone", async (t) => {
  const hosted = await hostedClone(t);
  const { trunk, clone, workspace, start, pin } = hosted;
  const { candidateSha } = await interruptedStart(hosted, {
    accepted: false,
    branch,
  });
  await git(clone, "worktree", "remove", "--force", workspace);

  const { receipt } = await start(pinnedAt(pin));
  assert.equal(receipt.status, "existing", JSON.stringify(receipt));
  assert.equal(receipt.publishedSha, candidateSha);
  await assertTakenOnceOn(trunk, pin, candidateSha);
});

test("a retried Take another writer overtakes is refused with its workspace removed", async (t) => {
  const hosted = await hostedClone(t);
  const { trunk, clone, workspace, start, pin } = hosted;
  await interruptedStart(hosted, { accepted: false });
  await raceNextPush(trunk, clone, { "rival.txt": "their work\n" });

  const { receipt } = await start(pinnedAt(pin));
  await assertRefusedFor(receipt, hosted, await revParse(trunk.origin, "main"));
  assert.equal(existsSync(workspace), false);
});
