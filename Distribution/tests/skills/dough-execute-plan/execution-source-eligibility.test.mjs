// Whether published preparation supports a start, read on fetched trunk:
// readiness and dependency agreements gate a new Take and a retried
// unpublished one, not a published claim's continuation. A resumed claim's
// source must still be the one its claim was built on. The eligibility
// derivation is proved in start-eligibility.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import {
  queuedReadyRepository,
  queuedSeedWithDependencies,
  readyStoryState,
  reviewedStorySeed,
  storyA,
  storySeed,
  takeRevision,
} from "../../support/queued-repository.mjs";
import {
  integrationDeveloper,
  materializeLocalCheckout,
} from "../../support/repository-fixture.mjs";
import { resolution } from "../../support/story-dependencies-fixture.mjs";
import { git } from "./publication-test-fixtures.mjs";
import { readPublishedExecutionSource } from "../../../src/skills/dough-execute-plan/scripts/execution-source.mjs";
import { startSource } from "../../../src/skills/dough-execute-plan/scripts/execution-start-source.mjs";
import { reviewChangeReceipt } from "../../../src/skills/dough-execute-plan/scripts/execution-start-receipt.mjs";
import { requireOneShotStart } from "../../../src/skills/dough-execute-plan/scripts/one-shot-ownership.mjs";
import { backlogPath } from "../../../src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";
import { supplier } from "./workspace-publication-dependency-fixtures.mjs";

const publisherId = "publisher-trunk";
const seedPath = ".planning/seeds/A.md";
const waiting = makeMe.aSupplierAgreement
  .with({ supplier, state: "waiting" })
  .please();
const notReady = { assessment: "not-ready", reasons: ["Scope unresolved"] };
const malformedDependency = "\n```json dough-story-dependencies\n{}\n```\n";
const identity = storyA.identity;

// Story A's published source at `ref`, as a new start of it reads it.
const sourceOfA = (trunk, ref = "HEAD") =>
  readPublishedExecutionSource(
    { repository: trunk.integration, identity, publisherId },
    ref,
  );

// Trunk publishing story A's seed as `seed` over the queued ready stories.
const publishingSeed = (seed, facts = {}) =>
  queuedReadyRepository().withRevision("published", {
    files: { [seedPath]: seed },
    ...facts,
  });

test("a sibling story published after readiness leaves the ready story unchanged since review", async (t) => {
  const sibling =
    '\n<a id="sibling"></a>\n\n### Sibling story\n\n**Identity:** SEED-A#sibling\n\nPrepared after A was assessed.\n';
  const trunk = await materializeLocalCheckout(
    t,
    publishingSeed(`${reviewedStorySeed(storyA)}${sibling}`).please(),
  );
  assert.deepEqual(reviewChangeReceipt(await sourceOfA(trunk)), {
    changedSinceReview: false,
  });
});

for (const { preparation, seed, refusal } of [
  {
    preparation: "not-ready",
    seed: reviewedStorySeed(storyA, notReady).replace(
      "Execute A.",
      "Changed after review.",
    ),
    refusal: /published preparation is not-ready/,
  },
  {
    preparation: "absent",
    seed: storySeed(storyA, "Changed after review."),
    refusal: /Preparation is not recorded/,
  },
])
  test(`published ${preparation} preparation refuses the start after content changes`, async (t) => {
    const trunk = await materializeLocalCheckout(
      t,
      publishingSeed(seed).please(),
    );
    await assert.rejects(sourceOfA(trunk), { message: refusal });
  });

test("every dependency must be satisfied before a ready story starts", async (t) => {
  const third = { identity: "SUPPLIER-3", href: "seeds/third.md" };
  const satisfied = (to) =>
    makeMe.aSupplierAgreement
      .with({ supplier: to, state: "satisfied", resolution })
      .please();
  const waitingOn = makeMe.aSupplierAgreement
    .with({ supplier: third, state: "waiting" })
    .please();
  const dependingOn = (agreements) => ({
    files: { [seedPath]: queuedSeedWithDependencies(storyA, agreements) },
  });
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository()
      .withRevision("partial", dependingOn([satisfied(supplier), waitingOn]))
      .withRevision(
        "complete",
        dependingOn([satisfied(supplier), satisfied(third)]),
      )
      .please(),
  );
  await assert.rejects(sourceOfA(trunk, trunk.revisions.partial), {
    message: /^execution is blocked by SUPPLIER-3/,
  });
  await sourceOfA(trunk, trunk.revisions.complete);
});

