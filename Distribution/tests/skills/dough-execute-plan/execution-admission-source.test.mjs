// Which drafts the source read admits, and which admissions it refuses before
// anything is claimed: work already listed or completed, a draft lacking what
// an admitted story needs, an unresolved published or drafted dependency, and
// an owned draft whose seed number is taken or whose retained candidate
// disagrees. The real startup command's refusal, which writes nothing and
// keeps every draft, is proved in
// workspace-publication-admission-refusal.test.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { direction } from "../../support/product-backlog-fixture.mjs";
import {
  queuedReadyRepository,
  queuedSeedWithDependency,
  reviewedStorySeed,
  storyA,
  storyB,
  withStoryDependencies,
} from "../../support/queued-repository.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import {
  storySection,
  withFacts,
  writeDraft,
} from "./workspace-publication-admission-fixtures.mjs";
import { supplier } from "./workspace-publication-dependency-fixtures.mjs";
import { readAdmissionSource } from "../../../src/skills/dough-execute-plan/scripts/execution-admission-source.mjs";
import { renderDoneRecord } from "../../../src/skills/dough-product-backlog/scripts/product-backlog-done-record.mjs";

const seedPath = ".planning/seeds/A.md";
const storyN = { identity: "SEED-A#n", link: "seeds/A.md#n", title: "Story N" };
const sectionN = storySection("n", storyN.identity, "Story N", "Deliver N.");
const withN = (seed, approach = "unselected") =>
  withFacts(`${seed}\n${sectionN}`, storyN.link, storyN.identity, approach);
const waiting = makeMe.aSupplierAgreement
  .with({ supplier, state: "waiting" })
  .please();
// Story N's section in `seed` waiting on Story B.
const waitingN = (seed) =>
  withStoryDependencies(seed, { ...storyN, href: storyN.link }, [waiting]);
const linkedPlanB = makeMe.aBacklogEntry
  .with({ ...storyB, plan: { label: "plan", target: "slice-plans/B/PLAN.md" } })
  .please();
const doneD = renderDoneRecord(
  makeMe.aDoneRecord
    .with({
      identity: "SEED-A#d",
      title: "Story D before",
      completedAt: "2026-10-20T08:30:00.000Z",
    })
    .please(),
);

