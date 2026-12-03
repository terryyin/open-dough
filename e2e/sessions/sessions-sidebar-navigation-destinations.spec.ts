// Where opening a Sessions sidebar Session entry lands beyond its own Story
// card: a retained session whose story has no card opens no Board row, a
// Session unavailable entry reveals its story's card, and a Done story's
// session reveals its entry nested in its Recently done card. How the page
// moves on the way lives in sessions-sidebar-navigation-page-movement.spec.ts.
import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { closeSidePanel } from "../../dashboard/test-support/sidePanelFrame.ts";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { terminalPanel } from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  expectMembership,
  parts,
  sessionEntriesIn,
  standaloneSessionName,
  storyCardSessionName,
  storyCardSessionOf,
} from "../../dashboard/test-support/dashboardPage.ts";
import { doughnutSharedTitle } from "../../dashboard/test-support/doughnutProject.ts";
import { composeSession } from "../../dashboard/test-support/agentTerminalBoundary.ts";
import {
  notRefinedIdentity,
  notRefinedStory,
  publishStoryColumnsJourney,
  readyStory,
  takenStory,
  type StoryColumnsJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import {
  expectCurrentEntry,
  expectSessionsSidebarSessionEntryShown,
  sessionsSidebarParts,
} from "../../dashboard/test-support/sessionsSidebarPage.ts";
import {
  attachesOf,
  expectRevealsSince,
  openNavigationJourney,
  removedStory,
  revealsAtClick,
  revealsOf,
} from "../../dashboard/test-support/sessionNavigationJourney.ts";

test.describe("opening a Sessions sidebar Session entry, by where its session lives", () => {
  let columnsJourney: StoryColumnsJourney;
  test.beforeAll(async () => {
    columnsJourney = await publishStoryColumnsJourney();
  });
  test.afterAll(() =>
    (columnsJourney as StoryColumnsJourney | undefined)?.cleanup(),
  );

  test("a retained session without a published card opens no Board row, and a Session unavailable entry reveals its card", async ({
    page,
    dashboard,
    afterGitHubStops,
  }) => {
    const { card } = await openNavigationJourney(
      page,
      dashboard,
      columnsJourney,
      afterGitHubStops,
    );
    const { button, entry, row } = sessionsSidebarParts(page);
    const { taken, backlog } = parts(page);
    const panel = terminalPanel(page);
    await button.click();

    await test.step("a retained session without a card can open from the sidebar without a Board row", async () => {
      const sessionName = standaloneSessionName(
        "Execution",
        removedStory.title,
      );
      const local = taken.getByRole("article", { name: sessionName });
      await page.setViewportSize({ width: 1000, height: 900 });
      await expect(local).toHaveCount(0);
      await entry(removedStory.title).click();
      await expect(panel.getByRole("heading")).toHaveText(removedStory.title);
      await expect(local).toHaveCount(0);
      expect(await revealsOf(page)).toEqual([]);
      await expectCurrentEntry(page, removedStory.title);
      for (const title of [takenStory, readyStory, notRefinedStory]) {
        await expect(card(title)).toHaveCSS("outline-style", "none");
      }
      await closeSidePanel(panel, { using: "mouse" });
      await expect(panel).toHaveCount(0);
    });

    await test.step("the Session unavailable entry shows Doughnut's stories and reveals its card, opening no terminal and marking nothing", async () => {
      const attaches = dashboard.claudeAttaches().length;
      await expectSessionsSidebarSessionEntryShown(
        row(doughnutSharedTitle),
        "Session unavailable",
        "unsettled",
      );
      const revealed = await revealsAtClick(page, entry(doughnutSharedTitle));
      await expectMembership(page, {
        taken: [],
        backlog: [doughnutSharedTitle],
      });
      await expect(
        backlog.getByRole("article", { name: doughnutSharedTitle }),
      ).toBeInViewport();
      await expectRevealsSince(page, revealed, doughnutSharedTitle, "smooth");
      await expect(panel).toHaveCount(0);
      expect(dashboard.claudeAttaches()).toHaveLength(attaches);
      await expect(page.getByText("Shown in terminal")).toHaveCount(0);
      await expectCurrentEntry(page);
    });
  });

  test("a Done story's session opens from the sidebar and reveals its nested entry", async ({
    page,
    dashboard,
    afterGitHubStops,
  }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    const { show } = await openNavigationJourney(
      page,
      dashboard,
      columnsJourney,
      afterGitHubStops,
    );
    const routedTrunk = () =>
      remoteBranchHead(
        gitHubRepositoryUrl(defaultRepository),
        "refs/heads/main",
        {
          cwd: dashboard.home,
          env: { HOME: dashboard.home },
          maxBuffer: 4096,
        },
      );
    expect(await routedTrunk()).toBe(columnsJourney.queued);
    const { sessionId } = await composeSession(dashboard, "open-dough", {
      identity: notRefinedIdentity,
      title: notRefinedStory,
      workflow: "refinement",
    });
    await show(columnsJourney.completed);
    expect(await routedTrunk()).toBe(columnsJourney.completed);
    const { button, entry } = sessionsSidebarParts(page);
    const { recentlyDone, board } = parts(page);
    const panel = terminalPanel(page);
    const local = storyCardSessionOf(
      recentlyDone.getByRole("article", { name: notRefinedStory, exact: true }),
      "Refinement",
    );
    await expect(sessionEntriesIn(recentlyDone)).toHaveCount(1);
    await expect(
      board.locator("[data-story-card]").filter({
        has: page.getByRole("heading", {
          name: notRefinedStory,
          exact: true,
        }),
      }),
    ).toHaveCount(0);
    await expect(local).toBeVisible();
    await button.click();
    const revealed = (await revealsOf(page)).length;

    await entry(notRefinedStory).click();
    await expect(panel.getByRole("heading")).toHaveText(notRefinedStory);
    await expect.poll(() => attachesOf(dashboard, sessionId)).toHaveLength(1);
    await expect(local).toBeInViewport();
    await expectRevealsSince(
      page,
      revealed,
      storyCardSessionName("Refinement"),
      "smooth",
    );
    await expect(local.getByText("Shown in terminal")).toBeVisible();
    await expect(local).toHaveCSS("outline-style", "solid");
    await expectCurrentEntry(page, notRefinedStory);
  });
});
