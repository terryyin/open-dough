// A declared plan naming the story's own home, the home itself or a section
// of it, is never linked: queued work reads it from published preparation,
// admitted work from its drafts in the default checkout.
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { direction } from "../../support/product-backlog-fixture.mjs";
import {
  queuedReadyRepository,
  storyA,
  storyB,
} from "../../support/queued-repository.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import {
  computeBasis,
  recordStoryState,
} from "../../../src/skills/dough-product-backlog/scripts/product-backlog-story-state.mjs";
import { readAdmissionSource } from "../../../src/skills/dough-execute-plan/scripts/execution-admission-source.mjs";
import { readPublishedExecutionSource } from "../../../src/skills/dough-execute-plan/scripts/execution-source.mjs";
import {
  storySection,
  writeDraft,
} from "./workspace-publication-admission-fixtures.mjs";

// `source` with ready preparation that declares `plan`, the home itself or a
// section of it, as its plan.
function readyAsItsOwnPlan(source, href, identity, plan) {
  return recordStoryState(
    source,
    {
      href,
      identity,
      refinement: "refined",
      approach: "planned",
      plan,
      assessment: "ready",
      reasons: [],
      expectedBasis: computeBasis(source),
    },
    { planIsCanonical: true },
  ).source;
}

const seedStory = (key) => {
  const identity = `SEED-${key.toUpperCase()}#${key}`;
  const href = `seeds/${key.toUpperCase()}.md#${key}`;
  const seed = `---\nid: SEED-${key.toUpperCase()}\n---\n\n# Seed\n\n${storySection(key, identity, `Story ${key}`, `Deliver ${key}.`)}`;
  return { identity, href, seed, path: `seeds/${key.toUpperCase()}.md` };
};
const storyD = seedStory("d");
const storyE = seedStory("e");
// Correction C in the legacy shape a correction had before corrections got
// stories: its backlog link is its own recorded plan.
const correctionC = {
  identity: "slice-plans/C",
  href: "slice-plans/C/PLAN.md",
  path: "slice-plans/C/PLAN.md",
  seed: "# Correction C\n\n**Identity:** slice-plans/C\n\nCorrect C.\n",
};

for (const { name, story, plan } of [
  { name: "its own seed", story: storyD, plan: "D.md" },
  { name: "a section of its own seed", story: storyE, plan: "E.md#e" },
  {
    name: "a legacy correction's own plan",
    story: correctionC,
    plan: "PLAN.md",
  },
])
  test(`queued work declaring ${name} as its plan selects no plan link`, async (t) => {
    const entry = makeMe.aBacklogEntry
      .with({ identity: story.identity, href: story.href, title: "Own plan" })
      .please();
    const trunk = await materializeLocalCheckout(
      t,
      queuedReadyRepository()
        .withRevision("queue own plan", {
          backlog: { direction, queued: [entry, storyA, storyB] },
          files: {
            [`.planning/${story.path}`]: readyAsItsOwnPlan(
              story.seed,
              story.href,
              story.identity,
              plan,
            ),
          },
        })
        .please(),
    );
    const source = await readPublishedExecutionSource(
      {
        repository: trunk.integration,
        publisherId: "publisher-trunk",
        identity: story.identity,
        plan: story.path,
      },
      "HEAD",
    );
    assert.equal(source.planTarget, undefined);
  });

test("admitted work declaring its own seed as its plan selects no plan link", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository().please(),
  );
  writeDraft(
    trunk,
    `.planning/${storyD.path}`,
    readyAsItsOwnPlan(storyD.seed, storyD.href, storyD.identity, "D.md"),
  );
  const source = await readAdmissionSource(
    {
      repository: trunk.integration,
      integration: trunk.integration,
      identity: storyD.identity,
      link: storyD.href,
      title: "Story D",
    },
    "HEAD",
  );
  assert.equal(source.planTarget, undefined);
});

test("queued work whose own seed plan decides Trunk Mode refuses a Story Branch start", async (t) => {
  const story = seedStory("f");
  const decided = story.seed.replace(
    "Deliver f.",
    "Deliver f.\n\n#### Current decisions\n\n- This plan uses Trunk Mode (`--trunk`).",
  );
  const entry = makeMe.aBacklogEntry
    .with({ identity: story.identity, href: story.href, title: "Own plan" })
    .please();
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository()
      .withRevision("queue own plan", {
        backlog: { direction, queued: [entry, storyA, storyB] },
        files: {
          [`.planning/${story.path}`]: readyAsItsOwnPlan(
            decided,
            story.href,
            story.identity,
            "F.md",
          ),
        },
      })
      .please(),
  );
  const request = {
    repository: trunk.integration,
    publisherId: "publisher-trunk",
    identity: story.identity,
  };
  await assert.rejects(
    readPublishedExecutionSource({ ...request, mode: "story-branch" }, "HEAD"),
    { fields: { decidedMode: "trunk", requestedMode: "story-branch" } },
  );
  const source = await readPublishedExecutionSource(
    { ...request, mode: "trunk" },
    "HEAD",
  );
  assert.equal(source.planTarget, undefined);
});
