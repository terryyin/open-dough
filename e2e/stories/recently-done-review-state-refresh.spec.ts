// Another page of the same server holding the revision stream shows each
// saved review change without reading review states again, a project
// refresh keeps the review state, and during the project's GitHub wait the
// page keeps its notice and still follows trunk. Card mark/unreview UI:
// ../../dashboard/frontend-tests/stories/recently-done-review-state-mount.spec.ts.
// Reload/restart persistence:
// ./recently-done-review-state-persistence.spec.ts.

import type { Page } from "@playwright/test";
import { storyReviewStateEndpoint } from "../../dashboard/src/storyReviewState.ts";
import { doneStoryReview } from "../../dashboard/test-support/doneStoryReviewPage.ts";
import { expectEntries } from "../../dashboard/test-support/recentlyDoneColumn.ts";
import { refreshedTo } from "../../dashboard/test-support/recentlyDoneRefresh.ts";
import {
  emptyArea,
  expectSelected,
} from "../../dashboard/test-support/storyCardSelection.ts";
import {
  boardReviewDoneRecords,
  doneStories,
  publishDoneStories,
  storyA,
} from "../../dashboard/test-support/recentlyDoneReviewState.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { githubFor } from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectPublishedRevision,
  expectSettledPage,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  openedWhileLimited,
  publishedLimitedAllocations,
} from "../../dashboard/test-support/limitedAllocations.ts";
import { noticedResumeTime } from "../../dashboard/test-support/limitNotice.ts";
import { publishMain } from "../../dashboard/test-support/committedOriginRepo.ts";
import { streamServerEnv } from "../../dashboard/test-support/revisionStreamJourney.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";

const titles = doneStories.map(({ title }) => title);
const later = { identity: "SEED-333#later-story", title: "A later story" };

// Both pages hold the revision stream, observed at the stream journeys' pace.
test.use({
  preholdRevisionStreamSlots: false,
  extraEnv: { ...streamServerEnv, DOUGH_REVISION_CHECK_REUSE_MS: "0" },
});

// Counts the page's review-state reads from now on.
function reviewStateReads(page: Page) {
  let reads = 0;
  page.on("request", (request) => {
    if (
      request.method() === "GET" &&
      request.url().includes(storyReviewStateEndpoint)
    )
      reads += 1;
  });
  return () => reads;
}

// Selects a done story's card on the page and returns its review actions.
async function selectDoneStory(page: Page, title: string) {
  const card = doneStoryReview(page).card(title);
  await emptyArea(card.article).click();
  return card;
}

// Opens Recently done on another page of the same server, and first on the
// page unless `openHere` is false; on the other page story A is selected and
// shown not reviewed, and its review-state reads count from then on.
async function otherPageShowingStoryA(page: Page, openHere = true) {
  const other = await page.context().newPage();
  if (openHere) await doneStoryReview(page).open();
  await doneStoryReview(other).open();
  const card = await selectDoneStory(other, storyA.title);
  await card.expectReviewed(false);
  return { page: other, card, reads: reviewStateReads(other) };
}

// Publishes a later done story, completed `now`, as the page's next revision.
async function publishLaterStory(
  origin: StartOrigin,
  published: Awaited<ReturnType<typeof publishDoneStories>>,
  now: number,
) {
  const revision = await origin.publishRevision({
    message: "Complete a later story",
    doneRecords: [
      makeMe.aDoneRecord
        .with({ ...later, completedAt: new Date(now).toISOString() })
        .please(),
    ],
  });
  published.advanceTo(revision);
  return revision;
}

test("another page of the same server shows each saved review change from its stream without reading again, and a project refresh keeps the review state", async ({
  page,
  origin,
}) => {
  const now = Date.now();
  const { published, other } =
    await test.step("Given story A, published, shows not reviewed on two streaming pages", async () => {
      await page.clock.install();
      const published = await publishDoneStories(page, origin, now);
      return { published, other: await otherPageShowingStoryA(page) };
    });

  const reviewed =
    await test.step("Select story A here: selected", async () => {
      const card = await selectDoneStory(page, storyA.title);
      await expectSelected(card.article, true);
      return card;
    });

  await test.step("Mark it as reviewed here: reviewed and still selected", async () => {
    await reviewed.markAsReviewed.click();
    await reviewed.expectReviewed(true);
    await expectSelected(reviewed.article, true);
  });

  await test.step("Then the other page shows it reviewed", async () => {
    await other.card.expectReviewed(true);
  });

  await test.step("Unreview it here: the other page shows it not reviewed", async () => {
    await reviewed.unreview("Unreview this story?", "mouse");
    await reviewed.expectReviewed(false);
    await other.card.expectReviewed(false);
  });

  await test.step("Mark it as reviewed again here: the other page shows it reviewed, having read no review states", async () => {
    await reviewed.markAsReviewed.click();
    await other.card.expectReviewed(true);
    expect(other.reads()).toBe(0);
  });

  await test.step("Refresh to a later published story: listed first of four, story A still reviewed", async () => {
    await refreshedTo(page, await publishLaterStory(origin, published, now));
    await expectEntries(doneStoryReview(page).column, [later.title, ...titles]);
    await reviewed.expectReviewed(true);
  });

  await test.step("Select the later story: four entries, and it shows not reviewed", async () => {
    const { column } = doneStoryReview(page);
    await expect(column.getByText("4 entries", { exact: true })).toBeVisible();
    await (await selectDoneStory(page, later.title)).expectReviewed(false);
  });
});

test("during the project's GitHub wait another streaming page keeps the Board and the notice, shows a saved review asking neither GitHub nor review states, and follows a publication", async ({
  page,
  afterGitHubStops,
}) => {
  const limited =
    await test.step("Given GitHub limits the project's reads while story A, published, shows not reviewed here", async () => {
      const allocations = await publishedLimitedAllocations(afterGitHubStops, {
        withLaterPublication: true,
        doneRecords: boardReviewDoneRecords(),
      });
      await openedWhileLimited(page, allocations, async () => {
        await doneStoryReview(page).open();
        await selectDoneStory(page, storyA.title);
      });
      return allocations;
    });

  const other =
    await test.step("And another streaming page shows the Board, story A not reviewed, and the notice", async () => {
      const shown = await otherPageShowingStoryA(page, false);
      await expectSettledPage(shown.page, limited.titles);
      return {
        ...shown,
        resumesAt: await noticedResumeTime(shown.page),
        githubCalls: githubFor(page).calls.length,
      };
    });

  await test.step("Mark story A as reviewed here: the other page shows it reviewed beside the same notice", async () => {
    await doneStoryReview(page).card(storyA.title).markAsReviewed.click();
    await other.card.expectReviewed(true);
    expect(await noticedResumeTime(other.page)).toBe(other.resumesAt);
  });

  const laterRevision =
    await test.step("When trunk advances during the wait", () => {
      if (limited.laterRevision === undefined)
        throw new Error("No later publication.");
      publishMain(limited.published.origin, limited.laterRevision);
      return limited.laterRevision;
    });

  await test.step("Then the other page follows it with the Board and the notice", async () => {
    await expectPublishedRevision(other.page, laterRevision);
    await expectSettledPage(other.page, limited.titles);
    expect(await noticedResumeTime(other.page)).toBe(other.resumesAt);
  });

  await test.step("And the other page read no review states, and GitHub was not asked", () => {
    expect(other.reads()).toBe(0);
    expect(githubFor(page).calls.length).toBe(other.githubCalls);
  });
});
