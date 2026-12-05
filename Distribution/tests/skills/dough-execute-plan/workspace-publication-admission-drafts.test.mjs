// A repeated accepted admission, driven through the real startup CLI, leaves
// a staged draft in place and withdraws it once the stage is released. Which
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
  storySection,
  withFacts,
  writeDraft,
} from "./workspace-publication-admission-fixtures.mjs";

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

test("a repeated accepted admission withdraws its draft after staged content is released", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const draft = newDraft(trunk);
  await git(trunk.integration, "add", draft.path);
  const index = (await git(trunk.integration, "ls-files", "--stage")).stdout;
  const first = await startCliResult(trunk, "trunk", draft.args);
  assert.equal(first.receipt.status, "published", JSON.stringify(first));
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
  assert.equal(
    (await git(trunk.integration, "status", "--porcelain")).stdout,
    "",
  );
  assert.equal(
    readFileSync(join(trunk.integration, draft.path), "utf8"),
    draft.seed,
  );
});
