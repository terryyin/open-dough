import path from "node:path";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  queuedReadyRepository,
  storyB,
} from "../../Distribution/tests/support/queued-repository.mjs";
import { storyReviewSchema } from "../../dashboard/src/storyReviewContract.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { expectStoryTab } from "../../dashboard/test-support/intentModePage.ts";
import {
  expandIntentGroup,
  purposeRegion,
} from "../../dashboard/test-support/intentPerspectivePage.ts";
import { chooseWholeProject } from "../../dashboard/test-support/recentStoriesPage.ts";
import { intentReviewFiles } from "../../dashboard/test-support/intentReviewFiles.ts";
import {
  expectIntentReviewFocused,
  expectIntentReviewOpened,
  openIntentReviewChanges,
  pressToolbarReviewChanges,
  returnToBoard,
  returnToIntentReviewHome,
} from "../../dashboard/test-support/reviewChangesPage.ts";
import { holdStoryReviewOf } from "../../dashboard/test-support/support/holdReviewResponse.ts";
import { intentSettingsText } from "../../dashboard/test-support/support/intentSettingsFile.ts";
import { keepLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { openBacklog } from "../../dashboard/test-support/support/sessionDialog.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import { storyLaunchWithPublishedReview } from "../../dashboard/test-support/support/storyLaunchRecord.ts";
import { branch } from "../../dashboard/test-support/support/storyReviewWorktree.ts";

const storyBBranch = "claude/story-b";
const storyAFiles = {
  "a-first.txt": "first from Story A\n",
  "a-kept.txt": "kept from Story A\n",
  "tests/changed.spec.ts": 'test("changed source", async () => {});\n',
};
const storyBFiles = { "b-first.txt": "first from Story B\n" };
const throughStoryA = queuedReadyRepository()
  .withRevision("intent location", {
    files: {
      ".planning/open-dough.json": intentSettingsText(
        makeMe.intentSettings
          .withLocations(
            makeMe.anIntentLocation
              .at("tests")
              .ofKind("typescript", ["*.spec.ts"])
              .please(),
          )
          .please(),
      ),
      "tests/kept.spec.ts": 'test("kept source", async () => {});\n',
    },
  })
  .withRevision("story A changes", { files: storyAFiles })
  .withWorkspace(branch, { from: "story A changes" });

test.use({
  originRepository: throughStoryA
    .withWorkspace(storyBBranch, { from: "intent location" })
    .withUnpublishedRevision("story B changes", { files: storyBFiles })
    .please(),
});

test.describe("with both stories published", () => {
  test.use({
    originRepository: throughStoryA
      .withRevision("story B changes", {
        parents: ["intent location"],
        files: storyBFiles,
      })
      .withRevision("story B merges story A", {
        parents: ["story B changes", "story A changes"],
        files: storyAFiles,
      })
      .withWorkspace(storyBBranch, { from: "story B merges story A" })
      .please(),
  });

  test("selecting story B and pressing Review changes while story A is opening still lands on B", async ({
    page,
    dashboard,
    origin,
  }) => {
    const storyALaunch = storyLaunchWithPublishedReview(origin, {
      base: origin.revision("intent location"),
      revision: origin.revision("story A changes"),
    });
    const storyBLaunch = storyLaunchWithPublishedReview(origin, {
      base: origin.revision("story A changes"),
      revision: origin.revision("story B merges story A"),
      story: storyB,
      worktree: {
        workspace: path.join(origin.project, ".worktrees", "story-b"),
        branch: storyBBranch,
      },
    });
    keepLaunchRecords(dashboard, [storyALaunch, storyBLaunch]);
    const a = await openBacklog(page, origin);
    const { backlog, intent } = parts(page);
    const b = backlog.getByRole("article", { name: storyB.title, exact: true });
    const firstReview = await openIntentReviewChanges(page, a);
    await firstReview.files.choose("Added a-kept.txt");
    await firstReview.diffs.expectLines("added", ["+kept from Story A"]);
    await returnToBoard(page);

    const first = await holdStoryReviewOf(
      page,
      dashboard.origin,
      queuedIdentity,
    );
    const second = await holdStoryReviewOf(
      page,
      dashboard.origin,
      storyB.identity,
    );
    try {
      await pressToolbarReviewChanges(page, a);
      await expectIntentReviewOpened(intent);
      await expectIntentReviewFocused(intent, "feedback");
      const answer = storyReviewSchema.parse(
        await (await first.reached).json(),
      );
      expect(answer.kind).toBe("landed");
      if (answer.kind === "landed")
        expect(answer.files.map(({ path }) => path)).toEqual([
          "a-first.txt",
          "a-kept.txt",
          "tests/changed.spec.ts",
        ]);
      await firstReview.diffs.expectAbsent();
      await test.step("When I clear the delayed review through Whole project", async () => {
        await chooseWholeProject(page);
        await expect(intent).not.toHaveAttribute("data-selected-story");
        await returnToBoard(page);
      });

      await test.step("When I select story B and press Review changes while story A is opening", () =>
        pressToolbarReviewChanges(page, b));
      await firstReview.expectStory(storyB.title);
      await expectIntentReviewOpened(intent);
      await second.reached;
      await first.releaseAndDrain();
      await firstReview.expectFeedback("Reading the story's changes…");
      await firstReview.files.expectNoSelection();
      await firstReview.diffs.expectAbsent();
      await expectIntentReviewFocused(intent, "feedback");
    } finally {
      await first.releaseAndDrain();
      await second.releaseAndDrain();
    }
    await firstReview.expectStory(storyB.title);
    await firstReview.files.expectSelected("Added b-first.txt");
    await firstReview.diffs.expectLines("added", ["+first from Story B"]);
    await expectIntentReviewFocused(intent);
  });
});

test("choosing a file while the card's comparison is reading keeps that file", async ({
  page,
  dashboard,
  origin,
}) => {
  const record = storyLaunchWithPublishedReview(origin, {
    base: origin.revision("intent location"),
    revision: origin.revision("story A changes"),
  });
  keepLaunchRecords(dashboard, [record]);
  const card = await openBacklog(page, origin);
  const { intent } = parts(page);
  const files = intentReviewFiles(intent);
  const held = await holdStoryReviewOf(page, dashboard.origin, queuedIdentity);
  try {
    await pressToolbarReviewChanges(page, card);
    await expectIntentReviewOpened(intent);
    await held.reached;
    await expandIntentGroup(intent, "tests");
    await files.choose("tests/kept.spec.ts", "keyboard");
    await files.expectSelected("tests/kept.spec.ts");
  } finally {
    await held.releaseAndDrain();
  }
  await expect(purposeRegion(intent)).toContainText('test("kept source"');
  await files.expectChangesOnly(true);
  await files.expectNotShown("tests/kept.spec.ts");
});

test("returning Home while review is pending keeps the late comparison from opening a file", async ({
  page,
  dashboard,
  origin,
}) => {
  const record = storyLaunchWithPublishedReview(origin, {
    base: origin.revision("intent location"),
    revision: origin.revision("story A changes"),
  });
  keepLaunchRecords(dashboard, [record]);
  const card = await openBacklog(page, origin);
  const { intent } = parts(page);
  const files = intentReviewFiles(intent);
  const held = await holdStoryReviewOf(page, dashboard.origin, queuedIdentity);
  try {
    await test.step("When I open the review and return Home before it settles", async () => {
      await pressToolbarReviewChanges(page, card);
      await held.reached;
      await returnToIntentReviewHome(intent);
    });
  } finally {
    await held.releaseAndDrain();
  }
  await test.step("Then Home stays visible when the comparison arrives", async () => {
    await files.expectChangedFiles([
      "Added a-first.txt",
      "Added a-kept.txt",
      "Added tests/changed.spec.ts",
    ]);
    await files.expectNoSelection();
    await expectStoryTab(intent, "CI comparison");
  });
});
