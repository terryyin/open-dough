import type { Page } from "@playwright/test";
import { checkIntervalMs } from "../../dashboard/src/revisionCheckSchedule.ts";
import { watchRecordReads } from "../../dashboard/test-support/sessionStatePace.ts";
import { markDone } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  githubFor,
  pausePageClockAt,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectMembership,
  parts,
  expectSessionReads,
  workingByCardBorder,
  sessionStateOf,
  sessionUnreadReportOf,
  shownDoneSessionEntriesOf,
  storyCardSessions,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  doughnutHistory,
  doughnutRepository,
  doughnutSharedTitle,
} from "../../dashboard/test-support/doughnutProject.ts";
import { publishMovingHistory } from "../../dashboard/test-support/publishedMovingOrigin.ts";
import {
  isRevisionStream,
  routeFailingRevisionStreams,
  setPageVisibility,
  streamServerEnv,
} from "../../dashboard/test-support/revisionStreamJourney.ts";
import {
  expectSessionsSidebarSessionEntryShown,
  openSessionsSidebar,
  sessionsSidebarParts,
  unreadSessionReport,
} from "../../dashboard/test-support/sessionsSidebarPage.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import {
  expectServedHomesReach,
  routeServedHomesToPublication,
} from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { expect } from "../../dashboard/test-support/support/pageTest.ts";
import { launchedStory } from "../../dashboard/test-support/support/reportedLaunch.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import {
  publishOrigin,
  takenStoryCard,
  test,
  titleA,
  unreadWords,
} from "../../dashboard/test-support/support/unreadReportPage.ts";

test.use({
  projectFolders: ["open-dough", "doughnut"],
  preholdRevisionStreamSlots: false,
  extraEnv: { ...streamServerEnv, DOUGH_ALERT_CHECK_MS: "250" },
});

function watchRevisionStream(page: Page) {
  let count = 0;
  page.on("request", (request) => {
    if (isRevisionStream(request.url())) count += 1;
  });
  return {
    opened: page.waitForResponse((response) =>
      isRevisionStream(response.url()),
    ),
    count: () => count,
  };
}

async function returnToRejectedStream(page: Page) {
  const restore = await routeFailingRevisionStreams(page);
  await setPageVisibility(page, "hidden");
  const refused = page.waitForResponse(
    (response) => isRevisionStream(response.url()) && response.status() === 500,
  );
  await setPageVisibility(page, "visible");
  await refused;
  return restore;
}

