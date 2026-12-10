import { currentTakenTerminalControl } from "../../dashboard/test-support/currentTakenTerminal.ts";
import {
  closeSidePanel,
  sidePanelNamesOf,
} from "../../dashboard/test-support/sidePanelFrame.ts";
// A confirmed ad hoc launch with nothing typed opens its session in the page's
// terminal at once on a scrollable Board:
// the keyboard is in the terminal, its toolbar names the label, "Ad hoc
// session" and the session id, what is typed reaches the session, Dashboard
// actions stays quiet (no success log), the session's entry and Sessions
// sidebar Session entry show it, and the Board does not scroll. Close detaches
// only and returns the keyboard to Start session. The synthetic `claude`
// (./fixtures/fake-claude) echoes what is typed; the real one is never reached.

import path from "node:path";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { test as installedTest } from "../../dashboard/test-support/support/startOriginTest.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  queuedReadyRepository,
  storyA,
  storyB,
} from "../../Distribution/tests/support/queued-repository.mjs";
import { keptLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import {
  terminalPanel,
  terminalScreenParts,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  expectQuietAdHocActionsRow,
  openProjectLaunch,
  startSession,
} from "../../dashboard/test-support/startSessionPage.ts";
import {
  expectSettledPage,
  parts,
  sessionNamedBy,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  bottomOf,
  scrollYOf,
  wheelTo,
} from "../../dashboard/test-support/boardPage.ts";
import { sessionsSidebarParts } from "../../dashboard/test-support/sessionsSidebarPage.ts";
import { openWhileStarting } from "../../dashboard/test-support/support/adHocTerminalStartup.ts";
import { openInstalledStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";
import { expectBorrowedLaunch } from "../../dashboard/test-support/support/unattachedLaunchAssertions.ts";

test.use({ projectFolders: ["open-dough"] });

installedTest.describe("a scrollable Board", () => {
  const additional = [1, 2, 3, 4, 5, 6].map((number) =>
    makeMe.aBacklogEntry
      .with({
        identity: `SEED-READING-${number}#terminal`,
        href: `seeds/reading-${number}.md#terminal`,
        title: `Backlog story ${number} for the reading position`,
      })
      .please(),
  );
  const queued = [storyA, storyB, ...additional];
  installedTest.use({
    originRepository: queuedReadyRepository({ queued }).please(),
  });

  // Accepted cost: one real ad hoc launch, the only full proof that a session
  // started with nothing typed opens in the terminal at once with the keyboard
  // in it. The same admitted blank launch proves the native arguments and
  // its retained request, title and reporting context.
  installedTest(
    "starting with nothing typed opens the session in the terminal with the keyboard in it, and Close returns the keyboard to Start session",
    async ({ page, dashboard, origin }) => {
      dashboard.claudeScenario("launched");
      await page.setViewportSize({ width: 1280, height: 480 });
      await openInstalledStoryBoard(page, origin);
      await expectSettledPage(page, {
        backlog: queued.map(({ title }) => title),
        taken: [],
      });
      const button = startSession(page, "Open Dough");
      const panel = terminalPanel(page);
      const { rows } = terminalScreenParts(panel);
      const { taken } = parts(page);

      // Keep a reading place away from either end of the published Board.
      const readingPosition = 40;
      await expect.poll(() => bottomOf(page)).toBeGreaterThan(readingPosition);
      await wheelTo(page, readingPosition);
      const opened = await openProjectLaunch(page, "Open Dough");
      await opened.showsName("Start a session in Open Dough in Claude Code");
      // Where the page is once the dialog is open; the launch does not move it.
      const scroll = await scrollYOf(page);
      expect(scroll).toBeGreaterThan(0);
      await expect(opened.draft).toHaveValue("");
      await opened.start();

      const entry = sessionEntriesIn(taken);
      await expect(entry).toHaveCount(1, { timeout: launchWaitMs });
      await expectQuietAdHocActionsRow(page);
      const sessionId = await sessionNamedBy(entry);
      const launch = keptLaunchRecords(dashboard).find(
        (record) =>
          "session" in record && record.session.sessionId === sessionId,
      );
      if (launch === undefined || !("session" in launch))
        throw new Error("Missing admitted terminal launch.");
      const nativeLaunches = dashboard.claudeLaunches();
      expect(nativeLaunches).toHaveLength(1);
      const [started] = nativeLaunches;
      expect(started).not.toHaveProperty("instruction");
      expect(started?.name).toMatch(
        /^Open Dough · Ad hoc · Ad hoc work — \d{1,2} \w{3}, \d\d:\d\d$/,
      );
      expect((await expectBorrowedLaunch(dashboard))?.session.sessionId).toBe(
        sessionId,
      );
      expect(launch.request).not.toHaveProperty("instruction");
      const reporting = launch.request.reporting;
      if (reporting === undefined) throw new Error("Missing reporting.");
      expect(reporting.landingContext).toBe(
        path.join(
          dashboard.home,
          ".open-dough/dashboard/reporting",
          reporting.reference,
          "landing-context.json",
        ),
      );
      const title = launch.request.title;
      await expect(
        taken.getByRole("article", { name: title, exact: true }),
      ).toBeVisible();
      await expect(panel).toHaveCount(1);
      await expect(terminalScreenParts(panel).heading).toHaveText(title);
      await expect(sidePanelNamesOf(panel).sessionName).toHaveText(
        "Ad hoc session",
      );
      await expect(rows).toContainText(`attached ${sessionId.slice(0, 8)}`);
      await expect(terminalScreenParts(panel).input).toBeFocused();
      await page.keyboard.type("hello there");
      await page.keyboard.press("Enter");
      await expect(rows).toContainText("echo hello there");

      await expect(parts(page).adHocStarted).toHaveCount(0);
      await expect(entry).toContainText("Shown in terminal");
      expect(await scrollYOf(page)).toBe(scroll);
      const { button: sessions, entries } = sessionsSidebarParts(page);
      await sessions.click();
      await expect(entries.first().getByRole("button")).toHaveAttribute(
        "aria-current",
        "true",
      );

      await closeSidePanel(panel, { using: "mouse" });
      await expect(panel).toHaveCount(0);
      await expect(button).toBeFocused();
      await expect(entry).not.toContainText("Shown in terminal");
      await expect(currentTakenTerminalControl(entry)).toBeVisible();
      expect(dashboard.claudeAttaches().map((attach) => attach.id)).toEqual([
        sessionId.slice(0, 8),
      ]);
    },
  );
});

test("a terminal the developer closed while its session started stays closed once it starts, and Open terminal still opens it", async ({
  page,
  dashboard,
}) => {
  dashboard.claudeScenario("launched");
  const { release, panel, shows, sessionId, openTerminal, terminalSockets } =
    await openWhileStarting(page, dashboard);
  await closeSidePanel(panel, { using: "mouse" });
  await expect(panel).toHaveCount(0);
  await expect(openTerminal).toBeFocused();
  const attachments = terminalSockets.length;

  await release();
  await expectQuietAdHocActionsRow(page);
  // Progress cleared without a presentation: the developer already closed it.
  await expect(panel).toHaveCount(0);
  await expect(openTerminal).toBeFocused();
  // No second page attachment was requested. Native startup may have logged
  // the original, already closed process after the Close above.
  expect(terminalSockets).toHaveLength(attachments);

  await openTerminal.click();
  await shows(`attached ${sessionId.slice(0, 8)}`);
  await page.keyboard.type("hello there");
  await page.keyboard.press("Enter");
  await shows("echo hello there");
  expect(
    new Set(dashboard.claudeAttaches().map((attach) => attach.id)),
  ).toEqual(new Set([sessionId.slice(0, 8)]));
});

test("a terminal the developer reopened while its session started stays open, attached as it was, once it starts", async ({
  page,
  dashboard,
}) => {
  dashboard.claudeScenario("launched");
  const {
    release,
    panel,
    rows,
    shows,
    sessionId,
    openTerminal,
    terminalSockets,
  } = await openWhileStarting(page, dashboard);
  await closeSidePanel(panel, { using: "mouse" });
  await expect(panel).toHaveCount(0);
  await openTerminal.click();
  await shows(`attached ${sessionId.slice(0, 8)}`);
  await page.keyboard.type("still here");
  await page.keyboard.press("Enter");
  await shows("echo still here");
  const shown = await rows.textContent();
  const attachments = terminalSockets.length;

  await release();
  await expectQuietAdHocActionsRow(page);
  await expect(panel).toHaveCount(1);
  await expect(rows).toHaveText(shown ?? "");
  // The same page attachment remains open; launch confirmation added none.
  expect(terminalSockets).toHaveLength(attachments);
});
