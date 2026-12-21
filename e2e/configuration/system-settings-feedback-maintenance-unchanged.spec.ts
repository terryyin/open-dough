import type { Page, Request } from "@playwright/test";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { agentLaunchEndpoint } from "../../dashboard/src/agentLaunch.ts";
import { checkIntervalMs } from "../../dashboard/src/revisionCheckSchedule.ts";
import { sessionsRevisionHeader } from "../../dashboard/src/machineSessionsRevision.ts";
import {
  expect,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  openSettings,
  settingsLine,
} from "../../dashboard/test-support/feedbackMaintenanceDuePage.ts";
import { serveInstalledOpenDough } from "../../dashboard/test-support/installedCatalogPublication.ts";
import {
  givePageItsTurns,
  untilPageRequestsAnswered,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  isRevisionStream,
  streamServerEnv,
} from "../../dashboard/test-support/revisionStreamJourney.ts";
import { dayFromToday } from "../../dashboard/test-support/support/feedbackMaintenanceDue.ts";
import { keepMoreLaunchRecordsBesideServer } from "../../dashboard/test-support/support/launchStore.ts";
import { projectConfigurationMachine } from "../../dashboard/test-support/support/projectConfigurationMachine.ts";
import {
  back,
  settings,
} from "../../dashboard/test-support/support/systemSettingsPage.ts";

function isOverview(request: Request) {
  return (
    new URL(request.url()).pathname === agentLaunchEndpoint &&
    request.method() === "GET"
  );
}

function watchDeliveries(page: Page) {
  const overviews: Request[] = [];
  const streams: Request[] = [];
  page.on("request", (request) => {
    if (isOverview(request)) overviews.push(request);
    if (isRevisionStream(request.url())) streams.push(request);
  });
  return { overviews, streams };
}

function completedMaintenanceStatus(due: string) {
  return `Next due date not read yet. Last automatic launch: done (due ${due}).`;
}

test.describe("with a stream", () => {
  test.use({
    projectFolders: ["open-dough"],
    preholdRevisionStreamSlots: false,
    extraEnv: { ...streamServerEnv, DOUGH_ALERT_CHECK_MS: "250" },
  });

  test("Settings shows changed feedback maintenance on the Board's stream and stays quiet", async ({
    page,
    dashboard,
  }) => {
    const { overviews, streams, due } =
      await test.step("Given Open Dough is installed and page polling is paused", async () => {
        await serveInstalledOpenDough(dashboard);
        await pausePageClockAt(page, new Date());
        return { ...watchDeliveries(page), due: dayFromToday(-1) };
      });

    const completedLaunch =
      await test.step("And a maintenance launch has finished", () =>
        makeMe.aLaunchRecord
          .adHoc({
            title: "Feedback maintenance",
            storyIdentity: "SEED-001#feedback-maintenance",
            maintenance: { due },
          })
          .inClaudeSession({ sessionId: "maintenance-complete" })
          .markedDone()
          .please());

    await test.step("When the developer opens the Board on an admitted stream", async () => {
      const admitted = page.waitForResponse(
        (response) => isRevisionStream(response.url()) && response.ok(),
      );
      await page.goto("/");
      await admitted;
    });

    await test.step("Then the Board settles its two opening overview reads", async () => {
      await untilPageRequestsAnswered(page);
      expect(overviews).toHaveLength(2);
    });

    await test.step("When the developer opens Settings", () =>
      settings(page).click());

    await test.step("Then Settings shows the current maintenance fact from those reads", async () => {
      await expect(settingsLine(page)).toHaveText(
        "Next due date not read yet. Last automatic launch: none yet.",
      );
      await untilPageRequestsAnswered(page);
      expect(overviews).toHaveLength(2);
    });

    await test.step("When the machine records the completed maintenance launch", () =>
      keepMoreLaunchRecordsBesideServer(dashboard.home, [completedLaunch]));

    await test.step("Then Settings shows the completion before any browser poll", () =>
      expect(settingsLine(page)).toHaveText(completedMaintenanceStatus(due)));

    await test.step("And the changed overview read carries the revision already held", async () => {
      await untilPageRequestsAnswered(page);
      expect(overviews).toHaveLength(3);
      expect(overviews[2]?.headers()[sessionsRevisionHeader]).toBeDefined();
    });

    await test.step("When a polling interval passes on the quiet machine", async () => {
      await page.clock.runFor(checkIntervalMs);
      await givePageItsTurns(page);
    });

    await test.step("Then Settings keeps the completion without reading again", async () => {
      await expect(settingsLine(page)).toHaveText(
        completedMaintenanceStatus(due),
      );
      expect(overviews).toHaveLength(3);
    });

    await test.step("When the developer returns to the Board", () =>
      back(page).click());

    await test.step("Then the Board restores Settings focus and keeps the same overview", async () => {
      await expect(settings(page)).toBeFocused();
      await untilPageRequestsAnswered(page);
      expect(overviews).toHaveLength(3);
    });

    await test.step("And the page has still opened just one stream", () => {
      expect(streams).toHaveLength(1);
    });
  });
});

test.describe("without configured projects", () => {
  test.use({ baseURL: "" });

  let fixture: ReturnType<typeof projectConfigurationMachine>;
  test.beforeEach(() => {
    fixture = projectConfigurationMachine();
  });
  test.afterEach(async () => fixture.close());

  test("an initially open Settings view with no configured projects still reads one conditional overview", async ({
    page,
  }) => {
    const server =
      await test.step("Given the dashboard has no projects", () => {
        fixture.save("[]\n");
        return fixture.start("preview");
      });

    const { overviews, streams } =
      await test.step("And page polling is paused", async () => {
        await pausePageClockAt(page, new Date());
        return watchDeliveries(page);
      });

    const initial =
      await test.step("When the developer opens Settings directly", async () => {
        const response = page.waitForResponse((answer) =>
          isOverview(answer.request()),
        );
        await openSettings(page, server);
        return response;
      });

    await test.step("Then Settings settles one overview read", async () => {
      expect(initial.ok()).toBe(true);
      await untilPageRequestsAnswered(page);
      expect(overviews).toHaveLength(1);
    });

    const response =
      await test.step("When the visible page spends one polling interval without a stream", async () => {
        const next = page.waitForResponse((response) =>
          isOverview(response.request()),
        );
        await page.clock.runFor(checkIntervalMs);
        return next;
      });

    await test.step("Then a conditional read sends the held overview revision", () => {
      expect(
        response.request().headers()[sessionsRevisionHeader],
      ).toBeDefined();
    });

    await test.step("And the unchanged answer is under 1 KiB", async () => {
      const body = await response.text();
      expect(JSON.parse(body)).toMatchObject({ unchanged: true });
      expect(Buffer.byteLength(body)).toBeLessThan(1_024);
    });

    await test.step("When the developer returns to the Board", () =>
      back(page).click());

    await test.step("Then the empty Board restores Settings focus", async () => {
      await expect(settings(page)).toBeFocused();
      await expect(
        page.getByRole("heading", { name: "No projects configured" }),
      ).toBeVisible();
    });

    await test.step("And the page has used just the two overview reads and no streams", () => {
      expect(overviews).toHaveLength(2);
      expect(streams).toHaveLength(0);
    });
  });
});
