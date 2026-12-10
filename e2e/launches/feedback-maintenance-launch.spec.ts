// The dashboard server's feedback maintenance check
// (../../dashboard/server/feedbackMaintenanceCheck.ts): with the standing authorization on
// and Open Dough's published watch list due, one unattached session starts in
// Open Dough's folder with the cycle's invocation and the reporting context,
// listed as "Feedback maintenance", and nothing is notified; restarts and
// later checks start nothing more for that due date. The cycle's own
// completion report settles it as any ad hoc session's does. An attention
// report, an ended or deleted session, and when nothing starts:
// ../../dashboard/backend-tests/launches/feedback-maintenance-due-admission.spec.ts. Real
// start, launch, installed reporting command, store and gh path; Claude,
// GitHub and the notification sender are fakes. Checks run every 100 ms;
// "nothing more" is asserted after a Git confirmation or a new sessions list.

import { boardConfirmation } from "../../dashboard/server/boardConfirmation.ts";
import { feedbackWatchListPath } from "../../dashboard/src/feedbackReview.ts";
import { homeReviewRepository } from "../../dashboard/test-support/support/reviewRepositoryFixture.ts";
import { queuedReadyRepository } from "../../Distribution/tests/support/queued-repository.mjs";
import type { Page } from "@playwright/test";
import { openDoughFolder } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { expectServedHomesReach } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { sessionsSidebarParts } from "../../dashboard/test-support/sessionsSidebarPage.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";

import { reportingThrough } from "../../dashboard/test-support/support/reportedLaunch.ts";
import { afterFurtherListings } from "../../dashboard/test-support/support/sessionAlerts.ts";
import { startOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { dayFromToday } from "../../dashboard/test-support/support/feedbackMaintenanceDue.ts";
import {
  invocation,
  launchedInput,
  maintenanceRecords,
  serveWatchListHistory,
  serverOn,
  turnOn,
  watchListDue,
} from "../../dashboard/test-support/support/feedbackMaintenanceServer.ts";

test.use({ baseURL: "" });

async function sessionsSidebar(page: Page, server: DashboardServer) {
  await page.goto(server.baseURL);
  const { button, entry } = sessionsSidebarParts(page);
  await button.click();
  return entry;
}

test("a reached due date starts one Feedback maintenance session in Open Dough's folder, unnotified; restarts and later checks start none, and a quiet report marks it done until an advanced date ends the due state", async ({
  page,
  github,
}) => {
  const origin = await startOrigin(queuedReadyRepository().please());
  const moving = await serveWatchListHistory(origin, github);
  const yesterday = dayFromToday(-1);
  const first = await moving.publish(watchListDue(yesterday));
  let server = await serverOn(origin, github, "preview");
  try {
    server.claudeScenario("launched");
    turnOn(origin);
    const confirmation = () =>
      boardConfirmation(homeReviewRepository(server.home), "main");
    const input = await launchedInput(server);
    expect(await confirmation()).toMatchObject({ revision: first });
    const [call] = server.claudeLaunchCalls();
    expect(call?.cwd).toBe(openDoughFolder(server));
    expect(input.split("\n\n")[0]).toBe(invocation);
    expect(input).toContain("Dashboard reporting context:");
    expect(input).toMatch(/^- reporting command: .+$/m);
    const [record] = await maintenanceRecords(server);
    expect(record?.request).toMatchObject({
      workflow: "ad-hoc",
      host: "claude",
      model: "opus",
      instruction: invocation,
      title: "Feedback maintenance",
      maintenance: { due: yesterday },
    });
    expect(record?.request.policy).toBeUndefined();
    expect(record?.doneAt).toBeUndefined();

    const admitted = await moving.descendantOf(first);
    expectServedHomesReach(github, defaultRepository, admitted);
    const entry = await sessionsSidebar(page, server);
    await expect(entry("Feedback maintenance")).toBeVisible();
    await expect(entry("Feedback maintenance")).toHaveAttribute(
      "title",
      /Open Dough/,
    );

    // Open: later checks and a restart ask GitHub nothing and start nothing.
    await afterFurtherListings(server);
    // Restarted on its port, as a replaced production dashboard is, so the
    // session's reporting command still reaches it.
    const port = Number(new URL(server.origin).port);
    await server.close();
    server = await serverOn(origin, github, "boundary", port);
    server.claudeScenario("launched");
    await afterFurtherListings(server);
    await afterFurtherListings(server);
    // The fake's call log outlives the restart: still the one launch.
    expect(server.claudeLaunchCalls()).toHaveLength(1);
    expect(server.notifierCalls()).toEqual([]);

    // The cycle reports quietly: done, unnotified, and its date served.
    await reportingThrough(origin, input)({ message: "" });
    await expect
      .poll(async () => (await maintenanceRecords(server))[0]?.doneAt)
      .toEqual(expect.any(String));
    await expect.poll(confirmation).toMatchObject({ revision: admitted });
    await afterFurtherListings(server);
    expect(server.claudeLaunchCalls()).toHaveLength(1);
    expect(server.notifierCalls()).toEqual([]);

    // The cycle advances its due date.
    const former = await confirmation();
    const advanced = await moving.publish(watchListDue(dayFromToday(1)));
    expectServedHomesReach(github, defaultRepository, advanced);
    await expect.poll(confirmation).toMatchObject({ revision: advanced });
    await expect
      .poll(async () => Date.parse((await confirmation())?.confirmedAt ?? ""))
      .toBeGreaterThan(Date.parse(former?.confirmedAt ?? ""));
    expect(
      moving.requests.filter(
        ({ request }) =>
          request.kind === "ref" ||
          (request.kind === "content" &&
            request.path === feedbackWatchListPath),
      ),
    ).toEqual([]);
    expect(server.claudeLaunchCalls()).toHaveLength(1);
    expect(await maintenanceRecords(server)).toHaveLength(1);
    expect(server.notifierCalls()).toEqual([]);
  } finally {
    await server.close();
    origin.cleanup();
  }
});
