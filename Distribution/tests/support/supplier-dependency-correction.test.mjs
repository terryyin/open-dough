// The --correct-agreement journey, including its refusal of an unjudged
// correction. The other refused corrections and how a held resolution is kept
// are proved in supplier-dependency-agreement.test.mjs.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "./makeMe.mjs";
import { readState } from "./story-state-fixture.mjs";
import {
  fixture,
  publish,
  plan,
  supplierPlan,
  cleanupSupplier,
  resolveConsumer,
  homeBytes,
  consumer,
  supplier,
  readDependencies,
  updateDependency,
} from "./supplier-dependency-fixture.mjs";

const mixedCondition =
  "The selected endpoint contract is completed and integrated, and this consumer implements its consumption.";
const correctedCondition =
  "The selected endpoint contract is completed and integrated.";
const correctionSummary =
  "The completed endpoint proof establishes the selected contract. The removed consumption clause belongs to the consumer's existing scope and examples; its implementation is still pending.";

test("explicit historical correction removes only the proved supplier wait and retains consumer work", async (t) => {
  const f = await fixture(t);
  writeFileSync(
    join(f.integration, ".planning/seeds/A.md"),
    homeBytes(f).replace(
      "Execute A.",
      "Scope: implement consumption of the selected endpoint.\nExample: the consumer uses the supplied endpoint; that implementation is pending.",
    ),
  );
  const mixed = await updateDependency(
    f.project,
    consumer,
    makeMe.aSupplierAgreement
      .with({ supplier, state: "waiting", condition: mixedCondition })
      .please(),
  );
  assert.equal(mixed.code, 0, mixed.stderr);
  writeFileSync(join(f.integration, supplierPlan), plan("done"));
  const evidence = await publish(f, "supplier delivers the endpoint contract");
  const accepted = await cleanupSupplier(f);
  const before = await readDependencies(f.project, consumer);
  const preparation = await readState(f.project, consumer);
  const backlog = readFileSync(
    join(f.integration, ".planning/PRODUCT-BACKLOG.md"),
    "utf8",
  );
  const consumerPlan = readFileSync(
    join(f.integration, ".planning/slice-plans/A/PLAN.md"),
    "utf8",
  );
  const sibling = homeBytes(f).slice(homeBytes(f).indexOf('<a id="late"'));
  const unjudgedHome = homeBytes(f);
  const unjudged = await resolveConsumer(
    f,
    consumer,
    evidence,
    accepted,
    { state: "waiting", condition: correctedCondition },
    ["--correct-agreement"],
  );
  assert.notEqual(unjudged.code, 0);
  assert.match(
    unjudged.stderr,
    /Agreement correction requires an evidenced satisfied condition judgment\..*Nothing was written\./,
  );
  assert.equal(homeBytes(f), unjudgedHome);
  const corrected = await resolveConsumer(
    f,
    consumer,
    evidence,
    accepted,
    {
      condition: correctedCondition,
      resolution: {
        revision: evidence,
        path: ".planning/seeds/B.md#b",
        summary: correctionSummary,
      },
    },
    ["--correct-agreement"],
  );
  assert.equal(corrected.code, 0, corrected.stderr);
  const facts = await readDependencies(f.project, consumer);
  const held = facts.dependencies.find(
    (entry) => entry.supplier.identity === supplier.identity,
  );
  assert.equal(held.condition, correctedCondition);
  assert.equal(held.state, "satisfied");
  assert.equal(held.resolution.revision, evidence);
  assert.equal(held.resolution.path, ".planning/seeds/B.md#b");
  assert.ok(held.resolution.summary.includes(correctionSummary));
  assert.match(held.resolution.summary, new RegExp(accepted));
  assert.deepEqual(facts.dependencies[1], before.dependencies[1]);
  const state = await readState(f.project, consumer);
  assert.deepEqual(state.assessment.basis, preparation.assessment.basis);
  assert.equal(state.assessment.status, preparation.assessment.status);
  assert.equal(state.assessment.changedSinceReview, true);
  assert.deepEqual(
    state.startEligibility.blockers.map((entry) => entry.supplier),
    ["THIRD"],
  );
  assert.equal(
    readFileSync(join(f.integration, ".planning/PRODUCT-BACKLOG.md"), "utf8"),
    backlog,
  );
  assert.equal(
    readFileSync(
      join(f.integration, ".planning/slice-plans/A/PLAN.md"),
      "utf8",
    ),
    consumerPlan,
  );
  assert.equal(
    homeBytes(f).slice(homeBytes(f).indexOf('<a id="late"')),
    sibling,
  );
  assert.match(homeBytes(f), /that implementation is pending/);
  assert.equal(existsSync(join(f.integration, ".planning/seeds/B.md")), false);
});
