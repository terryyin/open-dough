// A Done story's historical source comes from its landing, even after trunk
// changes tests and removes settings. Unrecoverable history never borrows the
// current tree; an available saved coverage report remains independently useful.
// Changed-file overlay and Review equality: ./intent-story-completed.spec.ts.

import { trackStoryResultReads } from "../../dashboard/test-support/support/storyResultRequests.ts";
import { sourceRevision } from "../../dashboard/test-support/intentCodeBrowsePage.ts";
import { filesColumn } from "../../dashboard/test-support/intentModePage.ts";
import {
  expandIntentGroup,
  purposeRegion,
} from "../../dashboard/test-support/intentPerspectivePage.ts";
import {
  expectIntentReviewFocused,
  openIntentReviewChanges,
  returnToBoard,
} from "../../dashboard/test-support/reviewChangesPage.ts";
import {
  completedChanges as changed,
  selectCompletedStoryInIntent,
} from "../../dashboard/test-support/support/intentCompletedStory.ts";
import {
  intentLocationsRepository,
  intentTrunkCompletionOntoTip,
} from "../../dashboard/test-support/support/intentCompletedHistory.ts";
import { intentStory } from "../../dashboard/test-support/support/intentStoryPage.ts";
import { shallowPublishedHistory } from "../../dashboard/test-support/support/reviewRepositoryFixture.ts";
import { lines } from "../../dashboard/test-support/support/storyReviewWorktree.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";

// Why a shallow checkout's published history yields no comparison.
const unrecoverable =
  "Published execution history does not establish a complete claim and its attributed commits for this completion.";

const keptFile = "dashboard/tests/boundary/kept.spec.ts";
const laterFile = "dashboard/tests/later.spec.ts";
const renamedFile = "dashboard/tests/current-a.spec.ts";
const coverageReport =
  "Outcome: Caught\nEvidence: The saved report remains readable without historical test source.\n";

const originRepository = intentTrunkCompletionOntoTip(
  { completedTests: true, advance: true },
  intentLocationsRepository(),
)
  .withRevision("later", {
    message: "change current tests and settings after landing",
    remove: [
      ".planning/open-dough.json",
      "dashboard/tests/a.spec.ts",
      "dashboard/tests/boundary/b.spec.ts",
      "dashboard/tests/other/c.spec.ts",
    ],
    files: {
      [renamedFile]: `${lines("a")}current only\n`,
      [laterFile]: "later-only test\n",
      [keptFile]: "rewritten after landing\n",
    },
  })
  .please();

test.use({ originRepository });

test("a Done story keeps landing locations, inventory and unchanged source after trunk renames and deletes tests and removes settings", async ({
  page,
  origin,
}) => {
  const completion =
    await test.step("Given Story A completed before the later trunk changes", () =>
      origin.revision("completion"));
  const locations =
    await test.step("And I track the revisions used to read Intent locations", () =>
      trackStoryResultReads(page).inventory);
  const { intent, story } =
    await test.step("When I open Story A in Intent", async () => {
      const { intent } = await selectCompletedStoryInIntent(
        page,
        origin,
        origin.revision("later"),
      );
      return { intent, story: intentStory(intent) };
    });
  await test.step("And I expand dashboard tests in Changes", async () => {
    await story.browseFiles();
    await expandIntentGroup(intent, "dashboard/tests");
  });
  await test.step("Then the completion's modified, added, and deleted tests appear", async () => {
    await expect(story.file(changed.modified)).toBeVisible();
    await expect(story.file(changed.added)).toBeVisible();
    await expect(story.file(changed.deleted)).toBeVisible();
  });
  await test.step("And the test inventory excludes the later trunk paths", async () => {
    await expect(story.file(laterFile)).toHaveCount(0);
    await expect(story.file(renamedFile)).toHaveCount(0);
  });
  await test.step("And Intent reads locations at the completion revision", () => {
    expect(locations).toContain(completion);
  });
  await test.step("When I list the revision and select the test that the story left unchanged", async () => {
    await story.changesOnly().uncheck();
    await story.file(keptFile).click();
  });
  await test.step("Then its source is shown as it was at completion", async () => {
    await expect(purposeRegion(intent)).toContainText("kept 11");
    await expect(purposeRegion(intent)).not.toContainText(
      "rewritten after landing",
    );
    await expect(sourceRevision(intent, keptFile)).toContainText(
      `at revision ${completion.slice(0, 7)}`,
    );
  });
  await test.step("And the changed tests show the completion's diffs", async () => {
    expect(await story.diff(changed.modified)).toContain("completed");
    expect(await story.diff(changed.added)).toContain("added");
    expect(await story.diff(changed.deleted)).toContain("gone 0");
  });
});

