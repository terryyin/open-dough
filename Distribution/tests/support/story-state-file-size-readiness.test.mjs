import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import {
  projectFile,
  run,
  scratchProject,
} from "./product-backlog-fixture.mjs";
import {
  correction,
  correctionPlan,
  correctionRelative,
  first,
  plantSeed,
  readState,
  recordArgs,
  seedBytes,
  twoStorySeed,
} from "./story-state-fixture.mjs";

const plan = "slice-plans/075-example/PLAN.md";
const planned = {
  refinement: "refined",
  approach: "planned",
  plan: `../${plan}`,
};

async function reviewedPlan(project) {
  const prepared = await run(project, recordArgs(first, planned));
  assert.equal(prepared.code, 0, prepared.stderr);
  const { basis } = await readState(project, first);
  return { ...planned, assessment: "ready", expectedBasis: basis };
}

test("ready accepts files at the limit and files expected to grow past it", async (t) => {
  const project = scratchProject(t);
  plantSeed(project);
  projectFile(project, "../limit.js", "x\n".repeat(250));
  projectFile(project, "../growing.js", "x\n".repeat(245));
  projectFile(
    project,
    plan,
    "Read [limit](../../../limit.js). Add 30 lines to [file](../../../growing.js).",
  );

  const result = await run(
    project,
    recordArgs(first, await reviewedPlan(project)),
  );
  assert.equal(result.code, 0, result.stderr);
  assert.equal((await readState(project, first)).assessment.status, "ready");
});

test("an unsettled file permits both unassessed and not-ready preparation", async (t) => {
  const project = scratchProject(t);
  plantSeed(project);
  projectFile(project, "../large.js", "x\n".repeat(269));
  projectFile(project, plan, "Edit [file](../../../large.js).");

  const prepared = await run(project, recordArgs(first, planned));
  assert.equal(prepared.code, 0, prepared.stderr);
  const state = await readState(project, first);
  assert.equal(state.assessment.status, "absent");

  const result = await run(
    project,
    recordArgs(first, {
      ...planned,
      assessment: "not-ready",
      expectedBasis: state.basis,
      reasons: ["Split undecided."],
    }),
  );
  assert.equal(result.code, 0, result.stderr);
  assert.equal(
    (await readState(project, first)).assessment.status,
    "not-ready",
  );
});

const edited = "[test](../../../src/test.js)";
const context = "[ADR](../../../docs/ADR%200008.md#decision)";

function projectWithOversizedLinks(t, sections) {
  const project = scratchProject(t);
  plantSeed(project);
  projectFile(project, "../src/test.js", "x\n".repeat(269));
  projectFile(project, "../docs/ADR 0008.md", "x\n".repeat(265));
  projectFile(
    project,
    plan,
    `Edit ${edited}. Read ${context}.

${sections}
`,
  );
  return project;
}

test("ready refuses each oversized link without a list entry and preserves the home", async (t) => {
  const project = projectWithOversizedLinks(
    t,
    `## File sizes

Text alone about ${edited}.

## Proof

- Read ${context}.`,
  );
  const args = recordArgs(first, await reviewedPlan(project));
  const before = seedBytes(project);

  const refusal = await run(project, args);
  assert.notEqual(refusal.code, 0);
  assert.match(refusal.stderr, /src\/test\.js \(269 lines\)/);
  assert.match(refusal.stderr, /docs\/ADR 0008\.md \(265 lines\)/);
  assert.equal(refusal.stderr.match(/test\.js/g).length, 1);
  assert.match(
    refusal.stderr,
    /## File sizes.*list item.*reorganiz.*no slice edits/,
  );
  assert.match(refusal.stderr, /Nothing was written/);
  assert.equal(seedBytes(project), before);
});

test("a split decision and a read-only entry allow ready for the linked files", async (t) => {
  const project = projectWithOversizedLinks(
    t,
    `## File sizes

- Slice 1 separates setup from assertions in
  ${edited}.
- [ADR](../../../docs/ADR%200008.md) — no slice edits it.`,
  );

  const result = await run(
    project,
    recordArgs(first, await reviewedPlan(project)),
  );
  assert.equal(result.code, 0, result.stderr);
  assert.equal((await readState(project, first)).assessment.status, "ready");
});

test("ready excludes the plan, the source story anchor and fenced examples", async (t) => {
  const project = scratchProject(t);
  plantSeed(project, twoStorySeed + "\n".repeat(251));
  projectFile(project, "../src/test.js", "x\n".repeat(269));
  projectFile(
    project,
    plan,
    `[Source](../../${first.href}) and [self](PLAN.md)
~~~
${edited}
~~~
${"\n".repeat(251)}`,
  );

  const result = await run(
    project,
    recordArgs(first, await reviewedPlan(project)),
  );
  assert.equal(result.code, 0, result.stderr);
});

test("a plan that is its own canonical home still needs entries for linked files", async (t) => {
  const project = scratchProject(t);
  projectFile(project, correctionRelative, correctionPlan() + edited);
  projectFile(project, "../src/test.js", "x\n".repeat(269));
  const { basis } = await readState(project, correction);

  const result = await run(
    project,
    recordArgs(correction, {
      ...planned,
      plan: "PLAN.md",
      assessment: "ready",
      expectedBasis: basis,
    }),
  );
  assert.notEqual(result.code, 0);
  assert.match(result.stderr, /src\/test\.js \(269 lines\)/);
});

test("a nested --file still measures links reaching the repository root", async (t) => {
  const project = scratchProject(t);
  const nested = { directory: join(project.directory, "nested") };
  plantSeed(nested);
  projectFile(nested, "PRODUCT-BACKLOG.md", project.read());
  projectFile(project, "../large.js", "x\n".repeat(269));
  projectFile(nested, plan, "Edit [file](../../../../large.js).");

  const result = await run(project, [
    "--file",
    "nested/.planning/PRODUCT-BACKLOG.md",
    ...recordArgs(first, await reviewedPlan(nested)),
  ]);
  assert.notEqual(result.code, 0);
  assert.match(result.stderr, /large\.js \(269 lines\)/);
  assert.match(result.stderr, /Nothing was written/);
});

test("a root-level --file keeps links outside the project out of scope", async (t) => {
  const project = scratchProject(t);
  plantSeed(project);
  projectFile(project, "../outside.js", "x\n".repeat(269));
  projectFile(project, plan, "Read [file](../../../outside.js).");

  const root = { directory: join(project.directory, ".planning") };
  const result = await run(root, [
    "--file",
    "PRODUCT-BACKLOG.md",
    ...recordArgs(first, await reviewedPlan(project)),
  ]);
  assert.equal(result.code, 0, result.stderr);
});
