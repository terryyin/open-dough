// Required local operations of one fresh commit, through its typed entry in a
// real checkout: an operation, plan input, obligation or staging step that
// does not succeed stops before commit, keeps the index and the edits, and
// runs no later operation.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { commitPreparedExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-preparation.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { git, revParse } from "./publication-test-fixtures.mjs";
import { ownedWork } from "./execution-increment-fresh-test-fixtures.mjs";
import {
  holdings,
  obligation,
  slicePlan,
} from "./story-obligations-test-fixtures.mjs";

const order = ["generation", "formatting", "summary"];

const commitIn = (w, preparation) =>
  commitPreparedExecutionIncrement({ ...w.request, preparation });

async function assertNothingCommitted(w) {
  assert.equal(await revParse(w.workspace, "HEAD"), w.head);
  assert.equal((await git(w.workspace, "diff", "--cached")).stdout, "");
}

const retained = "fs.writeFileSync('work.txt', 'preparation retained\\n');";
for (const [operation, failure, source, options, expected] of [
  [
    "generation",
    "exits nonzero",
    `${retained} process.exit(7);`,
    {},
    { code: 7 },
  ],
  [
    "formatting",
    "exits nonzero",
    `${retained} process.exit(7);`,
    {},
    { code: 7 },
  ],
  ["summary", "exits nonzero", `${retained} process.exit(7);`, {}, { code: 7 }],
  [
    "formatting",
    "is killed by a signal",
    `${retained} process.kill(process.pid, 'SIGTERM');`,
    {},
    { signal: "SIGTERM" },
  ],
  [
    "generation",
    "outlives its timeout",
    `${retained} setInterval(() => {}, 1000);`,
    { timeoutMs: 1000 },
    { signal: "SIGTERM", killed: true },
  ],
]) {
  test(`${operation} that ${failure} stops before staging, keeps its edits and runs no later operation`, async (t) => {
    const w = await ownedWork(t);
    const builder = makeMe.aFreshPreparation.loggingTo(w.operations);
    for (const name of order) builder.running(name);
    const result = await commitIn(
      w,
      builder.running(operation, source, options).please(),
    );
    assert.equal(result.status, "preparation-failed");
    assert.equal(result.operation, operation);
    for (const [key, value] of Object.entries(expected))
      assert.equal(result[key], value);
    await assertNothingCommitted(w);
    assert.equal(
      readFileSync(join(w.workspace, "work.txt"), "utf8"),
      "preparation retained\n",
    );
    const ran = order.slice(0, order.indexOf(operation) + 1);
    assert.equal(
      readFileSync(w.operations, "utf8"),
      ran.map((name) => `${name}\n`).join(""),
    );
  });
}

test("an operation whose executable is absent stops before staging with its spawn error", async (t) => {
  const w = await ownedWork(t);
  const result = await commitIn(
    w,
    makeMe.aFreshPreparation
      .runningCommand("generation", [join(w.workspace, "absent-tool")])
      .please(),
  );
  assert.equal(result.operation, "generation");
  assert.equal(result.code, "ENOENT");
  await assertNothingCommitted(w);
});

test("a missing plan input stops at the story obligations before the summary", async (t) => {
  const w = await ownedWork(t);
  const result = await commitIn(
    w,
    makeMe.aFreshPreparation
      .loggingTo(w.operations)
      .running("summary")
      .plannedIn("missing-PLAN.md", 1)
      .please(),
  );
  assert.equal(result.operation, "story obligations");
  assert.equal(result.code, "ENOENT");
  assert.equal(existsSync(w.operations), false);
  await assertNothingCommitted(w);
});

test("failed staging stops before commit without discarding the index", async (t) => {
  const w = await ownedWork(t);
  await git(w.workspace, "add", "work.txt");
  const index = (await git(w.workspace, "ls-files", "--stage")).stdout;
  const result = await commitIn(
    w,
    makeMe.aFreshPreparation
      .owning("work.txt", "absent-product-file.txt")
      .please(),
  );
  assert.equal(result.operation, "staging");
  assert.equal((await git(w.workspace, "ls-files", "--stage")).stdout, index);
  assert.equal(await revParse(w.workspace, "HEAD"), w.head);
});

// A checkout whose story holds the selected clause, planned with `plan`.
const storyFiles = (plan) => ({
  "story.md": `# Story\n\n<a id="selected"></a>\n\n### Selected\n${holdings.story}\n`,
  "PLAN.md": plan,
});
const openObligation = (options) => slicePlan(obligation(holdings), options);

for (const done of [[], [4]])
  test(`an open obligation refuses before the status step with slices ${JSON.stringify(done)} done`, async (t) => {
    const plan = openObligation({ done });
    const w = await ownedWork(t, storyFiles(plan));
    const result = await commitIn(
      w,
      makeMe.aFreshPreparation
        .loggingTo(w.operations)
        .running("summary")
        .plannedIn()
        .please(),
    );
    assert.equal(result.operation, "story obligations");
    assert.ok(
      result.details.problems.some(
        ({ reason }) => reason === "open-obligation",
      ),
    );
    assert.equal(readFileSync(join(w.workspace, "PLAN.md"), "utf8"), plan);
    assert.equal(existsSync(w.operations), false);
    await assertNothingCommitted(w);
  });

test("a summary that reopens an obligation refuses after it, before staging", async (t) => {
  const w = await ownedWork(t, storyFiles(slicePlan("")));
  const reopen = `fs.writeFileSync('PLAN.md', ${JSON.stringify(openObligation())});`;
  const result = await commitIn(
    w,
    makeMe.aFreshPreparation
      .loggingTo(w.operations)
      .running("summary", reopen)
      .plannedIn()
      .please(),
  );
  assert.equal(result.operation, "story obligations");
  assert.equal(readFileSync(w.operations, "utf8"), "summary\n");
  await assertNothingCommitted(w);
});
