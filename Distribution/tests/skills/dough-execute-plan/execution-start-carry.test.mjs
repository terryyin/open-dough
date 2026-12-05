// The carry step of `start --admit --carry` at its module contract, over a
// real local repository: a carry interrupted at any point between parking
// and deleting its ref loses no edit, and rerunning it restores the attempt
// over the accepted claim exactly once. The escalation journeys drive the
// same step through the startup CLI.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  carriedRef,
  finishCarry,
  parkCarriedEdits,
} from "../../../src/skills/dough-execute-plan/scripts/execution-start-carry.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import { git, revParse } from "./publication-test-fixtures.mjs";
import {
  attemptOverClaim,
  growAttempt,
  workspaceBytes,
} from "./one-shot-escalation-test-fixtures.mjs";

const branch = "exec/grow";
const ref = carriedRef(branch);
const accepted = { ok: true, status: "published" };

// A one-shot workspace on `branch` at revision `start` holding a grown
// attempt, and the `claim` trunk accepts over that start.
async function grownWorkspace(t) {
  const { integration: workspace, revisions } = await materializeLocalCheckout(
    t,
    makeMe.aRepository
      .withRevision("start", {
        backlog: null,
        files: {
          "trunk.txt": "base\n",
          ".planning/slice-plans/A/PLAN.md": "# Plan A\n",
        },
      })
      .withRevision("claim", {
        files: { ".planning/seeds/N.md": "# Seed N\n" },
      })
      .please(),
    { gitTemplates: false },
  );
  await git(workspace, "checkout", "-q", "-b", branch, revisions.start);
  growAttempt(workspace);
  const attempt = workspaceBytes(workspace);
  return { workspace, attempt, revisions };
}

// Reruns the carry as the start does: parks on fetched trunk `fetched`, the
// claim is accepted over it, and the parked edits are restored.
async function rerunCarry(workspace, fetched, claim) {
  const request = { workspace, branch };
  assert.deepEqual(await parkCarriedEdits(request, fetched), { ok: true });
  await git(workspace, "merge", "-q", "--ff-only", claim);
  return finishCarry(request, accepted);
}

// Each moment a kill can interrupt the carry, the fetched trunk a rerun
// starts from, and the workspace the kill leaves with the ref written.
for (const [moment, fetched, interrupt] of [
  [
    "after its carried ref was written",
    "start",
    (workspace) => growAttempt(workspace),
  ],
  [
    "after resetting tracked files, before removing untracked ones",
    "start",
    (workspace) => {
      mkdirSync(join(workspace, "feature"));
      writeFileSync(join(workspace, "feature/new.txt"), "untracked work\n");
    },
  ],
  [
    "before deleting its carried ref",
    "claim",
    async (workspace, revisions, parked) => {
      await rerunCarry(workspace, revisions.start, revisions.claim);
      await git(workspace, "update-ref", ref, parked);
    },
  ],
]) {
  test(`a carry interrupted ${moment} restores the attempt over the claim once when rerun`, async (t) => {
    const { workspace, attempt, revisions } = await grownWorkspace(t);
    await parkCarriedEdits({ workspace, branch }, revisions.start);
    const parked = await revParse(workspace, ref);
    await interrupt(workspace, revisions, parked);

    const rerun = await rerunCarry(
      workspace,
      revisions[fetched],
      revisions.claim,
    );

    assert.deepEqual(rerun.carried, { restored: true });
    assert.equal(await revParse(workspace, "HEAD"), revisions.claim);
    assert.deepEqual(
      workspaceBytes(workspace),
      await attemptOverClaim(workspace, attempt, revisions.claim),
    );
    await assert.rejects(revParse(workspace, ref));
  });
}

test("a carry whose workspace was edited since parking refuses to park again", async (t) => {
  const { workspace, revisions } = await grownWorkspace(t);
  const request = { workspace, branch };
  await parkCarriedEdits(request, revisions.start);
  const parked = await revParse(workspace, ref);
  writeFileSync(join(workspace, "trunk.txt"), "edited after parking\n");

  const refused = await parkCarriedEdits(request, revisions.start);

  assert.equal(refused.status, "setup-failed");
  assert.match(refused.error, /workspace edits differ from those carried/);
  assert.equal(await revParse(workspace, ref), parked);
});

test("finishing a carry already restored restores nothing a second time", async (t) => {
  const { workspace, revisions } = await grownWorkspace(t);
  await rerunCarry(workspace, revisions.start, revisions.claim);
  const restored = workspaceBytes(workspace);

  const again = await finishCarry({ workspace, branch }, accepted);

  assert.deepEqual(again.carried, { restored: false });
  assert.deepEqual(workspaceBytes(workspace), restored);
});
