// Real trunk and story-branch publications with independently held Board fact
// groups. Membership and every held request precede release or failure.

import type { Page } from "@playwright/test";
import { z } from "zod";
import {
  readStoryDependencies,
  updateStoryDependency,
} from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-story-dependencies.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import type { RepositoryBuilder } from "../../Distribution/tests/support/repositoryTestData.mjs";
import { renderStorySection } from "../../Distribution/tests/support/published-seed.mjs";
import { integrationDeveloper } from "../../Distribution/tests/support/repository-revision-commit.mjs";
import { expect, pausePageClockAt } from "./dashboardTest.ts";
import { publishCommittedFileHistory } from "./committedFiles.ts";
import { expectMembership, shortRevision, parts } from "./dashboardPage.ts";
import { executed } from "./recentlyDoneRecords.ts";
import {
  afterTake,
  clockedFacts,
  committed,
  files,
  justTaken,
  opened,
  planPath,
  repository,
  stories,
  takes,
} from "./sliceClockRecords.ts";
import {
  factGroups,
  holdFactGroupAnswers,
  type FactGroup,
} from "./support/heldFactGroupAnswers.ts";

export type { FactGroup } from "./support/heldFactGroupAnswers.ts";
export const takenCanonicalPath = ".planning/seeds/SEED-091-clock.md";
export const preparing = "Prepare beside independently read work";
const preparingIdentity = "SEED-091#preparing";
export const preparingPath = ".planning/seeds/SEED-091-preparing.md";
const preparingHref = "seeds/SEED-091-preparing.md#preparing";
export const purpose =
  "Make canonical preparation facts useful before profiles answer.";
const plan = files[planPath("after-take")] ?? "";
const branch = "story/available-facts";
export const preparer = "Pat Preparer";
const minutesBefore = (minutes: number) =>
  new Date(opened.getTime() - minutes * 60_000);
const branchCommitTime = minutesBefore(7);

const preparingStory = makeMe.aBacklogEntry
  .with({
    identity: preparingIdentity,
    href: preparingHref,
    title: preparing,
  })
  .please();
const preparingText = renderStorySection(preparingStory, { goal: purpose });
// The seed prose, with the supplier agreement the dependency writer records.
const withAgreement = z.string().parse(
  updateStoryDependency(preparingText, {
    identity: preparingStory.identity,
    href: preparingStory.href,
    expectedBasis: readStoryDependencies(preparingText, preparingStory.href)
      .basis,
    dependency: makeMe.aSupplierAgreement
      .with({
        supplier: {
          identity: "SEED-091#after-take",
          href: "seeds/SEED-091-clock.md#after-take",
        },
        implementation: "Published preparation contract",
        rationale: "The consumer needs the supplier's canonical contract.",
        condition: "The supplier's contract is integrated and verified.",
        state: "waiting",
      })
      .please(),
  }).source,
);

// The slice clock records (./sliceClockRecords.ts) queuing one more story,
// then that story prepared: planned and assessed Ready, an execution and a
// preparation profile, and the done record every journey reads. The branch
// publishes its own plan, with both slices still planned.
const clock = clockedFacts({ queued: [preparingStory] });
type ClockAgent = keyof typeof takes;
const agents = Object.keys(takes) as ClockAgent[];
const clockHistory = agents.reduce<RepositoryBuilder<"clock" | ClockAgent>>(
  (history, agent) => {
    const { committer, committedAt } = takes[agent];
    const profile = clock.agentProfiles?.find(({ name }) => name === agent);
    if (
      profile === undefined ||
      committedAt === null ||
      committedAt === undefined
    )
      throw new Error(`Missing clock allocation for ${agent}`);
    return history.withRevision(agent, {
      agentProfiles: [profile],
      committer: {
        ...integrationDeveloper,
        name: committer,
        date: committedAt.toISOString(),
      },
    });
  },
  makeMe.aRepository.withRevision("clock", { ...clock, agentProfiles: [] }),
);

const description = clockHistory
  .withRevision("prepared", {
    committer: {
      ...integrationDeveloper,
      name: preparer,
      date: minutesBefore(20).toISOString(),
    },
    files: {
      ".planning/open-dough.json": "{}\n",
      [preparingPath]: withAgreement,
      [planPath("preparing")]: plan,
    },
    storyStates: [
      {
        identity: preparingStory.identity,
        href: preparingStory.href,
        ...makeMe.aStoryPreparation
          .plannedIn("../slice-plans/091-preparing/PLAN.md")
          .please(),
        assessment: "ready",
      },
    ],
    agentProfiles: [
      makeMe.anAgentProfile
        .executing({
          name: "Akiho",
          identity: "SEED-091#after-take",
          mode: "story-branch",
          branch,
          host: "claude",
        })
        .please(),
      makeMe.anAgentProfile
        .preparing({
          name: "Kirara",
          identity: preparingIdentity,
          host: "codex",
        })
        .please(),
    ],
    doneRecords: [
      makeMe.aDoneRecord
        .with({
          ...executed,
          completedAt: minutesBefore(60).toISOString(),
          developer: "Terry Yin",
        })
        .please(),
    ],
  })
  .withRevision("branchTip", {
    files: {
      [planPath("after-take")]: plan.replace("Status: done", "Status: planned"),
    },
    committer: {
      ...integrationDeveloper,
      date: branchCommitTime.toISOString(),
    },
  })
  .please();

export async function heldFactGroups(
  page: Page,
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
) {
  await pausePageClockAt(page, opened);
  const published = await publishCommittedFileHistory(page, description, {
    repository,
    trunk: "prepared",
    branches: { [branch]: "branchTip" },
    afterGitHubStops,
    details: () => ({
      prepared: {
        // Keep every Taken clock answerable so unrelated times do not keep
        // scheduling detail recovery once the preparation gap heals.
        committed: {
          ...committed,
          [planPath("time-unread")]: minutesBefore(15),
        },
      },
      branchTip: { committed: { [planPath("after-take")]: branchCommitTime } },
    }),
  });
  const revision = published.revisions.prepared;
  const held = await holdFactGroupAnswers(page, {
    source: "open-dough",
    revision,
    canonicalPath: takenCanonicalPath,
  });
  await page.goto("/");
  await expectMembership(page, {
    taken: stories.map(({ title }) => title),
    backlog: [preparing],
  });
  await expect(parts(page).readRevision).toContainText(shortRevision(revision));
  await expect.poll(held.reached).toEqual(factGroups);
  const { taken, backlog, recentlyDone, problem } = parts(page);
  return {
    revision,
    branchCard: taken.getByRole("article", { name: afterTake }),
    trunkCard: taken.getByRole("article", { name: justTaken }),
    queuedCard: backlog.getByRole("article", { name: preparing }),
    doneCard: recentlyDone.getByRole("article", { name: executed.title }),
    problem,
    release: held.release,
    fail: (group: FactGroup) => {
      held.release(group, "failure");
    },
  };
}
