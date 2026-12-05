// The three-way comparison behind the source freshness command
// (`compareRecord`) on plan texts, with scratch in a real
// local repository: trunk's change applied over the branch copy is amended,
// a clean application the branch copy already holds is unchanged, and an
// overlapping edit or a changed or removed done slice is a conflict.
import assert from "node:assert/strict";
import { test } from "node:test";
import { compareRecord } from "../../../src/skills/dough-execute-plan/scripts/source-freshness-comparison.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import {
  branchPlan,
  planOf,
  planPath,
  slice,
  takenPlan,
} from "./source-freshness-test-fixtures.mjs";

const rewrittenDoneSlice = planOf(
  slice(1, "A", { behavior: "does A another way." }),
  slice(2, "B"),
);

async function planComparison(t) {
  const { integration } = await materializeLocalCheckout(
    t,
    makeMe.aRepository.withRevision("base").please(),
  );
  const plan = (trunk, branch = branchPlan) =>
    compareRecord({
      repository: integration,
      record: "plan",
      path: planPath,
      base: takenPlan,
      trunk,
      branch,
      doneRule: true,
    });
  return plan;
}

test("a slice added on trunk applies over the branch's done statuses as amended", async (t) => {
  const plan = await planComparison(t);
  const delivering = planOf(
    slice(1, "A", { status: "done" }),
    slice(2, "B", { status: "done" }),
  );
  const compared = await plan(
    planOf(slice(1, "A"), slice(2, "B"), slice(3, "C")),
    delivering,
  );
  assert.equal(compared.state, "amended");
  assert.equal(
    compared.application,
    planOf(
      slice(1, "A", { status: "done" }),
      slice(2, "B", { status: "done" }),
      slice(3, "C"),
    ),
  );
});

test("trunk rewriting a slice the branch marks done is a done-slice conflict naming it", async (t) => {
  const plan = await planComparison(t);
  const compared = await plan(rewrittenDoneSlice);
  assert.equal(compared.reason, "done-slice");
  assert.deepEqual(compared.slices, [
    { index: 1, name: "A", change: "changed" },
  ]);
});

test("trunk removing a slice the branch marks done is an overlapping-edit conflict", async (t) => {
  const plan = await planComparison(t);
  const compared = await plan(planOf(slice(2, "B")));
  assert.equal(compared.state, "conflict");
  assert.equal(compared.reason, "overlapping-edit");
});

for (const [name, decided] of [
  [
    "keeps the done slice with trunk's text",
    planOf(
      slice(1, "A", { status: "done", behavior: "does A another way." }),
      slice(2, "B"),
    ),
  ],
  ["reopens the done slice with trunk's text", rewrittenDoneSlice],
]) {
  test(`a done-slice decision that ${name} in the branch copy is unchanged`, async (t) => {
    const plan = await planComparison(t);
    const compared = await plan(rewrittenDoneSlice, decided);
    assert.equal(compared.state, "unchanged");
  });
}
