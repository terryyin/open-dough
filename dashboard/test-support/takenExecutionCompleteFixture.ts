// Published records and a paused page clock for the Taken completion journey.

import { renderSlicePlan } from "../../Distribution/tests/support/published-plan.mjs";
import { renderStorySection } from "../../Distribution/tests/support/published-seed.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import type { Page } from "@playwright/test";
import { expect, pausePageClockAt } from "./dashboardTest.ts";
import { expectMembership, parts } from "./dashboardPage.ts";
import { publishCommittedFileHistory } from "./committedFiles.ts";

const repository = "terryyin/open-dough";
export const branch = "story/complete";
const opened = new Date("2026-09-25T09:00:00.000Z");

const minutesBefore = (minutes: number) =>
  new Date(opened.getTime() - minutes * 60_000);

export const onBranch = "Completed on its story branch";
export const onTrunk = "Completed on trunk without product change";
export const allDone = "All slices done without a completion record";
export const adviceless = "Completion record without advice";
export const queued = "Queued story whose plan records completion";

export const noChange =
  "no product change, because the story delivered what it promised.";

type Story = {
  readonly title: string;
  readonly anchor: string;
  readonly agent?: string;
  readonly mode?: "trunk" | "story-branch";
};

const taken: readonly Story[] = [
  {
    title: onBranch,
    anchor: "on-branch",
    agent: "Akiho",
    mode: "story-branch",
  },
  { title: onTrunk, anchor: "on-trunk", agent: "Yuma", mode: "trunk" },
  { title: allDone, anchor: "all-done", agent: "Sola", mode: "trunk" },
  { title: adviceless, anchor: "adviceless", agent: "Mana", mode: "trunk" },
];
const queuedStory: Story = { title: queued, anchor: "queued" };
const stories: readonly Story[] = [...taken, queuedStory];

const planPath = (anchor: string) =>
  `.planning/slice-plans/094-${anchor}/PLAN.md`;
const seedPath = ".planning/seeds/SEED-094-complete.md";
const href = (anchor: string) => `seeds/SEED-094-complete.md#${anchor}`;

const entry = ({ title, anchor }: Story) =>
  makeMe.aBacklogEntry
    .with({ title, identity: `SEED-094#${anchor}`, href: href(anchor) })
    .please();

const membership = stories.map(entry);

// The seed prose the dashboard reads; each story's state is a declared fact.
const seed = `# Execution complete card fixture

${membership.map((story) => renderStorySection(story)).join("\n")}`;

const agentProfiles = taken.flatMap(({ anchor, agent, mode }) =>
  agent === undefined || mode === undefined
    ? []
    : [
        makeMe.anAgentProfile
          .executing({
            name: agent,
            identity: `SEED-094#${anchor}`,
            mode,
            branch: mode === "trunk" ? "origin/main" : branch,
            host: "claude",
          })
          .please(),
      ],
);
const committer = (minutes: number) => ({
  name: "Fixture Committer",
  email: "fixture@example.test",
  date: minutesBefore(minutes).toISOString(),
});

const description = makeMe.aRepository
  .withRevision("planned", {
    committer: committer(3 * 24 * 60),
    files: {
      [planPath("on-branch")]: renderSlicePlan(
        makeMe.aSlicePlan
          .withStatuses(["planned", "planned", "planned"])
          .please(),
        { heading: "Slices" },
      ),
    },
  })
  .withRevision("branchTake", {
    agentProfiles: agentProfiles.filter(({ mode }) => mode === "story-branch"),
    committer: committer(90),
  })
  .withRevision("trunkTakes", {
    agentProfiles: agentProfiles.filter(({ mode }) => mode === "trunk"),
    committer: committer(60),
  })
  .withRevision("branchTip", {
    parents: ["trunkTakes"],
    tags: ["fixture-complete"],
    committer: committer(40),
    files: {
      [planPath("on-branch")]: renderSlicePlan(
        makeMe.aSlicePlan
          .withStatuses(["done", "done", "done"], {
            advice: "Queue a story to show the advice on the card.",
          })
          .please(),
        { heading: "Slices" },
      ),
    },
  })
  .withRevision("adviceGap", {
    parents: ["trunkTakes"],
    committer: committer(25),
    files: {
      // A completion record whose advice section is not readable advice.
      [planPath("adviceless")]: `${renderSlicePlan(
        makeMe.aSlicePlan.withStatuses(["done", "done"]).please(),
        { heading: "Slices" },
      )}
## Execution complete

The retrospective found nothing to record.
`,
    },
  })
  .withRevision("allDone", {
    committer: committer(20),
    files: {
      [planPath("all-done")]: renderSlicePlan(
        makeMe.aSlicePlan.withStatuses(["done", "done"]).please(),
        { heading: "Slices" },
      ),
    },
  })
  .withRevision("trunk", {
    committer: committer(15),
    backlog: {
      taken: membership.slice(0, taken.length),
      queued: membership.slice(taken.length),
    },
    files: {
      [seedPath]: seed,
      [planPath("on-trunk")]: renderSlicePlan(
        makeMe.aSlicePlan
          .withStatuses(["done", "done"], { advice: noChange })
          .please(),
        { heading: "Slices" },
      ),
      [planPath("queued")]: renderSlicePlan(
        makeMe.aSlicePlan
          .withStatuses(["done"], { advice: "Queue the next story." })
          .please(),
        { heading: "Slices" },
      ),
    },
    storyStates: stories.map(({ anchor }) => ({
      identity: `SEED-094#${anchor}`,
      href: href(anchor),
      ...makeMe.aStoryPreparation
        .plannedIn(`../slice-plans/094-${anchor}/PLAN.md`)
        .please(),
    })),
  })
  .please();

export async function openTakenExecutionComplete(
  page: Page,
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
) {
  await pausePageClockAt(page, opened);
  const origin = await publishCommittedFileHistory(page, description, {
    repository,
    trunk: "trunk",
    branches: { [branch]: "branchTip" },
    afterGitHubStops,
  });
  await page.goto("/");
  await expectMembership(page, {
    taken: taken.map(({ title }) => title),
    backlog: [queued],
  });
  await expect(page.getByText("Reading plan slices…")).toHaveCount(0);
  await expect(page.getByText("Reading current slice time…")).toHaveCount(0);
  await expect(page.getByText("Reading completion time…")).toHaveCount(0);
  return { ...parts(page), branchHead: origin.at("branchTip").revision };
}
