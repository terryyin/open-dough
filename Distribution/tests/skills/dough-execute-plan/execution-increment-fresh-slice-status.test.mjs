// The planned status step of a fresh commit, through its typed entry in a
// real checkout whose committed plan has slices 1–4 planned: delivery marks
// only the selected slice done, and a repeated request after a refusal leaves
// it so. The coordinator's accepted-proof edit is already in the working plan.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { commitPreparedExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-preparation.mjs";
import { readPlanSlices } from "../../../src/skills/dough-product-backlog/scripts/product-backlog-plan-reader.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { git } from "./publication-test-fixtures.mjs";
import { slicePlan } from "./story-obligations-test-fixtures.mjs";
import { ownedWork } from "./execution-increment-fresh-test-fixtures.mjs";

const acceptedProof = "\n## Accepted proof\n\naccepted proof\n";
const slice4 = "### 4. Work 4\nType: Behavior\nStatus: ";
const workingPlan = (w) => readFileSync(join(w.workspace, "PLAN.md"), "utf8");

async function plannedWork(t, plan = slicePlan("")) {
  const w = await ownedWork(t, { "PLAN.md": plan });
  writeFileSync(join(w.workspace, "PLAN.md"), `${plan}${acceptedProof}`);
  return w;
}

const commitSlice = (w, slice = 4) =>
  commitPreparedExecutionIncrement({
    ...w.request,
    preparation: makeMe.aFreshPreparation.plannedIn("PLAN.md", slice).please(),
  });

test("a retry after a staged-whitespace refusal leaves only the selected slice done", async (t) => {
  const w = await plannedWork(t);
  writeFileSync(join(w.workspace, "work.txt"), "owned work\n\n");
  const refused = await commitSlice(w);
  assert.equal(refused.operation, "staged whitespace");
  assert.deepEqual(
    readPlanSlices(workingPlan(w)).slices.map(({ status }) => status),
    ["planned", "planned", "planned", "done"],
  );
  writeFileSync(join(w.workspace, "work.txt"), "owned work\n");
  const retried = await commitSlice(w);
  assert.equal(retried.ok, true, JSON.stringify(retried));
  assert.equal(
    (await git(w.workspace, "show", "HEAD:PLAN.md")).stdout,
    `${slicePlan("").replace(`${slice4}planned`, `${slice4}done`)}${acceptedProof}`,
  );
});

test("only the selected slice's real status line changes, not a fenced example", async (t) => {
  const fenced = slicePlan("").replace(
    `${slice4}planned`,
    "### 4. Work 4\nType: Behavior\n\n```text\nStatus: planned\n```\n\nStatus: planned",
  );
  const w = await plannedWork(t, fenced);
  const committed = await commitSlice(w);
  assert.equal(committed.ok, true, JSON.stringify(committed));
  assert.equal(
    (await git(w.workspace, "show", "HEAD:PLAN.md")).stdout,
    `${fenced.replace("```\n\nStatus: planned", "```\n\nStatus: done")}${acceptedProof}`,
  );
});

for (const [description, plan, slice] of [
  ["a missing", slicePlan(""), 7],
  ["an unreadable", slicePlan("").replace("## Ordered slices", "## Work"), 4],
  ["a duplicated", slicePlan("", { indices: [1, 2, 3, 4, 4] }), 4],
])
  test(`${description} selected slice refuses before staging without changing the plan`, async (t) => {
    const w = await plannedWork(t, plan);
    const bytes = workingPlan(w);
    const refused = await commitSlice(w, slice);
    assert.equal(refused.operation, "plan/status mutation");
    assert.match(refused.error, new RegExp(`slice ${slice}\\b`));
    assert.equal(workingPlan(w), bytes);
    assert.equal((await git(w.workspace, "diff", "--cached")).stdout, "");
  });

test("another slice newly done in the working plan refuses, naming it, before staging", async (t) => {
  const w = await plannedWork(t);
  const advanced = workingPlan(w).replace(
    "### 2. Work 2\nType: Behavior\nStatus: planned",
    "### 2. Work 2\nType: Behavior\nStatus: done",
  );
  writeFileSync(join(w.workspace, "PLAN.md"), advanced);
  const refused = await commitSlice(w);
  assert.equal(refused.operation, "plan/status mutation");
  assert.match(refused.error, /slice 2 is done/);
  assert.equal(workingPlan(w), advanced);
  assert.equal((await git(w.workspace, "diff", "--cached")).stdout, "");
});
