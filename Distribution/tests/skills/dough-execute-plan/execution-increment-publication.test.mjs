// Git mechanics (not guidance-following): an owned repair pauses unfinished
// work through the CI repair stash CLI, publishes to the authorized target
// with the accepted SHA as its receipt, and restores that work afterwards.
// Native agent behavior is not this file.
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import {
  restoreRepairStash,
  saveRepairStash,
} from "../../../src/skills/dough-execute-plan/scripts/ci-repair-stash.mjs";
import { publishExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-publication.mjs";
import { git, lsRemoteSha, revParse } from "./publication-test-fixtures.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";

const trunkTarget = "refs/heads/main";

// A trunk.txt trunk commit and a workspace on exec/story one unpublished
// increment.txt commit ahead.
const trunkWithOneIncrement = makeMe.aRepository
  .withRevision("trunk", { files: { "trunk.txt": "base\n" } })
  .withWorkspace("exec/story", { from: "trunk" })
  .withUnpublishedRevision("increment", {
    files: { "increment.txt": "increment\n" },
  })
  .please();

test("an owned repair publishes without unfinished work and restores that work afterwards", async (t) => {
  const { origin, execution, trunkSha, cleanup } = await materializeRepository(
    trunkWithOneIncrement,
  );
  t.after(cleanup);

  const unfinished = "owned unfinished edit\n";
  writeFileSync(join(execution, "increment.txt"), `increment\n${unfinished}`);
  writeFileSync(
    join(execution, "unfinished-staged.txt"),
    "staged unfinished\n",
  );
  await git(execution, "add", "unfinished-staged.txt");
  writeFileSync(
    join(execution, "unfinished-untracked.txt"),
    "untracked unfinished\n",
  );

  const saved = await saveRepairStash({
    checkout: execution,
    label: "dough-execute-plan CI repair RUN_ID/ATTEMPT",
  });
  t.after(() =>
    rmSync(dirname(saved.record), { recursive: true, force: true }),
  );
  assert.equal(saved.status, "stashed");
  assert.equal(
    readFileSync(join(execution, "increment.txt"), "utf8"),
    "increment\n",
  );

  writeFileSync(join(execution, "repair.txt"), "owned repair\n");
  await git(execution, "add", "repair.txt");
  await git(execution, "commit", "-m", "owned repair");
  const repairSha = await revParse(execution, "HEAD");

  const published = await publishExecutionIncrement({
    workspace: execution,
    ...makeMe.anIncrementPublication
      .with({
        branch: "exec/story",
        previouslyPublishedBase: trunkSha,
        targetRef: trunkTarget,
      })
      .please(),
  });

  assert.equal(published.receipt.sha, repairSha);
  assert.deepEqual(published.receipt, { sha: repairSha, target: trunkTarget });
  assert.equal(await lsRemoteSha(origin, trunkTarget), repairSha);
  assert.equal(
    (await git(execution, "show", `${repairSha}:repair.txt`)).stdout,
    "owned repair\n",
  );
  assert.equal(
    (await git(execution, "show", `${repairSha}:increment.txt`)).stdout,
    "increment\n",
  );
  await assert.rejects(
    git(execution, "cat-file", "-e", `${repairSha}:unfinished-staged.txt`),
  );
  await assert.rejects(
    git(execution, "cat-file", "-e", `${repairSha}:unfinished-untracked.txt`),
  );

  const restored = await restoreRepairStash({ record: saved.record });
  assert.equal(restored.status, "resumed");
  assert.equal(
    readFileSync(join(execution, "increment.txt"), "utf8"),
    `increment\n${unfinished}`,
  );
  assert.equal(await revParse(execution, "HEAD"), repairSha);
  await assert.rejects(revParse(execution, "refs/stash"));
});
