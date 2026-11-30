import { closeSidePanel } from "../../dashboard/test-support/sidePanelFrame.ts";
// The Sessions sidebar stays as the developer left it. It starts closed;
// open, it stays open across project switches, the agent roster and back, the
// terminal opening and closing, and reloads, since this browser keeps the
// choice; when browser storage cannot be used it starts closed, without
// error, and still toggles. The page's own dashboard server attaches the
// synthetic `claude` (./fixtures/fake-claude); the real one is never reached.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { composeSession } from "../../dashboard/test-support/agentTerminalBoundary.ts";
import {
  expectTerminalText,
  openTerminalFromEntry,
  terminalPanel,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  chooseProject,
  storyCardSessionOf,
  expectMembership,
  parts,
  rosterParts,
  shortRevision,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  doughnutRepository,
  doughnutSharedTitle,
} from "../../dashboard/test-support/doughnutProject.ts";
import {
  notRefinedStory,
  publishStoryColumnsJourney,
  readyIdentity,
  readyStory,
  takenStory,
  type StoryColumnsJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import { watchPageErrors } from "../../dashboard/test-support/pageErrors.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  expectSessionsSidebar,
  sessionsSidebarParts,
} from "../../dashboard/test-support/sessionsSidebarPage.ts";
import { openStoryColumnsJourney } from "../../dashboard/test-support/storyColumnsPage.ts";
import { storyInspect } from "../../dashboard/test-support/storyCardControls.ts";

const queued = {
  taken: [],
  backlog: [takenStory, readyStory, notRefinedStory],
};

test.describe("the Sessions sidebar as left", () => {
  let columnsJourney: StoryColumnsJourney;
  test.beforeAll(async () => {
    columnsJourney = await publishStoryColumnsJourney();
  });
  test.afterAll(() =>
    (columnsJourney as StoryColumnsJourney | undefined)?.cleanup(),
  );

  test("starts closed, and once open stays open across a project switch, the roster and back, the terminal, and reloads", async ({
    page,
    dashboard,
    afterGitHubStops,
  }) => {
    const errors = watchPageErrors(page);
    const { shortId } = await composeSession(dashboard, "open-dough", {
      identity: readyIdentity,
      title: readyStory,
    });
    const { doughnutRevision, settled, card, show } =
      await openStoryColumnsJourney(page, columnsJourney, {
        home: dashboard.home,
        afterGitHubStops,
      });
    const { button } = sessionsSidebarParts(page);
    const { taken } = parts(page);
    const panel = terminalPanel(page);
    const expectOpen = () => expectSessionsSidebar(page, "open");
    await expectMembership(page, queued);
    await settled();
    await expectSessionsSidebar(page, "closed");
    await button.click();
    await expectOpen();

    await test.step("switching project and back", async () => {
      await chooseProject(page, "Doughnut");
      await expectMembership(page, {
        taken: [],
        backlog: [doughnutSharedTitle],
      });
      await expectOpen();
      await expect(parts(page).readRevision).toContainText(
        shortRevision(doughnutRevision),
      );
      expect(
        await remoteBranchHead(
          gitHubRepositoryUrl(doughnutRepository),
          "refs/heads/main",
          {
            cwd: dashboard.home,
            env: { HOME: dashboard.home },
            maxBuffer: 4096,
          },
        ),
      ).toBe(doughnutRevision);
      await chooseProject(page, "Open Dough");
      await expectMembership(page, queued);
      await expectOpen();
    });

    await test.step("opening and closing the terminal", async () => {
      await settled();
      const entry = storyCardSessionOf(card(readyStory), "Execution");
      await openTerminalFromEntry(entry);
      await expectTerminalText(panel, `attached ${shortId}`);
      await expectOpen();
      await closeSidePanel(panel, { using: "mouse" });
      await expect(panel).toHaveCount(0);
      await expectOpen();
    });

    await test.step("opening the agent roster and going back to the stories", async () => {
      const { roster, back } = rosterParts(page);
      await show(columnsJourney.taken);
      const takenStoryCard = taken.getByRole("article", { name: readyStory });
      await (await storyInspect(takenStoryCard)).click();
      await takenStoryCard
        .getByRole("button", { name: /in the agent roster$/ })
        .first()
        .click();
      await expect(roster).toBeVisible();
      await expectOpen();
      await back.click();
      await expect(roster).toBeHidden();
      await expect(takenStoryCard).toBeVisible();
      await expectOpen();
    });

    await test.step("reloading, open or closed as left", async () => {
      await page.reload();
      await expectOpen();
      await button.click();
      await expectSessionsSidebar(page, "closed");
      await page.reload();
      await expectSessionsSidebar(page, "closed");
    });
    expect(errors).toEqual([]);
  });

  test("a former Sessions sidebar preference is recovered once, then the new key owns subsequent choices", async ({
    page,
    dashboard,
    afterGitHubStops,
  }) => {
    await openStoryColumnsJourney(page, columnsJourney, {
      home: dashboard.home,
      afterGitHubStops,
    });
    const { button } = sessionsSidebarParts(page);
    await page.evaluate(() => {
      localStorage.removeItem("open-dough.sessionsSidebar.open");
      localStorage.setItem("open-dough.sessionSidebar.open", "true");
    });
    await reloadUntilRead(page);
    await expectSessionsSidebar(page, "open");
    const keptOpen = () =>
      page.evaluate(() =>
        localStorage.getItem("open-dough.sessionsSidebar.open"),
      );
    expect(await keptOpen()).toBe("true");
    // The adopted key takes precedence over a different former choice.
    await page.evaluate(() => {
      localStorage.setItem("open-dough.sessionSidebar.open", "false");
    });
    await reloadUntilRead(page);
    await expectSessionsSidebar(page, "open");
    await button.click();
    await expectSessionsSidebar(page, "closed");
    expect(await keptOpen()).toBe("false");
    await page.evaluate(() => {
      localStorage.setItem("open-dough.sessionSidebar.open", "true");
    });
    await reloadUntilRead(page);
    await expectSessionsSidebar(page, "closed");
  });

  test("starts closed without error, and still toggles, when browser storage cannot be used", async ({
    page,
    dashboard,
    afterGitHubStops,
  }) => {
    const errors = watchPageErrors(page);
    await page.addInitScript(() => {
      const refused = () => {
        throw new DOMException("Storage is refused.", "SecurityError");
      };
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get: refused,
      });
    });
    const { settled } = await openStoryColumnsJourney(page, columnsJourney, {
      home: dashboard.home,
      afterGitHubStops,
    });
    const { button } = sessionsSidebarParts(page);
    await expectMembership(page, queued);
    await settled();
    await expect(
      page.evaluate(() => window.localStorage.getItem("any")),
    ).rejects.toThrow("Storage is refused.");
    await expectSessionsSidebar(page, "closed");
    await button.click();
    await expectSessionsSidebar(page, "open");
    await page.keyboard.press("Meta+b");
    await expectSessionsSidebar(page, "closed");
    await page.keyboard.press("Meta+b");
    await expectSessionsSidebar(page, "open");
    await page.reload();
    await expectMembership(page, queued);
    await expectSessionsSidebar(page, "closed");
    expect(errors).toEqual([]);
  });
});