// Each row publishes `trunk` facts over the queued ready stories, drafts
// `drafts(seed)` (path to text, given seed A as trunk has it) in the default
// checkout, and admits `request` over Story N.
for (const { name, trunk = {}, drafts = () => ({}), request = {}, refusal } of [
  {
    name: "a drafted story without preparation facts",
    drafts: (seed) => ({ [seedPath]: `${seed}\n${sectionN}` }),
    refusal: /has no recorded preparation facts/,
  },
  {
    name: "a drafted story without a Goal",
    drafts: (seed) => ({
      [seedPath]: withFacts(
        `${seed}\n${sectionN.replace(/\*\*Goal:.*\n/, "Text.\n")}`,
        storyN.link,
        storyN.identity,
        "unselected",
      ),
    }),
    refusal:
      /seeds\/A\.md#n has no recorded Goal; write it as `\*\*Goal:\*\* <text>` in the story's section$/,
  },
  {
    name: "queued work",
    request: { identity: storyA.identity, link: storyA.href },
    refusal: /already queued on fetched trunk/,
  },
  {
    name: "a home naming another identity",
    drafts: (seed) => ({ [seedPath]: withN(seed) }),
    request: { identity: "SEED-A#other" },
    refusal: /names identity "SEED-A#n", not "SEED-A#other"/,
  },
  {
    name: "a home already listed under another identity",
    request: { link: storyA.href },
    refusal:
      /canonical home "seeds\/A\.md#a" is already listed .* as identity "SEED-A#a"/,
  },
  {
    name: "a planless story requested with a plan",
    drafts: (seed) => ({ [seedPath]: withN(seed, "planless") }),
    request: { plan: "slice-plans/N/PLAN.md" },
    refusal: /a planless story links no plan/,
  },
  {
    name: "a home that is already another entry's plan",
    trunk: { backlog: { direction, queued: [storyA, linkedPlanB] } },
    drafts: () => ({
      ".planning/slice-plans/B/PLAN.md": withFacts(
        "# Plan B\n\n**Identity:** slice-plans/B\n\n**Goal:** Deliver B.\n",
        "slice-plans/B/PLAN.md",
        "slice-plans/B",
        "unselected",
      ),
    }),
    request: { identity: "slice-plans/B", link: "slice-plans/B/PLAN.md" },
    refusal: /"slice-plans\/B\/PLAN\.md" is already the plan of "SEED-B#b"/,
  },
  {
    name: "an identity a trunk done record names",
    trunk: { files: { ".planning/done/SEED-A_d.json": doneD } },
    drafts: (seed) => ({
      [seedPath]: withFacts(
        `${seed}\n${storySection("d", "SEED-A#d", "Story D", "Deliver D.")}`,
        "seeds/A.md#d",
        "SEED-A#d",
        "unselected",
      ),
    }),
    request: { identity: "SEED-A#d", link: "seeds/A.md#d" },
    refusal:
      /Identity "SEED-A#d" names completed work: done record done\/SEED-A_d\.json records "Story D before", completed at 2026-10-20T08:30:00\.000Z\. .*allocate a different identity/,
  },
  {
    name: "a drafted story waiting on a dependency",
    drafts: (seed) => ({ [seedPath]: waitingN(withN(seed)) }),
    refusal: /execution is blocked by SEED-B#b/,
  },
  {
    name: "an older draft of a published story waiting on a dependency",
    trunk: {
      files: { [seedPath]: waitingN(withN(reviewedStorySeed(storyA))) },
    },
    drafts: () => ({ [seedPath]: withN(reviewedStorySeed(storyA)) }),
    refusal: /execution is blocked by SEED-B#b/,
  },
  {
    name: "queued work carried into admission while waiting on a dependency",
    trunk: { files: { [seedPath]: queuedSeedWithDependency(storyA, waiting) } },
    request: { identity: storyA.identity, link: storyA.href, carry: true },
    refusal: /execution is blocked by SEED-B#b/,
  },
])
  test(`admitting ${name} is refused`, async (t) => {
    const { integration } = await materializeLocalCheckout(
      t,
      queuedReadyRepository().withRevision("trunk", trunk).please(),
    );
    const seed = readFileSync(join(integration, seedPath), "utf8");
    for (const [path, text] of Object.entries(drafts(seed)))
      writeDraft({ integration }, path, text);
    await assert.rejects(
      readAdmissionSource(
        { repository: integration, integration, ...storyN, ...request },
        "HEAD",
      ),
      { message: refusal },
    );
  });

test("a drafted story whose Goal is written **Goal.** is admitted", async (t) => {
  const { integration } = await materializeLocalCheckout(
    t,
    queuedReadyRepository().please(),
  );
  const seed = readFileSync(join(integration, seedPath), "utf8");
  const draft = withN(seed).replace("Goal:** Deliver N", "Goal.** Deliver N");
  writeDraft({ integration }, seedPath, draft);
  const request = { repository: integration, integration, ...storyN };
  const { selectedSource } = await readAdmissionSource(request, "HEAD");
  assert.match(selectedSource, /\*\*Goal\.\*\* Deliver N\./);
});

// A fresh owned draft of the first seed number, drafted at trunk's `base`.
const ownedDraft = {
  identity: "SEED-001#ad-hoc-work",
  link: "seeds/SEED-001-ad-hoc-work.md#ad-hoc-work",
  title: "Owned work",
};
const ownedRequest = ({ integration, revisions }) => ({
  ...ownedDraft,
  repository: integration,
  ownedDraft: { basis: revisions.base, goal: "Do owned work." },
});

test("an owned draft whose seed number trunk has since used is refused", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository()
      .withRevision("rival", {
        files: {
          ".planning/seeds/SEED-001-elsewhere.md":
            "---\nid: SEED-001\n---\n\n# Rival seed\n",
        },
      })
      .please(),
  );
  await assert.rejects(readAdmissionSource(ownedRequest(trunk), "HEAD"), {
    message: /SEED-001#ad-hoc-work has already been used/,
  });
});

test("an owned draft disagreeing with its retained admission candidate is refused", async (t) => {
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository()
      .withRevision("candidate", {
        files: { ".planning/seeds/SEED-001-ad-hoc-work.md": "Other work.\n" },
      })
      .please(),
  );
  await assert.rejects(
    readAdmissionSource(ownedRequest(trunk), "HEAD", trunk.trunkSha),
    { message: /disagrees with the retained admission candidate/ },
  );
});
