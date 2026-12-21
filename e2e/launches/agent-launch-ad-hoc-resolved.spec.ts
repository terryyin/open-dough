// An ad hoc start that launched needs no attention once settled, so the
// machine's sessions overview stops carrying its attempt
// (../../dashboard/src/launchAttemptSelection.ts). The page that asked for it
// reads how it settled by attempt ID (../../dashboard/src/askedLaunches.ts,
// ../../dashboard/src/followedAttempts.ts) and presents its session: started
// with nothing typed, the terminal opens with the keyboard and Start session
// is offered again.

import type { Page } from "@playwright/test";
import { agentLaunchEndpoint } from "../../dashboard/src/agentLaunch.ts";
import {
  terminalPanel,
  terminalScreenParts,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import { watchScopedReads } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  attempts,
  attemptsAttending,
} from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import {
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  openProjectLaunch,
  startSession,
} from "../../dashboard/test-support/startSessionPage.ts";
import { setPageVisibility } from "../../dashboard/test-support/autoRefreshJourney.ts";
import { openInstalledStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";

async function withSessionReadsHeld(page: Page, act: () => Promise<void>) {
  let release = () => {};
  const delivery = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => url.pathname === agentLaunchEndpoint,
    async (route) => {
      if (route.request().method() === "GET") await delivery;
      await route.continue();
    },
  );
  try {
    await act();
  } finally {
    release();
  }
}

async function startBlankSession(page: Page, project: string) {
  const launch = await openProjectLaunch(page, project);
  await expect(launch.draft).toHaveValue("");
  await launch.start();
}

async function waitForLaunchedAttempt(dashboard: DashboardServer) {
  await expect
    .poll(async () => (await attempts(dashboard))[0]?.outcome?.kind, {
      timeout: launchWaitMs,
    })
    .toBe("launched");
}

async function reconcileFromAnotherPage(
  page: Page,
  dashboard: DashboardServer,
) {
  const other = await page.context().newPage();
  try {
    await other.goto(dashboard.baseURL);
    await expect
      .poll(async () => (await attempts(dashboard))[0]?.reconciledAt, {
        timeout: launchWaitMs,
      })
      .toBeDefined();
  } finally {
    await other.close();
  }
}

test("a launched ad hoc start leaves the overview and its page presents the session from its retained attempt", async ({
  page,
  dashboard,
  origin,
}) => {
  const observed = await test.step("Given Claude can start a session", () => {
    dashboard.claudeScenario("launched");
    return watchScopedReads(page);
  });

  await test.step("When I open the Board", () =>
    openInstalledStoryBoard(page, origin));

  await test.step("Then opening the dashboard reads no scoped detail", () => {
    expect(observed).toEqual([]);
  });

  await test.step("When I start a blank session and another page reconciles it before this page reads the outcome", () =>
    withSessionReadsHeld(page, async () => {
      await startBlankSession(page, "Open Dough");
      await waitForLaunchedAttempt(dashboard);
      await reconcileFromAnotherPage(page, dashboard);
    }));

  await test.step("When I return to the page that started the session", () =>
    page.bringToFront());

  await test.step("Then the session takes keyboard focus in this page's terminal", () =>
    expect(terminalScreenParts(terminalPanel(page)).input).toBeFocused());

  await test.step("When this page observes the published Board again", async () => {
    await setPageVisibility(page, "hidden");
    await setPageVisibility(page, "visible");
  });

  await test.step("Then the Board lists one session and offers Start session again", async () => {
    await expect(sessionEntriesIn(parts(page).taken)).toHaveCount(1);
    await expect(startSession(page, "Open Dough")).toBeEnabled();
  });

  const known =
    await test.step("And the only launched attempt is absent from the overview", async () => {
      expect(await attemptsAttending(dashboard)).toEqual([]);
      const kept = await attempts(dashboard);
      expect(kept.map(({ outcome }) => outcome?.kind)).toEqual(["launched"]);
      return kept[0]?.id;
    });

  await test.step("And the page read its own accepted attempt once and nothing else scoped", () => {
    expect(observed).toEqual([{ attemptId: known }]);
  });
});
