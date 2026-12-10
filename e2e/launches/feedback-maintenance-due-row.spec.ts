import { boardConfirmation } from "../../dashboard/server/boardConfirmation.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";
import { feedbackWatchListPath } from "../../dashboard/src/feedbackReview.ts";
import { homeReviewRepository } from "../../dashboard/test-support/support/reviewRepositoryFixture.ts";
import { queuedReadyRepository } from "../../Distribution/tests/support/queued-repository.mjs";
import { markDone } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { openProjectLaunch } from "../../dashboard/test-support/startSessionPage.ts";
import { shownDoneSessionEntriesOf } from "../../dashboard/test-support/dashboardPage.ts";
import { dayFromToday } from "../../dashboard/test-support/support/feedbackMaintenanceDue.ts";
import {
  answeredRow,
  invocation,
  launchedInput,
  maintenanceRecords,
  serveWatchListHistory,
  serverOn,
  turnOn,
  watchListDue,
} from "../../dashboard/test-support/support/feedbackMaintenanceServer.ts";
import { reportingThrough } from "../../dashboard/test-support/support/reportedLaunch.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { startOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import {
  row,
  settingsLine,
  openDashboard,
  openSettings,
} from "../../dashboard/test-support/feedbackMaintenanceDuePage.ts";

test.use({ baseURL: "" });

const confirmation = (server: DashboardServer) =>
  boardConfirmation(homeReviewRepository(server.home), "main");

function expectNoWatchListRequests({
  requests,
}: Awaited<ReturnType<typeof serveWatchListHistory>>) {
  expect(
    requests.filter(
      ({ request }) =>
        request.kind === "ref" ||
        (request.kind === "content" && request.path === feedbackWatchListPath),
    ),
  ).toEqual([]);
}

test("the row says running while the automatic session is open and, once it ends without the date advancing, that it is still due; a developer's Start session with the invocation runs, and an advanced date clears both lines", async ({
  page,
  github,
}) => {
  test.setTimeout(2 * launchWaitMs);
  const origin = await startOrigin(queuedReadyRepository().please());
  const moving = await serveWatchListHistory(origin, github);
  const due = dayFromToday(-1);
  const served = await moving.publish(watchListDue(due));
  const server = await serverOn(origin, github, "preview");
  try {
    server.claudeScenario("launched");
    turnOn(origin);
    const input = await launchedInput(server);
    const admitted = await moving.descendantOf(served);

    await openDashboard(page, server, admitted);
    await expect(row(page)).toHaveText("Feedback maintenance is running");
    await openSettings(page, server);
    await expect(settingsLine(page)).toHaveText(
      `Due since ${due}. Last automatic launch: running (due ${due}).`,
    );

    // The cycle reports quietly without advancing its due date.
    await reportingThrough(origin, input)({ message: "" });
    await expect
      .poll(async () => (await maintenanceRecords(server))[0]?.doneAt)
      .toEqual(expect.any(String));
    await expect
      .poll(() => confirmation(server))
      .toMatchObject({ revision: admitted });
    // A check after the session ended has read the date it served again.
    await expect
      .poll(() => answeredRow(server))
      .toEqual({ kind: "incomplete", due });
    await openDashboard(page, server, admitted);
    await expect(row(page)).toHaveText(
      `Feedback maintenance due since ${due}; its automatic session did not complete`,
    );
    await openSettings(page, server);
    await expect(settingsLine(page)).toHaveText(
      `Due since ${due}. Last automatic launch: did not complete (due ${due}).`,
    );

    // The developer starts the cycle by hand through the ordinary dialog.
    await openDashboard(page, server, admitted);
    const launch = await openProjectLaunch(page, "Open Dough");
    await launch.fillDraft(invocation);
    await launch.start();
    await expect
      .poll(() => server.claudeLaunchCalls().length, { timeout: launchWaitMs })
      .toBe(2);
    await expect
      .poll(async () => (await maintenanceRecords(server)).length)
      .toBe(2);
    // The developer's own launch, which serves no due date.
    const manual = (await maintenanceRecords(server)).find(
      ({ request }) =>
        request.workflow === "ad-hoc" && request.maintenance === undefined,
    );
    expect(manual?.request).toMatchObject({
      workflow: "ad-hoc",
      instruction: invocation,
    });
    const manuallyAdmitted = await moving.descendantOf(admitted);
    await openDashboard(page, server, manuallyAdmitted);
    await expect(row(page)).toHaveText("Feedback maintenance is running");

    // The manual run is marked done and the cycle's advanced date published.
    expect(
      (
        await markDone(server, {
          source: "open-dough",
          session: manual?.session.sessionId,
        })
      ).status,
    ).toBe(200);

    const next = dayFromToday(6);
    const advanced = await moving.publish(watchListDue(next));
    await expect
      .poll(() => confirmation(server))
      .toMatchObject({ revision: advanced });
    await openDashboard(page, server, advanced);
    await expect(row(page)).toHaveCount(0);
    await openSettings(page, server);
    await expect(settingsLine(page)).toHaveText(
      `Next due ${next}. Last automatic launch: done (due ${due}).`,
    );
    expectNoWatchListRequests(moving);
    expect(server.claudeLaunchCalls()).toHaveLength(2);
    expect(server.notifierCalls()).toEqual([]);
  } finally {
    await server.close();
    origin.cleanup();
  }
});