test("two project pages see a session work, wait, report and finish on their existing streams", async ({
  page,
  context,
  dashboard,
  origin,
  afterGitHubStops,
}) => {
  await test.step("Given Open Dough's origin has a story ready to launch", () =>
    publishOrigin(page, origin));
  const doughnut = await test.step("And Doughnut publishes its own Board", () =>
    publishMovingHistory(
      page,
      doughnutHistory,
      "published",
      afterGitHubStops,
      doughnutRepository,
    ));
  await test.step("And the dashboard can read Doughnut's published revision", () => {
    const github = githubFor(page);
    routeServedHomesToPublication(github, doughnutRepository);
    expectServedHomesReach(
      github,
      doughnutRepository,
      doughnut.revisions.published,
    );
  });
  const { other, peerReads } =
    await test.step("And I have two tabs with page polling paused", async () => {
      await pausePageClockAt(page, new Date());
      const other = await context.newPage();
      return { other, peerReads: await watchRecordReads(other) };
    });
  const streams =
    await test.step("When I open Open Dough and Doughnut in separate tabs", async () => {
      const streams = [watchRevisionStream(page), watchRevisionStream(other)];
      await Promise.all([page.goto("/"), other.goto("/?project=doughnut")]);
      return streams;
    });
  await test.step("Then each Board shows its own work", async () => {
    await expect(storyCard(parts(page).backlog, titleA)).toBeVisible();
    await expectMembership(other, {
      taken: [],
      backlog: [doughnutSharedTitle],
    });
  });
  await test.step("And each Board has an admitted stream", async () => {
    for (const response of await Promise.all(
      streams.map((stream) => stream.opened),
    ))
      expect(response.ok()).toBe(true);
  });
  const [ownRow, peerRow] =
    await test.step("When I open both Sessions sidebars", async () => {
      await Promise.all([
        openSessionsSidebar(page),
        openSessionsSidebar(other),
      ]);
      return [
        sessionsSidebarParts(page).row(titleA),
        sessionsSidebarParts(other).row(titleA),
      ] as const;
    });
  await test.step("Then neither sidebar shows an open session for the story", async () => {
    await expect(ownRow).toHaveCount(0);
    await expect(peerRow).toHaveCount(0);
  });
  const session = await test.step("When the story launches a session", () =>
    launchedStory(dashboard, origin, queuedIdentity, titleA));
  const entries =
    await test.step("Then the card and both sidebars show it working", async () => {
      const entries = storyCardSessions(takenStoryCard(page, titleA));
      await Promise.all([
        expectSessionReads(entries, workingByCardBorder),
        expectSessionsSidebarSessionEntryShown(ownRow, "Working", "working"),
        expectSessionsSidebarSessionEntryShown(peerRow, "Working", "working"),
      ]);
      return entries;
    });
  await test.step("When the session needs input", () => {
    dashboard.claudeSessionBecomes(session.sessionId, "blocked");
  });
  await test.step("Then the card and both sidebars show that input is needed", async () => {
    await Promise.all([
      expect(sessionStateOf(entries)).toHaveText("Needs input"),
      expectSessionsSidebarSessionEntryShown(
        ownRow,
        "Needs input",
        "needs-input",
      ),
      expectSessionsSidebarSessionEntryShown(
        peerRow,
        "Needs input",
        "needs-input",
      ),
    ]);
  });
  await test.step("And both tabs so far used a single stream", () => {
    expect(streams.map((stream) => stream.count())).toEqual([1, 1]);
  });
  const restoreStream =
    await test.step("When Doughnut returns without a stream", () =>
      returnToRejectedStream(other));
  await test.step(
    "And Doughnut settles its first HTTP fallback read",
    peerReads.passOnePace,
  );
  await test.step("And the session resumes working", () => {
    dashboard.claudeSessionBecomes(session.sessionId, "working");
  });
  await test.step("Then Open Dough updates while Doughnut still shows that input is needed", async () => {
    await expectSessionReads(entries, workingByCardBorder);
    await expectSessionsSidebarSessionEntryShown(
      peerRow,
      "Needs input",
      "needs-input",
    );
  });
  await test.step("And Doughnut catches up through one conditional HTTP read", async () => {
    expect(await peerReads.answeredDuring()).toEqual({
      held: true,
      unchanged: false,
    });
    await expectSessionsSidebarSessionEntryShown(peerRow, "Working", "working");
  });
  await test.step("When the stream is available again", restoreStream);
  await test.step("Then Doughnut reopens an admitted stream", async () => {
    const reopened = other.waitForResponse(
      (response) => isRevisionStream(response.url()) && response.ok(),
    );
    await other.clock.runFor(checkIntervalMs);
    await reopened;
  });
  await test.step("When the session reports", () => session.report());
  await test.step("And the session completes its work", () => {
    dashboard.claudeSessionBecomes(session.sessionId, "done-live");
  });
  await test.step("Then the card shows the work is ready for review", async () => {
    await expect(sessionStateOf(entries)).toHaveText("Ready for review");
  });
  await test.step("And the card and both sidebars show the unread report", async () => {
    await expect(sessionUnreadReportOf(entries)).toHaveText(unreadWords);
    await expect(unreadSessionReport(ownRow, unreadWords)).toBeVisible();
    await expect(unreadSessionReport(peerRow, unreadWords)).toBeVisible();
  });
  await test.step("When the session is marked Done", async () => {
    const done = await markDone(dashboard, {
      source: "open-dough",
      session: session.sessionId,
    });
    expect(done.status).toBe(200);
  });
  await test.step("Then the session disappears from both sidebars and appears in Done", async () => {
    await expect(ownRow).toHaveCount(0);
    await expect(peerRow).toHaveCount(0);
    await expect(
      sessionStateOf(await shownDoneSessionEntriesOf(page, titleA)),
    ).toHaveText("Done");
  });
  await test.step("And Doughnut's Board keeps showing its own work", () =>
    expectMembership(other, { taken: [], backlog: [doughnutSharedTitle] }));
  await test.step("And Open Dough kept its original stream", () => {
    expect(streams[0]?.count()).toBe(1);
  });
});
