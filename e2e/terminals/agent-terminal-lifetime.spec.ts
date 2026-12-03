// The page's one terminal (./agent-terminal.spec.ts) over its lifetime, on
// the committed story-columns origin (../../dashboard/test-support/launchJourney.ts): switching projects
// keeps it attached to the same session, and so does opening and closing
// Story notes on a card; when the dashboard server restarts,
// the panel says it is disconnected, and Reconnect attaches to the same
// session again; when the attached CLI exits on its own (Ctrl+Z), the panel
// says the terminal ended, and Open again reattaches; a reload shows no
// terminal. The page's dashboard server keeps its HOME and the synthetic
// `claude`'s state (./fixtures/fake-claude) in a machine directory, so the
// server restarted on the same port answers the same records and sessions; the
// real `claude` is never reached.

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  test as base,
  expect,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  openTerminalFromEntry,
  expectTerminalIdentity,
  terminalPanel,
  terminalScreenParts,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  chooseProject,
  storyCardSessions,
  expectMembership,
  expectShownMembership,
} from "../../dashboard/test-support/dashboardPage.ts";
import { doughnutSharedTitle } from "../../dashboard/test-support/doughnutProject.ts";
import {
  notRefinedIdentity,
  notRefinedStory,
  publishStoryColumnsJourney,
  readyStory,
  takenStory,
  type StoryColumnsJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import { composeSession } from "../../dashboard/test-support/agentTerminalBoundary.ts";
import { openStoryColumnsJourney } from "../../dashboard/test-support/storyColumnsPage.ts";
import { control } from "../../dashboard/test-support/sidePanelFrame.ts";
import { terminalScreen } from "../../dashboard/test-support/terminalScreen.ts";
import { storyNotesPage } from "../../dashboard/test-support/support/storyNotesPage.ts";
import {
  sharedDashboardBuild,
  startDashboardServer,
  type DashboardServer,
} from "../../dashboard/test-support/support/dashboardServer.ts";

const projectFolders = ["open-dough"];

const test = base.extend<{ machine: string }>({
  // Playwright's fixture API requires the empty destructuring pattern.
  // eslint-disable-next-line no-empty-pattern
  machine: async ({}, use) => {
    const machine = mkdtempSync(path.join(tmpdir(), "dough-lifetime-"));
    await use(machine);
    rmSync(machine, { recursive: true, force: true });
  },
  // The initial and restarted previews share the worker's prepared inputs.
  dashboard: async ({ dashboardPreviewReady, github, machine }, use) => {
    await Promise.resolve(dashboardPreviewReady);
    const server = await startDashboardServer({
      mode: "preview",
      prebuilt: sharedDashboardBuild,
      github,
      machine,
      projectFolders,
    });
    await use(server);
    await server.close();
  },
});

test.describe("the terminal's lifetime", () => {
  let columnsJourney: StoryColumnsJourney;
  test.beforeAll(async () => {
    columnsJourney = await publishStoryColumnsJourney();
  });
  test.afterAll(() =>
    (columnsJourney as StoryColumnsJourney | undefined)?.cleanup(),
  );

  test("the open terminal survives a project switch, says when it is disconnected or ended, and attaches again", async ({
    page,
    dashboard,
    github,
    machine,
  }) => {
    const { shortId } = await composeSession(dashboard, "open-dough", {
      identity: notRefinedIdentity,
      title: notRefinedStory,
    });
    const { card } = await openStoryColumnsJourney(page, columnsJourney);
    const panel = terminalPanel(page);
    const { rows } = terminalScreenParts(panel);
    const status = panel.getByRole("status");
    const button = (name: string) => control(panel, name);
    const queued = {
      taken: [],
      backlog: [takenStory, readyStory, notRefinedStory],
    };
    await expectShownMembership(page, queued);

    const listed = storyCardSessions(card(notRefinedStory));
    await openTerminalFromEntry(listed);
    await expect(rows).toContainText(`attached ${shortId}`);
    // Each attach the page made, to the one session it opened.
    const attaches = () =>
      dashboard.claudeAttaches().map((each) => each.id === shortId);

    await test.step("switching projects and back keeps the terminal attached to the same session", async () => {
      await chooseProject(page, "Doughnut");
      await expectMembership(page, {
        taken: [],
        backlog: [doughnutSharedTitle],
      });
      await expectTerminalIdentity(panel, notRefinedStory);
      await terminalScreenParts(panel).screen.click();
      await page.keyboard.type("still here");
      await page.keyboard.press("Enter");
      await expect(rows).toContainText("echo still here");

      await chooseProject(page, "Open Dough");
      await expectMembership(page, queued);
      await terminalScreenParts(panel).screen.click();
      await page.keyboard.type("and back");
      await page.keyboard.press("Enter");
      await expect(rows).toContainText("echo and back");
      await expect(status).toBeEmpty();
      expect(attaches()).toEqual([true]);
    });

    await test.step("opening and closing Story notes on a card", async () => {
      const notes = storyNotesPage(page);
      await notes.open(card(readyStory));
      await notes.close();
    });

    await test.step("the terminal still prints on its one attachment", async () => {
      const terminal = await terminalScreen(page).clickScreen();
      await (
        await terminal.typeLine("after notes")
      ).expectText("echo after notes");
      expect(attaches()).toEqual([true]);
    });

    const port = Number(new URL(dashboard.baseURL).port);
    let restarted: DashboardServer | undefined;
    try {
      await test.step("a restarted dashboard server leaves the panel disconnected, and Reconnect attaches to the same session again", async () => {
        await dashboard.close();
        await expect(status).toHaveText(
          /^Disconnected from the session\s*Reconnect$/,
        );
        await expectTerminalIdentity(panel, notRefinedStory);
        // Losing the connection only detaches: the card still lists the
        // session.
        await expect(listed).toHaveCount(1);

        restarted = await startDashboardServer({
          mode: "preview",
          prebuilt: sharedDashboardBuild,
          github,
          machine,
          projectFolders,
          port,
        });
        await button("Reconnect").click();
        await expect(status).toBeEmpty();
        await expect(rows).toContainText(`attached ${shortId}`);
        await expect(rows).not.toContainText("echo and back");
        expect(attaches()).toEqual([true, true]);
        await page.keyboard.type("reconnected");
        await page.keyboard.press("Enter");
        await expect(rows).toContainText("echo reconnected");
      });

      await test.step("the attached CLI exiting on its own ends the terminal, and Open again reattaches", async () => {
        await page.keyboard.press("Control+z");
        await expect(status).toHaveText(/^The terminal ended\s*Open again$/);
        await expect(button("Close")).toBeVisible();
        expect(dashboard.claudeAttaches()[1]?.endedBy).toBe("Ctrl+Z");

        await button("Open again").click();
        await expect(status).toBeEmpty();
        await expect(rows).toContainText(`attached ${shortId}`);
        await expect(rows).not.toContainText("echo reconnected");
        expect(attaches()).toEqual([true, true, true]);
      });

      await test.step("a reload shows no terminal, and the card still lists the session", async () => {
        await page.reload();
        await expectShownMembership(page, queued);
        await expect(listed).toHaveCount(1);
        await expect(panel).toHaveCount(0);
      });
    } finally {
      await restarted?.close();
    }
  });
});
