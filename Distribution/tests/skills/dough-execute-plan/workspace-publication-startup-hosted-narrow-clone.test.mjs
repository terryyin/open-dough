// A cloud host's clone that tracks only one branch takes work on the freshly
// fetched target, then publishes its story branch and integrates it.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { publishExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-publication.mjs";
import { publishHistoryPreservingCandidate } from "../../../src/skills/dough-execute-plan/scripts/history-preserving-publication.mjs";
import { trackOnly } from "./hosted-start-test-fixtures.mjs";
import {
  advanceOriginFromAnotherWriter,
  git,
  revParse,
} from "./publication-test-fixtures.mjs";
import {
  assertTakenOnceOn,
  branch,
  hostedClone,
  pinnedAt,
} from "./workspace-publication-startup-hosted-fixtures.mjs";

const increment = async (workspace, previouslyPublishedBase, file) => {
  writeFileSync(join(workspace, file), `${file}\n`);
  await git(workspace, "add", file);
  await git(workspace, "commit", "--quiet", "-m", file);
  const published = await publishExecutionIncrement({
    workspace,
    ...makeMe.anIncrementPublication
      .with({
        branch,
        previouslyPublishedBase,
        targetRef: `refs/heads/${branch}`,
      })
      .please(),
    validate: async () => ({ ok: true }),
  });
  const sha = await revParse(workspace, "HEAD");
  assert.equal(published.receipt?.sha, sha, JSON.stringify(published));
  return sha;
};

test("a clone tracking only main takes the work and publishes increments, also past one it has not fetched, then integrates the story branch", async (t) => {
  const { trunk, clone, workspace, start, pin } = await hostedClone(t);
  await trackOnly(clone, "main");
  const { receipt } = await start(pinnedAt(pin));
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  await assertTakenOnceOn(trunk, pin, receipt.publishedSha);

  const first = await increment(workspace, receipt.publishedSha, "one.txt");
  assert.equal(await revParse(trunk.origin, branch), first);
  // As in a clone that never learned of the branch's published tip.
  await git(clone, "update-ref", "-d", `refs/remotes/origin/${branch}`);
  const second = await increment(workspace, first, "two.txt");
  assert.equal(await revParse(trunk.origin, branch), second);
  assert.equal(await revParse(trunk.origin, "main"), receipt.publishedSha);

  const rival = await advanceOriginFromAnotherWriter(trunk.origin);
  const integrated = await publishHistoryPreservingCandidate({
    ownedWorkspace: workspace,
    publishedTip: second,
    branch,
  });
  const main = await revParse(trunk.origin, "main");
  assert.equal(integrated.receipt?.sha, main, JSON.stringify(integrated));
  for (const tip of [second, rival])
    await git(trunk.origin, "merge-base", "--is-ancestor", tip, main);
});

test("a clone tracking only another branch is refused a stale revision and takes the work on the fetched target", async (t) => {
  const { trunk, clone, start, pin: stale } = await hostedClone(t);
  await trackOnly(clone, "work");
  const pin = await advanceOriginFromAnotherWriter(trunk.origin);
  await git(trunk.origin, "branch", "work", pin);

  const refused = await start(pinnedAt(stale));
  assert.equal(refused.receipt.status, "hosted-revision-moved");
  assert.equal(refused.receipt.observedRevision, pin);

  const { receipt } = await start(pinnedAt(pin));
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  await git(trunk.origin, "branch", "-D", "work");
  await assertTakenOnceOn(trunk, pin, receipt.publishedSha);
});
