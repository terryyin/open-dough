// A planned repair of a done slice commits exactly its declared files: the fix,
// and plan evidence only when the repair owns or stages it. One journey
// publishes through the deployed fresh entry; the rest commit through its
// typed entry in a real checkout.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { readRevisionCoverage } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import { commitPreparedExecutionIncrement } from "../../../src/skills/dough-execute-plan/scripts/execution-increment-preparation.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import {
  localFixture,
  ownedWork,
} from "./execution-increment-fresh-test-fixtures.mjs";
import {
  captureCheckout,
  commitParentsAndPaths,
  git,
  lsRemoteSha,
  pushExactRef,
} from "./publication-test-fixtures.mjs";
import { slicePlan } from "./story-obligations-test-fixtures.mjs";

const storyTarget = "refs/heads/exec/story";
const plan = slicePlan("", { done: [1] });
const evidence = `${plan}\n## CI repair evidence\n\nThe focused check passed.\n`;
const repair = () =>
  makeMe.aFreshPreparation.plannedIn("PLAN.md", 1).asProgress();

test("a repair that owns the plan publishes its evidence with slice statuses intact", async (t) => {
  const f = await localFixture(t);
  await f.commitPlan(plan);
  await pushExactRef(f.workspace, f.before, storyTarget);
  writeFileSync(join(f.workspace, "PLAN.md"), evidence);
  const { code, result } = await f.fresh(
    repair().owning("work.txt", "PLAN.md").please(),
    {
      authority: "publish",
      args: [
        ...["--previously-published-base", f.before],
        ...["--target-ref", storyTarget, "--repo", "owner/project"],
        ...["--host", "cursor", "--session-json", JSON.stringify(f.session)],
      ],
    },
  );
  assert.equal(code, 0, JSON.stringify(result));
  const accepted = await lsRemoteSha(f.origin, storyTarget);
  assert.equal(accepted, result.receipt.sha);
  assert.deepEqual(await commitParentsAndPaths(f.origin, accepted), {
    parents: [f.before],
    paths: ["PLAN.md", "work.txt"],
  });
  assert.deepEqual(
    readRevisionCoverage(result.observation.directory).map(({ sha }) => sha),
    [accepted],
  );
  assert.equal(
    (await git(f.origin, "show", `${accepted}:PLAN.md`)).stdout,
    evidence,
  );
  assert.equal(readFileSync(join(f.workspace, "PLAN.md"), "utf8"), evidence);
});

const committedPaths = async (w) =>
  (await git(w.workspace, "show", "--name-only", "--format=", "HEAD")).stdout
    .trim()
    .split("\n");

for (const [description, workingPlan] of [
  ["an unchanged plan", plan],
  [
    "later slice proof in the working plan",
    `${plan}\n## Slice 4 proof\n\nLocal evidence\n`,
  ],
])
  test(`a planned repair commits only the fix with ${description}`, async (t) => {
    const w = await ownedWork(t, { "PLAN.md": plan });
    writeFileSync(join(w.workspace, "PLAN.md"), workingPlan);
    const committed = await commitPreparedExecutionIncrement({
      ...w.request,
      preparation: repair().please(),
    });
    assert.equal(committed.ok, true, JSON.stringify(committed));
    assert.deepEqual(await committedPaths(w), ["work.txt"]);
    assert.equal(
      readFileSync(join(w.workspace, "PLAN.md"), "utf8"),
      workingPlan,
    );
  });

test("a repair commits only the declared staged plan evidence when the working plan has later proof", async (t) => {
  const w = await ownedWork(t, { "PLAN.md": plan });
  writeFileSync(join(w.workspace, "PLAN.md"), evidence);
  await git(w.workspace, "add", "--", "PLAN.md");
  const working = `${evidence}\n## Slice 4 proof\n\nLocal evidence\n`;
  writeFileSync(join(w.workspace, "PLAN.md"), working);
  const committed = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: repair().withStaged("PLAN.md").please(),
  });
  assert.equal(committed.ok, true, JSON.stringify(committed));
  assert.deepEqual(await committedPaths(w), ["PLAN.md", "work.txt"]);
  assert.equal(
    (await git(w.workspace, "show", "HEAD:PLAN.md")).stdout,
    evidence,
  );
  assert.equal(readFileSync(join(w.workspace, "PLAN.md"), "utf8"), working);
});

test("repair delivery refuses an undeclared staged plan edit and preserves its index bytes", async (t) => {
  const w = await ownedWork(t, { "PLAN.md": plan });
  const staged = `${plan}\n## Slice 4 proof\n\nStaged evidence\n`;
  writeFileSync(join(w.workspace, "PLAN.md"), staged);
  await git(w.workspace, "add", "--", "PLAN.md");
  const before = await captureCheckout(w.workspace);
  const refused = await commitPreparedExecutionIncrement({
    ...w.request,
    preparation: repair().please(),
  });
  assert.equal(refused.operation, "staged ownership");
  assert.match(refused.error, /staged ownership is unresolved: PLAN\.md/);
  assert.deepEqual(await captureCheckout(w.workspace), before);
});
