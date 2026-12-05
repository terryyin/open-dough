// The plan a start selects from fetched trunk, by the backlog's one plan-link
// rule: a link to a section of the declared plan links that plan, and a link
// to a different plan file is refused naming the entry's list. A declared plan
// naming the story's own home is in `execution-source-own-plan.test.mjs`. A plan requested with `--plan`
// is compared by the same rule. Queued and continued Taken work read published
// preparation; admitted work reads its drafts in the default checkout. The
// Take that writes the selected link is proved with the backlog's take.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { direction } from "../../support/product-backlog-fixture.mjs";
import {
  queuedReadyRepository,
  storyA,
  storyB,
} from "../../support/queued-repository.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import { readAdmissionSource } from "../../../src/skills/dough-execute-plan/scripts/execution-admission-source.mjs";
import { readPublishedExecutionSource } from "../../../src/skills/dough-execute-plan/scripts/execution-source.mjs";
import { claimCommitMessage } from "../../../src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs";
import {
  storySection,
  withFacts,
  writeDraft,
} from "./workspace-publication-admission-fixtures.mjs";

const publisherId = "publisher-trunk";

// The published source a start of `identity` reads at trunk's tip.
const publishedSource = (trunk, request) =>
  readPublishedExecutionSource(
    { repository: trunk.integration, publisherId, ...request },
    "HEAD",
  );

// The source an admission of `identity` reads from the default checkout's
// drafts onto trunk's tip.
const admittedSource = (trunk, request) =>
  readAdmissionSource(
    {
      repository: trunk.integration,
      integration: trunk.integration,
      ...request,
    },
    "HEAD",
  );

const linkedTo = (target) =>
  makeMe.aBacklogEntry
    .with({ ...storyA, plan: { label: "plan", target } })
    .please();

// Trunk whose story A entry, in `backlog`, was published by a claim commit.
const trunkListing = (backlog) =>
  queuedReadyRepository().withRevision("listed", {
    message: claimCommitMessage(storyA.identity, publisherId),
    backlog: { direction, ...backlog },
  });

test("a queued entry linking a section of its declared plan selects that plan", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    trunkListing({
      queued: [linkedTo("slice-plans/A/PLAN.md#ordered-slices"), storyB],
    }).please(),
  );
  const source = await publishedSource(trunk, { identity: storyA.identity });
  assert.equal(source.planTarget, "slice-plans/A/PLAN.md");
});

for (const { list, backlog } of [
  {
    list: "queued",
    backlog: { queued: [linkedTo("slice-plans/B/PLAN.md"), storyB] },
  },
  {
    list: "Taken",
    backlog: { taken: [linkedTo("slice-plans/B/PLAN.md")], queued: [storyB] },
  },
])
  test(`a ${list} entry linking a different plan file is refused naming its list`, async (t) => {
    const trunk = await materializeLocalCheckout(
      t,
      trunkListing(backlog).please(),
    );
    await assert.rejects(
      publishedSource(trunk, { identity: storyA.identity }),
      {
        message: new RegExp(`^${list} plan link disagrees`),
      },
    );
  });

test("a requested section of the declared plan requests that plan", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository().please(),
  );
  const source = await publishedSource(trunk, {
    identity: storyA.identity,
    plan: "slice-plans/A/PLAN.md#ordered-slices",
  });
  assert.equal(source.planTarget, "slice-plans/A/PLAN.md");
});

test("a requested plan other than the declared one is refused", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository().please(),
  );
  await assert.rejects(
    publishedSource(trunk, {
      identity: storyA.identity,
      plan: "slice-plans/B/PLAN.md",
    }),
    { message: /^requested plan disagrees/ },
  );
});

test("a malformed published backlog is refused", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository()
      .withRevision("malformed", {
        files: {
          ".planning/PRODUCT-BACKLOG.md":
            "# Product backlog\r\n\r\n## Taken\r\n",
        },
      })
      .please(),
  );
  await assert.rejects(publishedSource(trunk, { identity: storyA.identity }), {
    message: /Expected exactly one "## Backlog list"/,
  });
});

// Story N drafted in seed A of the default checkout, planned in plan N.
function draftPlannedStoryN(trunk) {
  const identity = "SEED-A#n";
  const link = "seeds/A.md#n";
  const seedPath = ".planning/seeds/A.md";
  writeDraft(trunk, ".planning/slice-plans/N/PLAN.md", "# Plan N\n");
  const local = readFileSync(join(trunk.integration, seedPath), "utf8");
  const section = storySection("n", identity, "Story N", "Deliver N.");
  writeDraft(
    trunk,
    seedPath,
    withFacts(
      `${local}\n${section}`,
      link,
      identity,
      "planned",
      "../slice-plans/N/PLAN.md",
    ),
  );
  return { identity, link, title: "Story N" };
}

test("admitted work requesting a section of its declared plan selects that plan", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository().please(),
  );
  const source = await admittedSource(trunk, {
    ...draftPlannedStoryN(trunk),
    plan: "slice-plans/N/PLAN.md#ordered-slices",
  });
  assert.equal(source.planTarget, "slice-plans/N/PLAN.md");
});

test("admitted work requesting a plan other than the declared one is refused", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository().please(),
  );
  await assert.rejects(
    admittedSource(trunk, {
      ...draftPlannedStoryN(trunk),
      plan: "slice-plans/B/PLAN.md",
    }),
    { message: /^requested plan disagrees/ },
  );
});
