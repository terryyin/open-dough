// The supplier evidence a consumer judgment is recorded with: a full
// before-cleanup revision on the accepted integration target whose supplier
// home names the supplier and whose plan, or explicit planless proof, shows
// the outcome complete. Read-only history shared by every case.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { supplierCompletion } from "../../src/skills/dough-product-backlog/scripts/product-backlog-dependency-completion.mjs";
import { makeMe } from "./makeMe.mjs";
import {
  queuedReadyRepository,
  storyB as supplier,
  storySeed,
} from "./queued-repository.mjs";
import { materializeRepository } from "./repository-fixture.mjs";
import {
  git,
  plan,
  revParse,
  supplierPlan,
} from "./supplier-dependency-fixture.mjs";

const supplierHome = ".planning/seeds/B.md";
const history = await materializeRepository(
  queuedReadyRepository({ queued: [supplier] })
    .withRevision("planned", {
      message: "supplier plans its slice",
      files: { [supplierPlan]: plan("planned") },
    })
    .withRevision("completed", {
      message: "supplier completes its plan",
      files: { [supplierPlan]: plan("done") },
    })
    .withRevision("misnamed", {
      message: "another identity at the supplier home",
      files: {
        [supplierHome]: storySeed(
          { ...supplier, identity: "WRONG-SUPPLIER" },
          "Execute B.",
        ),
      },
    })
    .withRevision("planless", {
      message: "planless supplier with its outcome proof",
      files: {
        [supplierHome]: storySeed(supplier, "Delivered selected endpoint."),
        ".planning/proof.md": "The endpoint passed its promised observation.\n",
      },
    })
    .withRevision("cleaned", {
      message: "spent supplier source and plan removed",
      remove: [supplierHome, supplierPlan],
    })
    .please(),
);
after(history.cleanup);
writeFileSync(join(history.integration, "local.txt"), "unpublished\n");
await git(history.integration, "add", "local.txt");
await git(history.integration, "commit", "-q", "-m", "unpublished work");
const unpublished = await revParse(history.integration, "HEAD");
const { revisions, trunkSha: accepted } = history;
const receipt = `Accepted integration: ${accepted} on origin/refs/heads/main.`;
const summary = "Endpoint proof establishes the selected contract.";

function judged(revision, facts = {}) {
  return makeMe.aSupplierAgreement
    .with({
      supplier,
      state: "satisfied",
      resolution: { revision, path: ".planning/seeds/B.md#b", summary },
      ...facts,
    })
    .please();
}

function completion(dependency, values = {}) {
  return supplierCompletion(
    join(history.integration, ".planning/PRODUCT-BACKLOG.md"),
    dependency,
    {
      "accepted-revision": accepted,
      remote: "origin",
      target: "main",
      ...values,
    },
  );
}

test("a completed planned supplier is returned with its accepted integration", async () => {
  const dependency = judged(revisions.completed);

  assert.deepEqual(await completion(dependency), {
    revision: revisions.completed,
    path: ".planning/seeds/B.md#b",
    summary: `${summary}\nCondition satisfied: ${dependency.condition}\n${receipt}`,
  });
});

test("an unresolved judgment's receipt keeps its condition unresolved", async () => {
  const dependency = judged(revisions.completed, { state: "waiting" });

  const { summary: recorded } = await completion(dependency);

  assert.ok(
    recorded.endsWith(
      `\nCondition remains unresolved: ${dependency.condition}\n${receipt}`,
    ),
    recorded,
  );
});

test("a summary already ending with its receipt is returned unchanged", async () => {
  const first = await completion(judged(revisions.completed));

  const again = await completion(
    judged(revisions.completed, { resolution: first }),
  );

  assert.equal(again.summary, first.summary);
});

test("a planless supplier completes with explicit readable outcome proof", async () => {
  const recorded = await completion(judged(revisions.planless), {
    "planless-complete": true,
    "completion-file": ".planning/proof.md",
  });

  assert.equal(recorded.revision, revisions.planless);
});

for (const [name, dependency, refusal] of [
  [
    "an unfinished plan",
    judged(revisions.planned),
    /every planned slice must be done/,
  ],
  [
    "evidence outside the integration target",
    judged(unpublished),
    /contained in the authorized integration target/,
  ],
  [
    "a supplier home naming another identity",
    judged(revisions.misnamed),
    /does not name the selected identity/,
  ],
  [
    "a revision without the supplier home",
    judged(revisions.cleaned),
    /completion evidence could not be established/,
  ],
  [
    "a path other than the supplier home",
    judged(revisions.completed, {
      resolution: {
        revision: revisions.completed,
        path: ".planning/seeds/A.md#a",
        summary,
      },
    }),
    /Resolution path must name the recoverable supplier canonical home/,
  ],
  [
    "a planless supplier without an explicit judgment",
    judged(revisions.planless),
    /Planless supplier needs an explicit outcome judgment/,
  ],
]) {
  test(`${name} is refused`, async () => {
    await assert.rejects(completion(dependency), refusal);
  });
}