test.describe(() => {
  const shallowHistory = intentTrunkCompletionOntoTip(
    { completedTests: true, intentCoverage: { report: coverageReport } },
    intentLocationsRepository(),
  ).please();
  test.use({ originRepository: shallowHistory });

  test("a completed story whose comparison cannot be recovered keeps saved coverage and explains unavailable historical source without substituting current tests", async ({
    page,
    origin,
  }) => {
    await test.step("Given a shallow checkout and Review history", () => {
      shallowPublishedHistory(origin);
    });
    const { card, intent, story } =
      await test.step("When I open Story A from shallow history in Intent", async () => {
        const { card, intent } = await selectCompletedStoryInIntent(
          page,
          origin,
          origin.revision("completion"),
        );
        return { card, intent, story: intentStory(intent) };
      });
    await test.step("Then the story reports that no comparison is available", async () => {
      await expect(story.title).toHaveText("Story A");
      await expect(story.summary.getByRole("status")).toHaveText(
        "No comparison is available.",
      );
    });
    const detail = await test.step("When I read the story details", () =>
      story.headerDetail());
    await test.step("Then the details explain why historical source is unavailable", async () => {
      await expect(
        detail.getByRole("heading", { name: "Intent coverage" }),
      ).toHaveCount(0);
      await expect(detail.locator(".intent-story-problem")).toHaveText(
        `${unrecoverable} The story's historical test source is unavailable.`,
      );
    });
    await test.step("And the summary offers no retry or comparison revisions", async () => {
      await expect(
        story.summary.getByRole("button", { name: "Retry" }),
      ).toHaveCount(0);
      await expect(story.header.revisions).toHaveCount(0);
    });
    await test.step("And no test inventory is rendered", async () => {
      await expect(story.changesOnly()).toHaveCount(0);
      await expect(intent.locator("[data-kind]")).toHaveCount(0);
      await expect(story.tree).toHaveCount(0);
    });
    await test.step("And no empty-inventory notice appears", () =>
      expect(intent.getByText(/No test files|no changes/i)).toHaveCount(0));
    await test.step("Then Story Home explains why it cannot show the historical files", async () => {
      await expect(filesColumn(intent)).toHaveCount(0);
      await expect(
        intent.getByText(
          "The story's historical Intent locations and test source are unavailable: its landed result could not be established.",
          { exact: true },
        ),
      ).toBeVisible();
    });
    await test.step("When I open Intent coverage", () =>
      story.chooseTab("Intent coverage"));
    await test.step("Then I can still read the saved report", () =>
      expect(
        intent
          .getByRole("region", { name: "Intent coverage" })
          .locator(".intent-story-coverage-text"),
      ).toHaveText(coverageReport));
    await test.step("When I go Back to Board", () => returnToBoard(page));
    const review =
      await test.step("And I open Review changes for Story A", () =>
        openIntentReviewChanges(page, card));
    await test.step("Then Review changes shows the history problem without offering a sync retry", async () => {
      await review.expectText(unrecoverable);
      await expectIntentReviewFocused(intent, "feedback");
      await review.expectRetrySyncUnavailable();
    });
  });
});
