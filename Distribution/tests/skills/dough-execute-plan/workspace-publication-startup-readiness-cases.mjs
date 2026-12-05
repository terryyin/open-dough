// The real startup command reads readiness from published trunk: a story
// changed since its Ready assessment starts with one Taken claim and reports
// the change, beside a default checkout whose ready-looking local copy stays
// untouched. Readiness and dependency judgments are proved at the source
// reader (execution-source-eligibility.test.mjs).
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import {
  captureCheckout,
  git,
  lsRemoteSha,
} from "./publication-test-fixtures.mjs";
import {
  identityA,
  remoteBacklog,
  startCliResult,
} from "./workspace-publication-fixtures.mjs";
import { takenIdentities } from "../../../src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";

test("changed published Ready starts with one Taken claim beside a ready-looking local copy", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const seed = join(trunk.integration, ".planning/seeds/A.md");
  const assessed = readFileSync(seed, "utf8");
  writeFileSync(
    seed,
    assessed.replace("Execute A.", "Changed after assessment."),
  );
  await git(trunk.integration, "add", ".planning/seeds/A.md");
  await git(trunk.integration, "commit", "-m", "stale assessment");
  await git(trunk.integration, "push", "origin", "main");
  // The local copy is restored to the assessed bytes in the default
  // checkout's worktree and index.
  writeFileSync(seed, assessed);
  await git(trunk.integration, "add", ".planning/seeds/A.md");
  const local = {
    checkout: await captureCheckout(trunk.integration),
    seed: readFileSync(seed, "utf8"),
  };
  const { receipt, code, workspace } = await startCliResult(trunk, "trunk");
  assert.equal(code, 0, JSON.stringify(receipt));
  assert.equal(receipt.ok, true);
  assert.equal(receipt.changedSinceReview, true);
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    receipt.publishedSha,
  );
  assert.equal(existsSync(workspace), true);
  assert.equal(
    takenIdentities(await remoteBacklog(workspace)).filter(
      (id) => id === identityA,
    ).length,
    1,
  );
  const publishedSeed = (
    await git(workspace, "show", "origin/main:.planning/seeds/A.md")
  ).stdout;
  const assessmentBlock = (text) =>
    text.match(/```json dough-story-state\n[^`]+```/)[0];
  assert.equal(assessmentBlock(publishedSeed), assessmentBlock(assessed));
  assert.deepEqual(
    {
      checkout: await captureCheckout(trunk.integration),
      seed: readFileSync(seed, "utf8"),
    },
    local,
  );
});
