import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderSlicePlan } from "../../Distribution/tests/support/published-plan.mjs";
import { renderStorySection } from "../../Distribution/tests/support/published-seed.mjs";
import { describedFiles } from "./describedRevisions.ts";
import { publishes } from "./support/fakeGitHub.ts";
import type { GhRequest } from "./support/ghRequest.ts";

const plan = (slug: string, title: string) => ({
  slug,
  title,
  path: `.planning/slice-plans/264-${slug}/PLAN.md`,
});
export const keptPlan = plan(
  "kept",
  "A story whose plan time is already known",
);
export const withheldPlans = [
  plan("withheld", "A story whose plan time the limit withheld"),
  plan("also-withheld", "Another story whose plan time the limit withheld"),
] as const;
export const unavailablePlan = plan(
  "unavailable",
  "A story whose plan history could not be reached",
);
export const planCommittedAt = new Date("2026-10-07T08:55:00.000Z");

export const isPlanTime = (path: string) => (request: GhRequest) =>
  request.kind === "commit-list" && request.path === path;

export function publishedPlanTimes({ besideUnavailable = false } = {}) {
  const plans = [
    keptPlan,
    ...withheldPlans,
    ...(besideUnavailable ? [unavailablePlan] : []),
  ];
  const records = plans.map((plan) => ({
    ...plan,
    entry: makeMe.aBacklogEntry
      .with({
        title: plan.title,
        identity: `SEED-264#${plan.slug}`,
        href: `seeds/SEED-264-${plan.slug}.md#${plan.slug}`,
      })
      .please(),
  }));
  const counted = renderSlicePlan(
    makeMe.aSlicePlan
      .with({
        slices: [
          makeMe.aPlanSlice
            .with({
              index: 1,
              name: "First slice",
              proof: "Observe the plan clock.",
            })
            .please(),
        ],
      })
      .please(),
    { heading: "Slices" },
  );
  const files = Object.fromEntries(
    records.flatMap(({ slug, path, entry }) => [
      [`.planning/seeds/SEED-264-${slug}.md`, renderStorySection(entry)],
      [path, counted],
    ]),
  );
  return {
    published: publishes({
      files: describedFiles({
        backlog: { taken: records.map(({ entry }) => entry) },
        files,
        storyStates: records.map(({ path, entry }) => ({
          identity: entry.identity,
          href: entry.href,
          ...makeMe.aStoryPreparation
            .plannedIn(path.replace(".planning/", "../"))
            .please(),
        })),
      }),
      committed: Object.fromEntries(
        plans.map(({ path }) => [path, planCommittedAt]),
      ),
    }),
    titles: { taken: plans.map(({ title }) => title), backlog: [] },
  };
}
