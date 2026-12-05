// Admission onto moved trunk reconciles only the admitted story's own section
// of an existing seed: trunk's sibling sections keep trunk's text and local
// sibling drafts stay local. Driven through the real startup CLI against a
// local bare remote; the reconciliation variants are proved in
// execution-admission-reconcile.test.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { git, revParse } from "./publication-test-fixtures.mjs";
import {
  identityA,
  startCliResult,
} from "./workspace-publication-fixtures.mjs";
import {
  admitArgs,
  changedPaths,
  listed,
  neverQueued,
  pushFromElsewhere,
  remoteText,
  sectionText,
  storySection,
  withFacts,
  writeDraft,
} from "./workspace-publication-admission-fixtures.mjs";
import { readStoryState } from "../../../src/skills/dough-product-backlog/scripts/product-backlog-story-state.mjs";

test("a planned story added to an existing seed carries its plan and only its own section onto moved trunk", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const seedPath = ".planning/seeds/A.md";
  const trunkSibling = await pushFromElsewhere(trunk, seedPath, (text) =>
    text.replace("Execute A.", "Execute A, as refined on trunk."),
  );
  const identity = "SEED-A#n";
  const link = "seeds/A.md#n";
  const planPath = ".planning/slice-plans/N/PLAN.md";
  const plan = "# Plan N\n\nExecute N.\n";
  writeDraft(trunk, planPath, plan);
  const local = readFileSync(join(trunk.integration, seedPath), "utf8");
  const drafted = withFacts(
    `${local.replace("Execute A.", "Local sibling draft.")}\n${storySection("n", identity, "Story N", "Deliver N.")}`,
    link,
    identity,
    "planned",
    "../slice-plans/N/PLAN.md",
  );
  writeDraft(trunk, seedPath, drafted);
  const { receipt } = await startCliResult(
    trunk,
    "trunk",
    admitArgs(identity, link, "Story N"),
  );
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  assert.equal(receipt.plan, "slice-plans/N/PLAN.md");
  const sha = receipt.publishedSha;
  assert.equal(await revParse(trunk.origin, `${sha}^`), trunkSibling);
  await neverQueued(trunk, sha, identity);
  assert.deepEqual(await changedPaths(trunk, sha), [
    "A\t.planning/agents/yui-chan.json",
    `A\t${planPath}`,
    "M\t.planning/PRODUCT-BACKLOG.md",
    `M\t${seedPath}`,
  ]);
  const published = await remoteText(trunk, sha, seedPath);
  assert.match(published, /Execute A, as refined on trunk\./);
  assert.doesNotMatch(published, /Local sibling draft/);
  assert.equal(sectionText(published, "n"), sectionText(drafted, "n"));
  assert.equal(await remoteText(trunk, sha, planPath), plan);
  const entry = (await listed(trunk, sha)).find((e) => e.identity === identity);
  assert.deepEqual(
    [entry.list, entry.plan?.target],
    ["Taken", "slice-plans/N/PLAN.md"],
  );
  // Queued siblings keep their order.
  assert.deepEqual(
    (await listed(trunk, sha))
      .filter((e) => e.list === "Backlog list")
      .map((e) => e.identity),
    [identityA, "SEED-B#b"],
  );
  assert.equal(
    readFileSync(join(trunk.integration, seedPath), "utf8"),
    local.replace("Execute A.", "Local sibling draft."),
  );
  assert.equal(
    (await git(trunk.integration, "status", "--porcelain", "--", planPath))
      .stdout,
    "",
  );
  const state = readStoryState(published, link, { planSource: plan });
  assert.deepEqual(
    [state.approach.kind, state.assessment.status],
    ["planned", "absent"],
  );
});
