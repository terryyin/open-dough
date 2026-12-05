// A supplier visit's reconciliation journey after the supplier's cleanup:
// each discovered consumer gets its own evidenced outcome. Consumer intent is
// starting input; the real commands own outcome records.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { identityLine } from "../../src/skills/dough-product-backlog/scripts/product-backlog-identity.mjs";
import { makeMe } from "./makeMe.mjs";
import { withStoryDependencies } from "./queued-repository.mjs";
import {
  fixture,
  consumer,
  supplier,
  supplierPlan,
  plan,
  publish,
  cleanupSupplier,
  discover,
  resolveConsumer,
  readDependencies,
} from "./supplier-dependency-fixture.mjs";

const question =
  "Which endpoint compatibility behavior does the consumer promise?";
const supplierCondition =
  "The integrated supplier endpoint supports fractional-second retry intervals.";
const boundedAssumption = "Retry intervals use milliseconds.";
const verifiedAssumption = "Retry intervals use seconds.";
const consumers = [
  {
    entry: makeMe.aBacklogEntry
      .with({ identity: "RECON-DECISION", href: "seeds/decision.md" })
      .please(),
    goal: "Show retry intervals; compatibility behavior is unspecified.",
    condition: undefined,
  },
  {
    entry: makeMe.aBacklogEntry
      .with({
        identity: "RECON-MISSING-CAPABILITY",
        href: "seeds/missing-capability.md",
      })
      .please(),
    goal: "Show fractional-second retry intervals in the consumer UI.",
    condition: supplierCondition,
  },
];
const [decision, missingCapability] = consumers.map(({ entry }) => entry);

const textAt = (f, path) => readFileSync(join(f.integration, path), "utf8");
const writeAt = (f, path, text) =>
  writeFileSync(join(f.integration, path), text);

async function reconciliationFixture(t) {
  const f = await fixture(t);
  writeAt(
    f,
    ".planning/seeds/A.md",
    textAt(f, ".planning/seeds/A.md").replace(
      "**Goal:** Deliver late work.",
      "**Goal:** Show retry intervals in seconds. Scope: update existing contract assumptions only.",
    ),
  );
  writeAt(f, f.late.planPath, `# Retry plan\n\n${boundedAssumption}\n`);
  for (const { entry, goal, condition } of consumers) {
    const home = `# Consumer\n\n${identityLine(entry.identity)}\n\n**Goal:** ${goal}\n`;
    writeAt(
      f,
      `.planning/${entry.href}`,
      withStoryDependencies(home, entry, [
        makeMe.aSupplierAgreement
          .with({ supplier, state: "waiting", condition })
          .please(),
      ]),
    );
  }
  writeAt(
    f,
    supplierPlan,
    `${plan("done")}\nContract proof: retry interval is in seconds; legacy requests are rejected; fractional-second intervals are rejected.\n`,
  );
  const evidence = await publish(
    f,
    "completed seconds endpoint and consumer intentions",
  );
  return { ...f, evidence, accepted: await cleanupSupplier(f) };
}

const outcome = (f, state, summary, extra = {}) => ({
  state,
  resolution: { revision: f.evidence, path: ".planning/seeds/B.md#b", summary },
  ...extra,
});

test("supplier visit reconciles settled assumptions independently and retains evidenced choices after cleanup", async (t) => {
  const f = await reconciliationFixture(t);
  const discovered = await discover(f);
  assert.deepEqual(discovered.problems, []);
  assert.deepEqual(
    discovered.consumers.map((entry) => entry.identity).sort(),
    [
      consumer.identity,
      f.sibling.identity,
      decision.identity,
      missingCapability.identity,
    ].sort(),
  );

  // This explicit edit represents the bounded agent judgment, not a text-matching
  // inference by the command. Existing seconds intent settles the contract unit.
  writeAt(
    f,
    f.late.planPath,
    textAt(f, f.late.planPath).replace(boundedAssumption, verifiedAssumption),
  );
  for (const [story, judged] of [
    [
      f.sibling,
      outcome(
        f,
        "satisfied",
        `Verified ${f.late.planPath} seconds assumption against the completed endpoint proof and unchanged consumer seconds goal; no consumer implementation was required by this condition.`,
      ),
    ],
    [
      decision,
      outcome(
        f,
        "decision-needed",
        ".planning/seeds/decision.md leaves compatibility unspecified; the supplier rejects legacy requests. Supporting legacy requests or refusing them remains a developer choice. Next action: developer settles that promise.",
        { decision: question },
      ),
    ],
    [
      missingCapability,
      outcome(
        f,
        "waiting",
        ".planning/seeds/missing-capability.md needs fractional-second intervals, but the integrated supplier rejects them. Next action: deliver and verify that supplier capability; the supplier condition remains unfulfilled.",
      ),
    ],
  ]) {
    const result = await resolveConsumer(
      f,
      story,
      f.evidence,
      f.accepted,
      judged,
    );
    assert.equal(result.code, 0, result.stderr);
  }

  assert.equal(
    (await readDependencies(f.project, f.sibling)).blocking.length,
    0,
  );
  assert.equal(
    textAt(f, f.late.planPath),
    `# Retry plan\n\n${verifiedAssumption}\n`,
  );
  const choice = await readDependencies(f.project, decision);
  assert.equal(choice.blocking[0].state, "decision-needed");
  assert.equal(choice.blocking[0].decision, question);
  assert.match(
    choice.blocking[0].resolution.summary,
    /Condition remains unresolved/,
  );
  assert.doesNotMatch(
    choice.blocking[0].resolution.summary,
    /Condition satisfied:/,
  );
  const required = await readDependencies(f.project, missingCapability);
  assert.equal(required.blocking[0].state, "waiting");
  assert.equal(required.blocking[0].condition, supplierCondition);
  assert.match(
    required.blocking[0].resolution.summary,
    /supplier condition remains unfulfilled/,
  );
});