test("a cycle that publishes its advanced date and reports quietly is done on the row and in settings before the next check reads the date", async ({
  page,
  github,
}) => {
  const origin = await startOrigin(queuedReadyRepository().please());
  const moving = await serveWatchListHistory(origin, github);
  const due = dayFromToday(-1);
  const served = await moving.publish(watchListDue(due));
  // Authorized before the server starts, so its first check launches; the
  // next check comes after the test.
  turnOn(origin);
  const server = await serverOn(
    origin,
    github,
    "preview",
    undefined,
    3_600_000,
  );
  try {
    server.claudeScenario("launched");
    const input = await launchedInput(server);
    expect(await confirmation(server)).toHaveProperty("revision", served);

    const advanced = await moving.publish(watchListDue(dayFromToday(6)));
    await reportingThrough(origin, input)({ message: "" });
    await expect
      .poll(async () => (await maintenanceRecords(server))[0]?.doneAt)
      .toEqual(expect.any(String));

    await openSettings(page, server);
    await expect(settingsLine(page)).toHaveText(
      `Due since ${due}. Last automatic launch: done (due ${due}).`,
    );
    // The owning Taken story's Done history comes from the same sessions
    // answer as the row.
    await openDashboard(page, server, advanced);
    await expect(
      await shownDoneSessionEntriesOf(page, "Feedback maintenance"),
    ).toBeVisible();
    await expect(row(page)).toHaveCount(0);
    expectNoWatchListRequests(moving);
    expect(server.claudeLaunchCalls()).toHaveLength(1);
  } finally {
    await server.close();
    origin.cleanup();
  }
});

test("an automatic session that ended unavailable without a done mark is, after a restart, due and incomplete on the row and in settings, and is not launched again", async ({
  page,
  github,
}) => {
  const origin = await startOrigin(queuedReadyRepository().please());
  const moving = await serveWatchListHistory(origin, github);
  const due = dayFromToday(-1);
  const served = await moving.publish(watchListDue(due));
  let server = await serverOn(origin, github, "preview");
  try {
    server.claudeScenario("launched");
    turnOn(origin);
    await launchedInput(server);
    const [record] = await maintenanceRecords(server);
    const session = record?.session.sessionId ?? "";
    const admitted = await moving.descendantOf(served);

    // The session ends without a report or a done mark, and the dashboard
    // restarts on its port, forgetting what it last read.
    server.claudeSessionBecomes(session, "forgotten");
    const port = Number(new URL(server.origin).port);
    await server.close();
    server = await serverOn(origin, github, "preview", port);
    server.claudeScenario("launched");
    await expect
      .poll(() => confirmation(server))
      .toMatchObject({ revision: admitted });

    await openDashboard(page, server, admitted);
    await expect(row(page)).toHaveText(
      `Feedback maintenance due since ${due}; its automatic session did not complete`,
    );
    await openSettings(page, server);
    await expect(settingsLine(page)).toHaveText(
      `Due since ${due}. Last automatic launch: did not complete (due ${due}).`,
    );
    expect((await maintenanceRecords(server))[0]?.doneAt).toBeUndefined();
    expectNoWatchListRequests(moving);
    expect(server.claudeLaunchCalls()).toHaveLength(1);
  } finally {
    await server.close();
    origin.cleanup();
  }
});
