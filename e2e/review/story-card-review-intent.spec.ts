import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  storyA,
  storyB,
} from "../../Distribution/tests/support/queued-repository.mjs";
import type { Page } from "@playwright/test";
import { showColumn } from "../../dashboard/test-support/boardPage.ts";
import {
  parts,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  browseStoryFiles,
  chooseStoryTab,
  expectStoryTab,
} from "../../dashboard/test-support/intentModePage.ts";
import { expandIntentGroup } from "../../dashboard/test-support/intentPerspectivePage.ts";
import { reviewChanges } from "../../dashboard/test-support/storyCardControls.ts";
import {
  emptyArea,
  expectSelected,
} from "../../dashboard/test-support/storyCardSelection.ts";
import { keepLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import {
  expectIntentReviewFocused,
  expectIntentReviewOpened,
} from "../../dashboard/test-support/reviewChangesPage.ts";
import {
  intentDiffReading,
  intentStory,
} from "../../dashboard/test-support/support/intentStoryPage.ts";
import { intentSettingsText } from "../../dashboard/test-support/support/intentSettingsFile.ts";
import { intentReviewFiles } from "../../dashboard/test-support/intentReviewFiles.ts";
import { openBacklog } from "../../dashboard/test-support/support/sessionDialog.ts";
import { listed } from "../../dashboard/test-support/support/sidePanelContents.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";
import {
  queuedIdentity,
  type StartOrigin,
} from "../../dashboard/test-support/support/startOrigin.ts";
import { push } from "../../dashboard/test-support/support/storyReviewTrunkCommits.ts";
import { terminalPanel } from "../../dashboard/test-support/terminalScreenPage.ts";
import { openCurrentTakenTerminal } from "../../dashboard/test-support/currentTakenTerminal.ts";

const firstFile = "Added a-tests/second-folder/second.spec.ts";
const storyFile = "Added story.txt";
const changedFiles = [
  firstFile,
  "Added z-tests/nested/first.spec.ts",
  storyFile,
];

async function openTakenStory(
  page: Page,
  dashboard: DashboardServer,
  origin: StartOrigin,
) {
  await origin.publishRevision({
    files: {
      ".planning/open-dough.json": intentSettingsText(
        makeMe.intentSettings
          .withLocations(
            makeMe.anIntentLocation
              .at("z-tests")
              .ofKind("typescript", ["**/*.spec.ts"])
              .please(),
            makeMe.anIntentLocation
              .at("a-tests")
              .ofKind("typescript", ["**/*.spec.ts"])
              .please(),
          )
          .please(),
      ),
      "z-tests/kept.spec.ts": "kept first location\n",
      "a-tests/kept.spec.ts": "kept second location\n",
    },
  });
  const { workspace, branch } = await origin.publishTake({
    agent: "Eimi",
    story: storyA,
    queued: [storyB],
    mode: "trunk",
    slug: "trunk-review",
  });
  const session = dashboard.claudeListsSession({
    name: "Story A",
    cwd: workspace,
    startedAt: Date.now(),
  });
  keepLaunchRecords(dashboard, [
    makeMe.aLaunchRecord
      .executing({ identity: queuedIdentity, title: "Story A" })
      .onStoryBranch({ workspace, branch })
      .inClaudeSession(listed(session))
      .please(),
  ]);
  makeMe
    .theWorkspace(workspace)
    .writeAt("story.txt", "story\n")
    .writeAt("z-tests/nested/first.spec.ts", "first configured location\n")
    .writeAt(
      "a-tests/second-folder/second.spec.ts",
      "first by repository order\n",
    )
    .commitAll("Publish the story files")
    .please();
  push(workspace);
  await page.setViewportSize({ width: 1920, height: 900 });
  await openBacklog(page, origin);
  await showColumn(page, "Taken");
  const { intent, board, taken, development, intentChoice } = parts(page);
  const card = taken.getByRole("article", { name: "Story A", exact: true });
  return { card, intent, board, development, intentChoice, session };
}

test("the Taken Story card opens the first changed file beside its terminal and Back returns to that card", async ({
  page,
  dashboard,
  origin,
}) => {
  const { card, intent, board, development, intentChoice, session } =
    await openTakenStory(page, dashboard, origin);
  const files = intentReviewFiles(intent);
  await emptyArea(card).click();
  await intentChoice.click();
  await expectStoryTab(intent, "CI comparison");
  await browseStoryFiles(intent);
  await files.expectNoSelection();
  await files.expectChangedFiles(changedFiles);
  await expandIntentGroup(intent, "a-tests");
  await intentStory(intent).expandFolderPath("a-tests/second-folder");
  await files.collapseFolder("second-folder");
  await files.collapseLocation("a-tests");
  await development.click();

  await openCurrentTakenTerminal(storyCardSessions(card));
  const terminal = terminalPanel(page);
  await expect(terminal).toContainText(`attached ${session.slice(0, 8)}`);
  const attached = dashboard.claudeAttaches();

  await reviewChanges(card).press("Enter");
  await expect(intent).toBeVisible();
  await expect(intent).toHaveAttribute("data-selected-story", queuedIdentity);
  await expectIntentReviewOpened(intent);
  await files.expectSelected(firstFile);
  const reading = intentDiffReading(intent);
  await expect(reading.name).toHaveText(firstFile);
  await expect(reading.container).toContainText("first by repository order");
  await expectIntentReviewFocused(intent);
  await expect(terminal).toContainText(`attached ${session.slice(0, 8)}`);
  await page.goBack();
  await expect(board).toBeVisible();
  await expectSelected(card, true);
  await expect(terminal).toContainText(`attached ${session.slice(0, 8)}`);
  expect(dashboard.claudeAttaches()).toEqual(attached);
});

test("Review changes remembers the chosen file across views and deselection restores the story inventory", async ({
  page,
  dashboard,
  origin,
}) => {
  const { card, intent, development, intentChoice, session } =
    await openTakenStory(page, dashboard, origin);
  const files = intentReviewFiles(intent);
  const reading = intentDiffReading(intent);
  await openCurrentTakenTerminal(storyCardSessions(card));
  const terminal = terminalPanel(page);
  await expect(terminal).toContainText(`attached ${session.slice(0, 8)}`);

  await reviewChanges(card).press("Enter");
  await expect(intentStory(intent).summary).toContainText("Published trunk");
  await files.expectChangedFiles(changedFiles);
  await expect(files.row(storyFile)).toBeVisible();
  await files.row(storyFile).click();
  await expect(reading.name).toHaveText(storyFile);

  await development.click();
  await expectSelected(card, true);
  await reviewChanges(card).press("Enter");
  await expectIntentReviewOpened(intent);
  await files.expectSelected(storyFile);
  await expect(reading.name).toHaveText(storyFile);

  await chooseStoryTab(intent, "Intent coverage");
  await development.click();
  await reviewChanges(card).press("Enter");
  await expectIntentReviewOpened(intent);
  await files.expectSelected(storyFile);
  await expect(reading.name).toHaveText(storyFile);

  await development.click();
  await emptyArea(card).click();
  await expectSelected(card, false);
  await emptyArea(card).click();
  await expectSelected(card, true);
  await intentChoice.click();
  await expectStoryTab(intent, "CI comparison");
  await browseStoryFiles(intent);
  await files.expectChangedFiles(changedFiles);
  await expect(files.row(storyFile)).toBeVisible();
  await expect(terminal).toContainText(`attached ${session.slice(0, 8)}`);
});
