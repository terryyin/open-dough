// One project's two tabs opened together while its verified Git trunk check
// is held at the origin's upload-pack, for ./shared-observer-reads.spec.ts:
// the published history, held allocation lookup, and what the tabs show and ask.
import type { Page } from "@playwright/test";
import {
  expect,
  githubFor,
  pausePageClockAt,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectSettledPage,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  doughnutBacklog,
  doughnutRecords,
  doughnutRepository,
} from "../../dashboard/test-support/doughnutProject.ts";
import {
  readsOfRepository,
  restMembershipReads,
} from "../../dashboard/test-support/originObservation.ts";
import { publishes } from "../../dashboard/test-support/support/fakeGitHub.ts";
import { defaultRepository as repository } from "../../dashboard/test-support/publishedOrigin.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderStorySection } from "../../Distribution/tests/support/published-seed.mjs";
import { renderSlicePlan } from "../../Distribution/tests/support/published-plan.mjs";
import { holdTrunkTransfer } from "../../dashboard/test-support/heldTrunkTransfer.ts";
import { holdingAnswer } from "../../dashboard/test-support/support/heldGitHubAnswer.ts";
import {
  addingCommit,
  sharedAgentPath,
} from "../../dashboard/test-support/support/sharedAllocationReads.ts";
import {
  inspectedDetail,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";

const seedPath = ".planning/seeds/SEED-263-shared.md";
const planPath = ".planning/slice-plans/263-shared/PLAN.md";
export const takenProfile = sharedAgentPath;
const opened = new Date("2026-10-06T09:00:00.000Z");
const takenAt = "2026-10-06T08:55:00.000Z";
const committed = { [planPath]: new Date(takenAt) };
const title = "A story both tabs show";
const goal = "Both tabs show this published goal.";
export const titles = { taken: [title], backlog: [] };
const story = makeMe.aBacklogEntry
  .with({
    identity: "SEED-263#shared",
    title,
    href: "seeds/SEED-263-shared.md#shared",
  })
  .please();
const history = makeMe.aRepository
  .withRevision("A", {
    committer: {
      name: "Shared Allocator",
      email: "shared@example.test",
      date: takenAt,
    },
    backlog: { taken: [story] },
    agentProfiles: [
      makeMe.anAgentProfile
        .executing({ name: "Yui", identity: story.identity })
        .please(),
    ],
    files: {
      [seedPath]: `# Shared

${renderStorySection(story, { goal })}`,
      ".planning/open-dough.json": "{}\n",
      [planPath]: renderSlicePlan(
        makeMe.aSlicePlan
          .with({
            slices: [
              makeMe.aPlanSlice
                .with({
                  index: 1,
                  name: "First slice",
                  proof: "Watch the shared commit read.",
                })
                .please(),
            ],
          })
          .please(),
        { heading: "Slices" },
      ),
    },
    storyStates: [
      {
        identity: story.identity,
        href: story.href,
        ...makeMe.aStoryPreparation
          .plannedIn("../slice-plans/263-shared/PLAN.md")
          .please(),
      },
    ],
  })
  .withRevision("B", {
    files: { "product.txt": "Updated during a shared check\n" },
  })
  .please();

export const askedOfOpenDough = (page: Page) =>
  readsOfRepository(githubFor(page).calls, repository);

export async function expectGoalShown(page: Page) {
  await expectSettledPage(page, titles);
  const card = storyCard(parts(page).taken, title);
  await expect(card).toContainText("Current slice started 5 min ago");
  await expect(await inspectedDetail(card)).toContainText(goal);
}

export async function openedTogether(
  page: Page,
  home: string,
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
) {
  await pausePageClockAt(page, opened);
  let hold: ReturnType<typeof holdingAnswer> | undefined;
  const origin = await publishCommittedFileHistory(page, history, {
    trunk: "A",
    afterGitHubStops,
    repository,
    details: () => ({ A: { committed }, B: { committed } }),
    wrapAnswer: (answerer, addingSha) => {
      hold = holdingAnswer(answerer, addingCommit(addingSha));
      return hold.answer;
    },
  });
  if (hold === undefined) throw new Error("Missing held allocation lookup");
  const transfer = holdTrunkTransfer(home, repository);
  githubFor(page).serve(
    doughnutRepository,
    publishes({ backlog: doughnutBacklog, files: doughnutRecords }),
  );
  const other = await page.context().newPage();
  const tabs = [page, other];
  await Promise.all(tabs.map((tab) => tab.goto("/")));
  await transfer.held;
  expect(transfer.log()).toBe("call\ncall\nheld\n");
  expect(restMembershipReads(askedOfOpenDough(page))).toEqual([]);
  return {
    other,
    origin,
    releaseAllocation: hold.release,
    releaseGit: transfer.release,
    releaseGitIfHeld: transfer.releaseIfHeld,
  };
}
