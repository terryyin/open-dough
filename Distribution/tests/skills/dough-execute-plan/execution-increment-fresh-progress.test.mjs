// Guarded progress: commit unfinished-slice source while receiving proof
// stays pending, without marking done; ordinary completion still waits for
// that proof. Through the typed fresh commit entry in a real checkout.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { commitPreparedExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-preparation.mjs";
import { readPlanSlices } from "../../../src/skills/dough-product-backlog/scripts/product-backlog-plan-reader.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { git } from "./publication-test-fixtures.mjs";
import {
  obligation,
  searchProjection,
  slicePlan,
} from "./story-obligations-test-fixtures.mjs";
import { ownedWork } from "./execution-increment-fresh-test-fixtures.mjs";

const receiving = slicePlan(obligation(searchProjection, "receiving slice 4"), {
  done: [1],
});
const statuses = (plan) =>
  readPlanSlices(plan).slices.map(({ status }) => status);

// A checkout whose story holds the selected clause, planned with `plan`.
const receivingWork = (t, plan = receiving) =>
  ownedWork(t, {
    "story.md": `# Story\n\n<a id="selected"></a>\n\n### Selected\n${searchProjection.story}\n`,
    "PLAN.md": plan,
  });

test("progress commits while receiving proof is pending without marking the slice done", async (t) => {
  const w = await receivingWork(t);
  const committed = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: makeMe.aFreshPreparation
      .loggingTo(w.operations)
      .running("generation")
      .running("formatting")
      .running("summary")
      .plannedIn()
      .asProgress()
      .please(),
  });
  assert.equal(committed.ok, true, JSON.stringify(committed));
  assert.equal(
    (await git(w.workspace, "show", "HEAD:work.txt")).stdout,
    "owned work\n",
  );
  assert.equal(
    readFileSync(join(w.workspace, "PLAN.md"), "utf8"),
    receiving,
    "progress must not mutate selected-slice status",
  );
  assert.equal(
    readFileSync(w.operations, "utf8"),
    "generation\nformatting\nsummary\n",
  );
});

test("ordinary completion refuses while the selected slice still receives proof", async (t) => {
  const w = await receivingWork(t);
  const refused = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: makeMe.aFreshPreparation.plannedIn().please(),
  });
  assert.equal(refused.operation, "story obligations");
  assert.ok(
    refused.details.problems.some(({ reason }) => reason === "open-obligation"),
  );
  assert.deepEqual(
    statuses(readFileSync(join(w.workspace, "PLAN.md"), "utf8")),
    ["done", "planned", "planned", "planned"],
  );
});

test("ordinary completion marks the slice done once its proof is recorded", async (t) => {
  const w = await receivingWork(t);
  const proved = slicePlan(
    obligation(searchProjection, "proved by slice 4: hosted-ci.receipt"),
    { done: [1] },
  );
  writeFileSync(join(w.workspace, "PLAN.md"), proved);
  const completed = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: makeMe.aFreshPreparation.plannedIn().please(),
  });
  assert.equal(completed.ok, true, JSON.stringify(completed));
  const committedPlan = (await git(w.workspace, "show", "HEAD:PLAN.md")).stdout;
  assert.deepEqual(statuses(committedPlan), [
    "done",
    "planned",
    "planned",
    "done",
  ]);
  assert.match(committedPlan, /proved by slice 4: hosted-ci\.receipt/);
});
