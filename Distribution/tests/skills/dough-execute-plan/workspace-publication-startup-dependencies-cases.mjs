// The real startup command checks published dependency agreements before
// creating a workspace/claim. No native process can be launched on refusal.
// Which agreements refuse which starts is proved at the source reader
// (execution-source-eligibility.test.mjs).
import assert from "node:assert/strict";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  queuedReadyRepository,
  queuedSeedWithDependency,
  storyA,
} from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { readDependencies } from "../../support/story-dependencies-fixture.mjs";
import { git, lsRemoteSha } from "./publication-test-fixtures.mjs";
import {
  identityB,
  startCliResult,
} from "./workspace-publication-fixtures.mjs";
import { takenIdentities } from "../../../src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";
import {
  consumer,
  projectOf,
  supplier,
} from "./workspace-publication-dependency-fixtures.mjs";

test("published blocker refuses start beside a stale ready local copy", async (t) => {
  const seedPath = ".planning/seeds/A.md";
  const waiting = makeMe.aSupplierAgreement
    .with({ supplier, state: "waiting" })
    .please();
  const trunk = await materializeRepository(
    queuedReadyRepository()
      .withRevision("published blocker", {
        message: "record prerequisite",
        files: { [seedPath]: queuedSeedWithDependency(storyA, waiting) },
      })
      .please(),
  );
  t.after(trunk.cleanup);
  const { stdout: stale } = await git(
    trunk.origin,
    "show",
    `${trunk.revisions.base}:${seedPath}`,
  );
  const facts = await readDependencies(projectOf(trunk), consumer);
  assert.equal(facts.blocking[0].supplier.identity, identityB);
  writeFileSync(join(trunk.integration, seedPath), stale);
  const result = await startCliResult(trunk, "story-branch");
  assert.equal(result.code, 1, JSON.stringify(result));
  assert.equal(result.receipt.status, "source-refused");
  assert.match(result.receipt.error, /execution is blocked by SEED-B#b/);
  assert.match(result.receipt.error, /normal reconciliation cannot supply/);
  assert.match(result.receipt.error, /completion condition/);
  assert.equal(existsSync(result.workspace), false);
  assert.equal(
    await lsRemoteSha(trunk.origin, "refs/heads/main"),
    trunk.trunkSha,
  );
  assert.deepEqual(
    takenIdentities(
      (await git(trunk.origin, "show", "main:.planning/PRODUCT-BACKLOG.md"))
        .stdout,
    ),
    [],
  );
  assert.equal(
    (
      await git(
        trunk.origin,
        "ls-tree",
        "--name-only",
        "main",
        ".planning/agents/",
      )
    ).stdout,
    "",
  );
  assert.equal(
    await lsRemoteSha(trunk.origin, `refs/heads/${result.branch}`),
    "",
  );
});