test("one start refusal names a waiting dependency and a not-ready assessment", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    publishingSeed(
      queuedSeedWithDependencies(storyA, [waiting], notReady),
    ).please(),
  );
  await assert.rejects(sourceOfA(trunk), {
    message:
      /^execution is blocked by SEED-B#b.*; and published preparation is not-ready: Scope unresolved$/s,
  });
});

for (const { problem, seed, refusal } of [
  {
    problem: "a published blocker",
    seed: queuedSeedWithDependencies(storyA, [waiting]),
    refusal: /execution is blocked by SEED-B#b/,
  },
  {
    problem: "a malformed published dependency",
    seed: storySeed(storyA, "Execute A.") + malformedDependency,
    refusal: /dependency schema version/,
  },
])
  test(`${problem} refuses both a queued start and a queued one-shot start`, async (t) => {
    const trunk = await materializeLocalCheckout(
      t,
      publishingSeed(seed, { storyStates: [readyStoryState(storyA)] }).please(),
    );
    await assert.rejects(sourceOfA(trunk), { message: refusal });
    await assert.rejects(
      requireOneShotStart(trunk.integration, "HEAD", identity, backlogPath),
      { message: refusal },
    );
  });

// A retained Take of story A on trunk's tip: a published claim's, or an
// interrupted one whose candidate never reached trunk.
async function retainedTake(trunk, published) {
  const candidateSha = published
    ? trunk.revisions.taken
    : (
        await git(trunk.integration, "commit-tree", "HEAD^{tree}", "-m", "Take")
      ).stdout.trim();
  const startingRevision = trunk.revisions.base;
  const request = { repository: trunk.integration, identity, publisherId };
  return { ...request, retained: { startingRevision, candidateSha } };
}

// Trunk where story A's claim was published, then story A's seed changed to
// `seed`.
const claimedThenPublishing = (seed) =>
  queuedReadyRepository()
    .withRevision(
      "taken",
      takeRevision({
        story: storyA,
        queued: [],
        agent: "Yui",
        committer: integrationDeveloper,
      }),
    )
    .withRevision("changed", { files: { [seedPath]: seed } });

// An unpublished retry owns no claim: a blocker published since refuses it.
for (const { listed, trunkOf } of [
  { listed: "queued", trunkOf: publishingSeed },
  { listed: "Taken", trunkOf: claimedThenPublishing },
])
  test(`a retried unpublished Take of ${listed} work is refused by a blocker published since`, async (t) => {
    const trunk = await materializeLocalCheckout(
      t,
      trunkOf(queuedSeedWithDependencies(storyA, [waiting])).please(),
    );
    const retry = await retainedTake(trunk, false);
    await assert.rejects(readPublishedExecutionSource(retry, "HEAD"), {
      message: /execution is blocked/,
    });
  });

// Reads the resumed source as the start does, checking its retained basis.
async function resumedSource(request) {
  const source = startSource(request);
  await source.retainedBasis(request, await source.read(request, "HEAD"));
}

test("continued Taken work reports whether its content changed since review", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    claimedThenPublishing(
      reviewedStorySeed(storyA).replace("Execute A.", "Changed after review."),
    )
      .withRevision("reviewed", {
        files: { [seedPath]: reviewedStorySeed(storyA) },
      })
      .please(),
  );
  const changes = await Promise.all(
    [trunk.revisions.changed, trunk.revisions.reviewed].map(async (ref) =>
      reviewChangeReceipt(await sourceOfA(trunk, ref)),
    ),
  );
  assert.deepEqual(changes, [
    { changedSinceReview: true },
    { changedSinceReview: false },
  ]);
});

test("a dependency added after a published claim interrupts neither its continuation nor its resume", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    claimedThenPublishing(
      queuedSeedWithDependencies(storyA, [waiting]),
    ).please(),
  );
  await sourceOfA(trunk);
  await resumedSource(await retainedTake(trunk, true));
});

for (const { claim, published, trunkOf } of [
  { claim: "a published", published: true, trunkOf: claimedThenPublishing },
  { claim: "an unpublished", published: false, trunkOf: publishingSeed },
])
  test(`resuming ${claim} claim refuses a story contract changed since its basis`, async (t) => {
    const changed = reviewedStorySeed(storyA).replace(
      "Execute A.",
      "Another story contract.",
    );
    const trunk = await materializeLocalCheckout(t, trunkOf(changed).please());
    await assert.rejects(resumedSource(await retainedTake(trunk, published)), {
      message: /selected published source changed since retained claim basis/,
    });
  });
