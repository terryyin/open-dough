// Accepted admission, driven through the real startup CLI, withdraws its
// drafts from the checkout that held them, whatever branch that is on, and
// reports a refresh only for a default checkout. Its result names each
// published draft as withdrawn or kept there. A repeated admission leaves a
// staged draft in place and withdraws it once the stage is released. Which
// drafts withdrawal restores or keeps is proved in
// execution-start-maintenance.test.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { git } from "./publication-test-fixtures.mjs";
import { startCliResult } from "./workspace-publication-fixtures.mjs";
import {
  admitArgs,
  draftLateStory,
  storySection,
  withFacts,
  writeDraft,
} from "./workspace-publication-admission-fixtures.mjs";
import {
  holdFirstPush,
  resumeArgs,
  startProcess,
} from "./workspace-publication-startup-test-fixtures.mjs";

function newDraft(trunk) {
  const identity = "SEED-N#slow";
  const link = "seeds/N.md#slow";
  const path = ".planning/seeds/N.md";
  const seed = withFacts(
    storySection("slow", identity, "Slow tests", "Speed up tests."),
    link,
    identity,
    "unselected",
  );
  writeDraft(trunk, path, seed);
  return {
    identity,
    path,
    seed,
    args: admitArgs(identity, link, "Slow tests"),
  };
}

const pendingChanges = async (checkout) =>
  (await git(checkout, "status", "--porcelain")).stdout;

test("admission from a linked worktree on its own branch leaves no draft there and reports no refresh", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const drafting = join(trunk.fixture, "drafting");
  await git(trunk.integration, "worktree", "add", "-qb", "drafting", drafting);
  const story = draftLateStory({ integration: drafting });
  const { receipt } = await startCliResult(trunk, "story-branch", story.args, {
    integration: drafting,
  });
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  assert.deepEqual(receipt.admitted, [story.seedPath, story.planPath]);
  assert.deepEqual(receipt.withdrawn, [story.seedPath, story.planPath]);
  assert.deepEqual(receipt.kept, []);
  assert.equal(await pendingChanges(drafting), "");
  assert.deepEqual(receipt.maintenance, { result: "not applicable" });
  assert.equal("earlierMaintenance" in receipt, false);
});

test("admission from the main checkout on a feature branch leaves no draft there and reports the unexpected branch", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  await git(trunk.integration, "switch", "-qc", "feature");
  const draft = newDraft(trunk);
  const { receipt } = await startCliResult(trunk, "trunk", draft.args);
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  assert.equal(await pendingChanges(trunk.integration), "");
  assert.deepEqual(receipt.maintenance, {
    result: "stopped",
    reason: "unexpected-branch",
  });
});

test("a plan edited while its admission is being published is reported kept beside the withdrawn seed until a resumed start withdraws it", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const story = draftLateStory(trunk);
  // The claim candidate is composed by the time its push is held.
  const push = await holdFirstPush(trunk);
  const start = startProcess(trunk, "a", story.identity, story.args);
  await push.awaitArrival(start);
  const edited = `${story.plan}\nOne more step.\n`;
  writeDraft(trunk, story.planPath, edited);
  push.release();
  const { receipt } = await start.result;
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  assert.deepEqual(receipt.admitted, [story.seedPath, story.planPath]);
  assert.deepEqual(receipt.withdrawn, [story.seedPath]);
  assert.deepEqual(receipt.kept, [story.planPath]);
  assert.equal(
    (await git(trunk.integration, "status", "--porcelain", "-uall")).stdout,
    `?? ${story.planPath}\n`,
  );
  assert.equal(
    readFileSync(join(trunk.integration, story.planPath), "utf8"),
    edited,
  );
  writeDraft(trunk, story.planPath, story.plan);
  const resumed = await startProcess(trunk, "a", story.identity, [
    ...story.args,
    ...resumeArgs(receipt),
  ]).result;
  assert.equal(resumed.receipt.status, "resumed", JSON.stringify(resumed));
  assert.deepEqual(resumed.receipt.withdrawn, [story.seedPath, story.planPath]);
  assert.deepEqual(resumed.receipt.kept, []);
  assert.equal(await pendingChanges(trunk.integration), "");
});

test("a repeated accepted admission withdraws its draft after staged content is released", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const draft = newDraft(trunk);
  await git(trunk.integration, "add", draft.path);
  const index = (await git(trunk.integration, "ls-files", "--stage")).stdout;
  const first = await startCliResult(trunk, "trunk", draft.args);
  assert.equal(first.receipt.status, "published", JSON.stringify(first));
  assert.deepEqual(first.receipt.withdrawn, []);
  assert.deepEqual(first.receipt.kept, [draft.path]);
  assert.equal(
    (await git(trunk.integration, "ls-files", "--stage")).stdout,
    index,
  );
  assert.equal(
    readFileSync(join(trunk.integration, draft.path), "utf8"),
    draft.seed,
  );
  // The caller releases only its own staged fixture content before recovery.
  await git(trunk.integration, "reset", "-q", "HEAD", "--", draft.path);
  const repeated = await startCliResult(trunk, "trunk", draft.args);
  assert.equal(repeated.receipt.status, "existing", JSON.stringify(repeated));
  assert.equal(repeated.receipt.publishedSha, first.receipt.publishedSha);
  assert.deepEqual(repeated.receipt.withdrawn, [draft.path]);
  assert.deepEqual(repeated.receipt.kept, []);
  assert.equal(await pendingChanges(trunk.integration), "");
  assert.equal(
    readFileSync(join(trunk.integration, draft.path), "utf8"),
    draft.seed,
  );
});
