// One project's two tabs opened together while its verified Git trunk check
// is held at the origin's upload-pack, for ./shared-observer-reads.spec.ts:
// the published history, held plan time, and what the tabs show and ask.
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
import { publishMovingHistory } from "../../dashboard/test-support/publishedMovingOrigin.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderStorySection } from "../../Distribution/tests/support/published-seed.mjs";
import { renderSlicePlan } from "../../Distribution/tests/support/published-plan.mjs";
import { holdTrunkTransfer } from "../../dashboard/test-support/heldTrunkTransfer.ts";
import { heldInTurn } from "../../dashboard/test-support/support/heldGitHubAnswer.ts";
import {
  commitListFor,
  noConnection,
} from "../../dashboard/test-support/originAnswers.ts";
import type { GhRequest } from "../../dashboard/test-support/support/ghRequest.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";

const seedPath = ".planning/seeds/SEED-263-shared.md";
export const planPath = ".planning/slice-plans/263-shared/PLAN.md";
const opened = new Date("2026-10-06T09:00:00.000Z");
const committed = { [planPath]: new Date("2026-10-06T08:55:00.000Z") };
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
    backlog: { taken: [story] },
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

const isPlanTime = (request: GhRequest) =>
  request.kind === "commit-list" && request.path === planPath;

export async function expectGoalShown(page: Page) {
  await expectSettledPage(page, titles);
  const card = storyCard(parts(page).taken, title);
  await expect(card).toContainText("Current slice started 5 min ago");
  await card.getByRole("button", { name: "Inspect story" }).click();
  await expect(card).toContainText(goal);
}

export async function openedTogether(
  page: Page,
  home: string,
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
) {
  await pausePageClockAt(page, opened);
  let releasePlanTime = () => {};
  const origin = await publishMovingHistory(
    page,
    history,
    "A",
    afterGitHubStops,
    repository,
    (answerer) => {
      const held = heldInTurn(
        (call) =>
          isPlanTime(call.request)
            ? Promise.resolve(
                commitListFor(committed, planPath) ?? noConnection,
              )
            : answerer(call),
        isPlanTime,
      );
      releasePlanTime = held.releaseAll;
      return held.answer;
    },
  );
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
    releasePlanTime,
    releaseGit: transfer.release,
    releaseGitIfHeld: transfer.releaseIfHeld,
  };
}
