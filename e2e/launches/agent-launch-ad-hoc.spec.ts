// Start session's optional text goes to the selected project's execution checkout; the
// session reads under its Taken story card and in the sidebar. A manual
// feedback-maintenance invocation is unmarked but makes its project's row
// running. The real boundary launches synthetic Claude
// (../../dashboard/test-support/fixtures/fake-claude);
// titles are ../../dashboard/backend-tests/launches/ad-hoc-start-labels.spec.ts.
// Start session placement and availability are covered by
// ../../dashboard/frontend-tests/launches/ad-hoc-start-session-answer.spec.ts.
// Its dialog is covered by ../../dashboard/frontend-tests/launches/ad-hoc-start-session.spec.ts.

import type { Page } from "@playwright/test";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { openTakenBacklog } from "../../dashboard/test-support/launchStoryCardPage.ts";
import {
  openProjectLaunch,
  startAndSettle,
} from "../../dashboard/test-support/startSessionPage.ts";
import { row } from "../../dashboard/test-support/feedbackMaintenanceDuePage.ts";
import {
  chooseProject,
  expectMembership,
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  notRefinedStory,
  queuedDashboardRepository,
  readyStory,
  takenStory,
  type LaunchJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import {
  expectTooltipLine,
  sessionsSidebarParts,
} from "../../dashboard/test-support/sessionsSidebarPage.ts";
import {
  expectNamedAdHocCall,
  expectBorrowedLaunch,
  launchStoryIdentity,
} from "../../dashboard/test-support/support/unattachedLaunchAssertions.ts";
import { test as installedTest } from "../../dashboard/test-support/support/preparationPage.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { admittedStory } from "../../dashboard/test-support/support/isolatedSessionAdmissionProof.ts";
import { expectCurrentTakenTerminalOffered } from "../../dashboard/test-support/currentTakenTerminal.ts";
import {
  storyCard,
  storyStart,
} from "../../dashboard/test-support/storyCardControls.ts";
import { serveInstalledCatalogProject } from "../../dashboard/test-support/installedCatalogPublication.ts";
import { openInstalledStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";

test.use({
  projectFolders: ["open-dough", "pygardon"],
});

const openJourney = (page: Page, launchJourney: LaunchJourney) =>
  openTakenBacklog(page, launchJourney);

installedTest.describe("installed catalog", () => {
  installedTest.use({ originRepository: queuedDashboardRepository().please() });
  installedTest(
    "starting with text sends the maintenance invocation in the Open Dough folder, lists the session under its story and in the sidebar, and shows maintenance running",
    async ({ page, dashboard, origin }) => {
      dashboard.claudeScenario("launched");
      await origin.takenByAnotherAgent();
      await openInstalledStoryBoard(page, origin);
      const text = "/maintain-feedback-cycle";
      const { recentlyDone } = parts(page);
      const stories = () =>
        expectMembership(page, {
          taken: [takenStory, text],
          backlog: [readyStory, notRefinedStory],
        });

      const launch = await openProjectLaunch(page, "Open Dough");
      await launch.fillDraft(`  ${text}  `);
      const outcome = await startAndSettle(page, dashboard, launch);
      expect(outcome.kind).toBe("launched");
      // The accepted launch publishes a Taken story. Wait for that published
      // membership before checking where its session entry is rendered.
      await stories();

      const card = storyCard(parts(page).taken, text);
      const entry = sessionEntriesIn(card);
      await expect(sessionEntriesIn(recentlyDone)).toHaveCount(0);
      await expect(entry).toHaveCount(1);
      await expect(entry).toHaveAccessibleName("Ad hoc session");
      await expect(card.getByRole("heading", { level: 3 })).toHaveText(text);
      await expectCurrentTakenTerminalOffered(entry);
      await expect(entry.locator(".record-identity")).toHaveCount(0);

      expectNamedAdHocCall(dashboard, "open-dough", "Open Dough", text);
      const record = await expectBorrowedLaunch(dashboard);
      expect(record?.request).toMatchObject({
        workflow: "ad-hoc",
        instruction: text,
      });
      expect(record?.request).not.toHaveProperty("maintenance");
      expect(await admittedStory(origin, text)).toMatchObject({
        identity: launchStoryIdentity(record),
      });
      await expect(row(page)).toHaveText("Feedback maintenance is running");

      await expect(
        parts(page).board.getByRole("list", { name: "Sessions" }),
      ).toHaveCount(1);
      // The ad hoc session leaves each Backlog story's Starts offered.
      for (const title of [readyStory, notRefinedStory]) {
        const card = storyCard(parts(page).backlog, title);
        for (const workflow of ["execution", "refinement"] as const)
          await expect(await storyStart(card, workflow)).toBeEnabled();
      }

      const { button, entries, titles } = sessionsSidebarParts(page);
      await button.click();
      await expect(entries).toHaveCount(1);
      await expect(titles.first()).toHaveText(text);
      await expectTooltipLine(entries.first(), "Open Dough · Ad hoc");
    },
  );
});

test("starting on Pygardon uses Pygardon's folder and lists the session in the sidebar under Pygardon, not in Open Dough's Recently done", async ({
  page,
  dashboard,
  launchJourney,
}) => {
  dashboard.claudeScenario("launched");
  await openJourney(page, launchJourney);
  const { recentlyDone } = parts(page);
  await serveInstalledCatalogProject(dashboard, "pygardon");
  await chooseProject(page, "Pygardon");
  const launch = await openProjectLaunch(page, "Pygardon");
  await launch.fillDraft("what changed last week?");
  await launch.start();

  const { button, entries } = sessionsSidebarParts(page);
  await button.click();
  await expect(entries).toHaveCount(1, { timeout: launchWaitMs });
  await expectTooltipLine(entries.first(), "Pygardon · Ad hoc");
  expectNamedAdHocCall(
    dashboard,
    "pygardon",
    "Pygardon",
    "what changed last week?",
  );

  await chooseProject(page, "Open Dough");
  await expect(recentlyDone).toContainText(
    "No sessions launched from this dashboard are kept.",
  );
});
