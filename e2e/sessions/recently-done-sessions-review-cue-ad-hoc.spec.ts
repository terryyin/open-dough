// Real published completion, linked sessions and local review saves.
import path from "node:path";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { retainAdHocCompletedStory } from "../../dashboard/test-support/support/adHocCompletedStory.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { git } from "../../dashboard/test-support/support/storyReviewWorktree.ts";
import { keepLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import {
  doneCard,
  expectNoCompletedStoryReview,
  expectReviewed,
  markAsReviewed,
  openRecentlyDone,
  partiallyReviewed,
  reviewSaveFailure,
  sessionReview,
  unreviewStory,
} from "../../dashboard/test-support/doneStoryReviewPage.ts";
import {
  expectSessionReviewCue,
  showRecentlyDone,
} from "../../dashboard/test-support/recentlyDoneSessionsSidebarPage.ts";
import {
  sessionsSidebarParts,
  unreadSessionReport,
} from "../../dashboard/test-support/sessionsSidebarPage.ts";
import { storyReviewStateEndpoint } from "../../dashboard/src/storyReviewState.ts";
import { expectSelected } from "../../dashboard/test-support/storyCardSelection.ts";
import {
  setColorScheme,
  expectFocusReadable,
} from "../../dashboard/test-support/systemAppearanceReading.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { showColumn } from "../../dashboard/test-support/boardPage.ts";
import { expectReadableContrast } from "../../dashboard/test-support/accessibleReading.ts";
import { finalReportText } from "../../dashboard/test-support/finalReportPages.ts";

test.use({ preparationHost: "codex" });

test("confirmed Ad hoc and repeated story sessions share review changes while unread, selection, report and failed saves keep their meanings", async ({
  page,
  dashboard,
  origin,
}) => {
  const title =
    "Ad hoc completed session with a long title that remains readable in session details";
  const linked = await retainAdHocCompletedStory(dashboard, origin, {
    title,
    landingRepository: path.join(origin.project, ".git"),
  });
  const secondTitle = "Another session of the same completed story";
  const message = "Completed the shared story.";
  const second = makeMe.aLaunchRecord
    .executing({ identity: linked.identity, title: secondTitle })
    .inClaudeSession({
      sessionId: "shared-review-report",
      shortId: "review-report",
    })
    .onStoryBranch({
      workspace: path.join(origin.machine, "retired-report"),
      branch: "claude/shared-review",
    })
    .completedWith({ message })
    .launchedAt(new Date(Date.now() - 120_000).toISOString())
    .markedDoneAt(new Date(Date.now() - 90_000).toISOString())
    .please();
  const unreadTitle = "Unread open session of the completed story";
  const unread = makeMe.aLaunchRecord
    .executing({ identity: linked.identity, title: unreadTitle })
    .inClaudeSession({
      sessionId: "unread-open-review-report",
      shortId: "unread-review",
    })
    .onStoryBranch({
      workspace: path.join(origin.machine, "retired-unread-report"),
      branch: "claude/unread-review",
    })
    .completedWith({ message: "A report that has not been acknowledged." })
    .launchedAt(new Date(Date.now() - 120_000).toISOString())
    .please();
  keepLaunchRecords(dashboard, [linked.record, second, unread]);
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: git(origin.origin, "rev-parse", "main"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.setViewportSize({ width: 1600, height: 900 });
  await openRecentlyDone(page);
  const shown = await showRecentlyDone(page);
  const a = doneCard(page, linked.title);
  await expectNoCompletedStoryReview(a);
  for (const name of [title, secondTitle]) {
    await expectSessionReviewCue(shown.row(name), true);
    await expect(shown.select(name)).toHaveAttribute("aria-pressed", "false");
  }
  await expect(shown.select(title)).toHaveAttribute(
    "title",
    /Open Dough · Ad hoc/,
  );
  await expect(parts(page).recentlyDone).not.toHaveAttribute(
    "data-selected-story",
  );
  expect(dashboard.claudeAttaches()).toEqual([]);

  await shown.select(secondTitle).click();
  await expect(shown.row(secondTitle)).toHaveClass(/\bchosen\b/);
  await expectSessionReviewCue(shown.row(secondTitle), true);
  // Mark as done acknowledges a session's report (COMPLETION.md). Actual
  // unread reports therefore belong to the open list; reading one remains
  // independent of the completed story's review and its selected Done row.
  const open = sessionsSidebarParts(page);
  const unreadMark = unreadSessionReport(open.row(unreadTitle));
  await expect(unreadMark).toBeVisible();
  await open.entry(unreadTitle).click();
  await expect(finalReportText(page)).toHaveText(
    "A report that has not been acknowledged.",
  );
  await expect(unreadMark).toBeVisible();
  await expectSessionReviewCue(shown.row(secondTitle), true);

  await showColumn(page, "Recently done");
  const endpoint = `**${storyReviewStateEndpoint}?*`;
  await page.route(endpoint, (route) =>
    route.request().method() === "POST"
      ? route.fulfill({
          status: 502,
          json: { error: "Cannot save the local review." },
        })
      : route.fallback(),
  );
  await expectSelected(a, true);
  await expectReviewed(a, false);
  await markAsReviewed(a).click();
  await expect(
    reviewSaveFailure(a, "The review state could not be saved."),
  ).toBeVisible();
  await expectSelected(a, true);
  for (const name of [title, secondTitle])
    await expectSessionReviewCue(shown.row(name), true);
  await page.unroute(endpoint);
  await markAsReviewed(a).click();
  await expectReviewed(a, true);
  await expectSelected(a, true);
  for (const name of [title, secondTitle])
    await expectSessionReviewCue(shown.row(name), false);
  await unreviewStory(a, "Unreview this story?", "mouse");
  await expectSelected(a, true);
  for (const name of [title, secondTitle])
    await expectSessionReviewCue(shown.row(name), true);
  // One session's own mark clears its cue alone; unreviewing it restores it.
  const one = sessionReview(a, secondTitle);
  await one.markAsReviewed.click();
  await expect(one.reviewed).toBeFocused();
  await expect(partiallyReviewed(a)).toBeVisible();
  await expectSessionReviewCue(shown.row(secondTitle), false);
  await expectSessionReviewCue(shown.row(title), true);
  await one.unreview();
  await expect(one.markAsReviewed).toBeFocused();
  await expectReviewed(a, false);
  await expectSessionReviewCue(shown.row(secondTitle), true);
  await expect(finalReportText(page)).toHaveText(
    "A report that has not been acknowledged.",
  );
  await expect(shown.row(secondTitle)).toHaveClass(/\bchosen\b/);

  for (const scheme of ["light", "dark"] as const) {
    await setColorScheme(page, scheme);
    await expectSessionReviewCue(shown.row(title), true);
    await expect(shown.reviewCue(title)).toHaveCSS(
      "color",
      scheme === "light" ? "rgb(155, 28, 28)" : "rgb(240, 168, 168)",
    );
    await expectReadableContrast(shown.reviewCue(title));
    await shown.header.focus();
    await page.keyboard.press("Tab");
    await expect(shown.select(title)).toBeFocused();
    await expectFocusReadable(page, shown.select(title));
    await page.keyboard.press("Tab");
    await expect(shown.open(title)).toBeFocused();
    await expectFocusReadable(page, shown.open(title));
  }
});
