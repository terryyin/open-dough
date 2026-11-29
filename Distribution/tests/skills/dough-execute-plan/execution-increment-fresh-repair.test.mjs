import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { readRevisionCoverage } from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox.mjs";
import { localFixture } from "./execution-increment-fresh-test-fixtures.mjs";
import {
  captureCheckout,
  commitParentsAndPaths,
  git,
  lsRemoteSha,
  pushExactRef,
} from "./publication-test-fixtures.mjs";
import { slicePlan } from "./story-obligations-test-fixtures.mjs";

const storyTarget = "refs/heads/exec/story";
const planPath = "PLAN.md";
const repairPath = "work.txt";

async function repairFixture(t, plan) {
  const f = await localFixture(t);
  await f.commitPlan(plan);
  await pushExactRef(f.workspace, f.before, storyTarget);
  return {
    ...f,
    workingPlan: join(f.workspace, planPath),
    publish: {
      authority: "publish",
      args: [
        "--previously-published-base",
        f.before,
        "--target-ref",
        storyTarget,
        "--repo",
        "owner/project",
        "--host",
        "cursor",
        "--session-json",
        JSON.stringify(f.session),
      ],
    },
    repair: {
      ...f.preparation,
      kind: "planned",
      plan: { path: planPath, slice: 1 },
      progress: true,
      staging: { ownedPaths: [repairPath], stagedPaths: [] },
    },
  };
}

async function acceptedRepair(f, request, expectedPaths) {
  const { code, result } = await f.fresh(request, f.publish);
  assert.equal(code, 0, JSON.stringify(result));
  assert.equal(result.publication, "accepted");
  const accepted = await lsRemoteSha(f.origin, storyTarget);
  assert.equal(accepted, result.receipt.sha);
  assert.deepEqual(await commitParentsAndPaths(f.origin, accepted), {
    parents: [f.before],
    paths: expectedPaths,
  });
  assert.equal(result.observation.state, "attached");
  assert.deepEqual(
    readRevisionCoverage(result.observation.directory).map(({ sha }) => sha),
    [accepted],
  );
  assert.equal((await git(f.workspace, "diff", "--cached")).stdout, "");
  return (await git(f.origin, "show", `${accepted}:${planPath}`)).stdout;
}

for (const [description, edit] of [
  ["an unchanged plan", ""],
  [
    "later slice proof in the working plan",
    "\n## Slice 4 proof\n\nLocal evidence\n",
  ],
]) {
  test(`a planned repair publishes only the fix with ${description}`, async (t) => {
    const plan = slicePlan("", { done: [1] });
    const f = await repairFixture(t, plan);
    if (edit) writeFileSync(f.workingPlan, plan + edit);

    const committedPlan = await acceptedRepair(f, f.repair, [repairPath]);

    assert.equal(committedPlan, plan);
    assert.equal((await git(f.workspace, "show", `:${planPath}`)).stdout, plan);
    assert.deepEqual(readFileSync(f.workingPlan), Buffer.from(plan + edit));
  });
}

test("a repair that owns the plan publishes its evidence with slice statuses intact", async (t) => {
  const plan = slicePlan("", { done: [1] });
  const f = await repairFixture(t, plan);
  const planWithEvidence = `${plan}\n## CI repair evidence\n\nThe focused check passed.\n`;
  writeFileSync(f.workingPlan, planWithEvidence);
  f.repair.staging.ownedPaths.push(planPath);

  const committedPlan = await acceptedRepair(f, f.repair, [
    planPath,
    repairPath,
  ]);

  assert.equal(committedPlan, planWithEvidence);
  assert.deepEqual(readFileSync(f.workingPlan), Buffer.from(planWithEvidence));
});

test("a repair publishes only the declared staged plan evidence when the working plan has later proof", async (t) => {
  const plan = slicePlan("", { done: [1] });
  const f = await repairFixture(t, plan);
  const planWithEvidence = `${plan}\n## CI repair evidence\n\nThe focused check passed.\n`;
  writeFileSync(f.workingPlan, planWithEvidence);
  await git(f.workspace, "add", "--", planPath);
  const workingPlan = `${planWithEvidence}\n## Slice 4 proof\n\nLocal evidence\n`;
  writeFileSync(f.workingPlan, workingPlan);
  f.repair.staging.stagedPaths.push(planPath);

  const committedPlan = await acceptedRepair(f, f.repair, [
    planPath,
    repairPath,
  ]);

  assert.equal(committedPlan, planWithEvidence);
  assert.deepEqual(readFileSync(f.workingPlan), Buffer.from(workingPlan));
});

test("ordinary completion still requires whole-plan ownership before preparation", async (t) => {
  const f = await repairFixture(t, slicePlan("", { done: [1] }));
  const before = await captureCheckout(f.workspace);

  const { code, result } = await f.fresh(
    {
      ...f.repair,
      progress: undefined,
      plan: { path: planPath, slice: 4 },
      formatting: f.logged("formatter must not run"),
    },
    f.publish,
  );

  assert.equal(code, 1);
  assert.equal(result.operation, "context");
  assert.match(result.error, /the plan must be included in ownedPaths/);
  assert.deepEqual(await captureCheckout(f.workspace), before);
  assert.equal(await lsRemoteSha(f.origin, storyTarget), f.before);
  assert.equal(existsSync(f.operations), false);
  assert.equal(existsSync(f.hookLog), false);
});

test("repair delivery refuses an undeclared staged plan edit and preserves its index bytes", async (t) => {
  const plan = slicePlan("", { done: [1] });
  const f = await repairFixture(t, plan);
  const stagedPlan = `${plan}\n## Slice 4 proof\n\nStaged evidence\n`;
  writeFileSync(f.workingPlan, stagedPlan);
  await git(f.workspace, "add", "--", planPath);
  const before = await captureCheckout(f.workspace);

  const { code, result } = await f.fresh(f.repair, f.publish);

  assert.equal(code, 1);
  assert.equal(result.operation, "staged ownership");
  assert.match(result.error, /staged ownership is unresolved: PLAN\.md/);
  assert.deepEqual(await captureCheckout(f.workspace), before);
  assert.equal(
    (await git(f.workspace, "show", `:${planPath}`)).stdout,
    stagedPlan,
  );
  assert.equal(await lsRemoteSha(f.origin, storyTarget), f.before);
  assert.equal(existsSync(f.hookLog), false);
});
