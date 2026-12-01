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
import {
  sessionsAttemptAudience,
  sessionsAttemptParameter,
  sessionsAudienceParameter,
  sessionsHistoryAudience,
} from "../../dashboard/src/machineSessionsRevision.ts";
import { attempts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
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
  openStartSession,
  startSession,
  startSessionField,
} from "../../dashboard/test-support/launchStoryCardPage.ts";
import { rawRequest } from "../../dashboard/test-support/support/rawHttp.ts";
import { setPageVisibility } from "../../dashboard/test-support/autoRefreshJourney.ts";
import { openInstalledStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";

function retainedReads(page: Page) {
  const history: string[] = [];
  const attemptIds: (string | null)[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname !== agentLaunchEndpoint || request.method() !== "GET")
      return;
    const audience = url.searchParams.get(sessionsAudienceParameter);
    if (audience === sessionsHistoryAudience) history.push(request.url());
    if (audience === sessionsAttemptAudience)
      attemptIds.push(url.searchParams.get(sessionsAttemptParameter));
  });
  return { history, attemptIds };
}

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
  const { dialog, submit } = await openStartSession(page, project);
  await expect(startSessionField(dialog)).toHaveValue("");
  await submit();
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

async function overviewAttempts(dashboard: DashboardServer) {
  const response = await rawRequest({
    url: `${dashboard.baseURL}${agentLaunchEndpoint}`,
    headers: { Origin: dashboard.origin },
  });
  return (JSON.parse(response.body) as { attempts: unknown[] }).attempts;
}

test("a launched ad hoc start leaves the overview and its page presents the session from its retained attempt", async ({
  page,
  dashboard,
  origin,
}) => {
  const observed = await test.step("Given Claude can start a session", () => {
    dashboard.claudeScenario("launched");
    return retainedReads(page);
  });

  await test.step("When I open the Board", () =>
    openInstalledStoryBoard(page, origin));

  await test.step("Then opening the dashboard reads no retained history or attempts", () => {
    expect(observed.history).toEqual([]);
    expect(observed.attemptIds).toEqual([]);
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
      expect(await overviewAttempts(dashboard)).toEqual([]);
      const kept = await attempts(dashboard);
      expect(kept.map(({ outcome }) => outcome?.kind)).toEqual(["launched"]);
      return kept[0]?.id;
    });

  await test.step("And the page read its own accepted attempt once with no bulk history read", () => {
    expect(observed.attemptIds).toEqual([known]);
    expect(observed.history).toEqual([]);
  });
});
