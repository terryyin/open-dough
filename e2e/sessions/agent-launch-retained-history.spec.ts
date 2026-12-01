// Recently done sessions lists the machine overview without asking for
// history. An inspection reads gzip-encoded history, and another inspection
// reads again only after the overview names a newer history revision. A
// history read that fails is
// ../../dashboard/frontend-tests/sessions/agent-launch-retained-history.spec.ts.

import type { Page, Request } from "@playwright/test";
import { agentLaunchEndpoint } from "../../dashboard/src/agentLaunch.ts";
import type { LaunchRecord } from "../../dashboard/src/launchRecord.ts";
import {
  sessionsAudienceParameter,
  sessionsHistoryAudience,
  sessionsRevisionHeader,
} from "../../dashboard/src/machineSessionsRevision.ts";
import {
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import {
  closeSessionDetails,
  sessionDetails,
} from "../../dashboard/test-support/support/sessionEntryDisclosure.ts";
import { pausePageClockAt } from "../../dashboard/test-support/dashboardTest.ts";
import { givePageItsTurns } from "../../dashboard/test-support/pageRequestNotes.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { storyA } from "../../Distribution/tests/support/queued-repository.mjs";
import { doneStoryFiles } from "../../dashboard/test-support/support/followUpStories.ts";
import { showRecentlyDone } from "../../dashboard/test-support/recentlyDoneSessionsSidebarPage.ts";
import { keepLaunchStore } from "../../dashboard/test-support/support/launchStore.ts";
import { showPage } from "../../dashboard/test-support/runningCursorSessionsPage.ts";
import { watchRecordReads } from "../../dashboard/test-support/sessionStatePace.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";

test.use({ projectFolders: ["open-dough"], cursorScreen: "working" });

const minute = 60_000;
// The server keeps done sessions for their retention window by the real
// clock, so the page opens now rather than on a fixed date.
const openedAt = Date.now();
const retainedStory = {
  ...storyA,
  identity: "SEED-804#retained-session-story",
  title: "Retained session story",
};

const isHistoryUrl = (url: URL) =>
  url.pathname === agentLaunchEndpoint &&
  url.searchParams.get(sessionsAudienceParameter) === sessionsHistoryAudience;

const isHistoryRead = (request: Request) =>
  request.method() === "GET" && isHistoryUrl(new URL(request.url()));

// Every history read the page asks, with the history revision it named, and
// the content coding of each answer it received.
function historyReads(page: Page) {
  const asked: (string | undefined)[] = [];
  const codings: (string | undefined)[] = [];
  page.on("request", (request) => {
    if (isHistoryRead(request))
      asked.push(request.headers()[sessionsRevisionHeader]);
  });
  page.on("response", (response) => {
    if (isHistoryRead(response.request()))
      codings.push(response.headers()["content-encoding"]);
  });
  return { asked, codings };
}

function retained(dashboard: DashboardServer, now: number, title: string) {
  const launchedAt = now - 30 * minute;
  const sessionId = dashboard.claudeListsSession({
    name: title,
    cwd: dashboard.home,
    startedAt: launchedAt,
  });
  return makeMe.aLaunchRecord
    .adHoc({ instruction: title, title, storyIdentity: retainedStory.identity })
    .inClaudeSession({ sessionId })
    .launchedAt(new Date(launchedAt).toISOString())
    .markedDoneAt(new Date(now - 5 * minute).toISOString())
    .please();
}

async function showRetained(
  page: Page,
  dashboard: DashboardServer,
  origin: Parameters<typeof showPage>[1],
  records: readonly LaunchRecord[],
) {
  const opened = new Date(openedAt);
  await origin.publishRevision({
    message: "Publish the retained sessions' story",
    files: doneStoryFiles(
      [retainedStory],
      new Date(opened.getTime() - 10 * minute).toISOString(),
    ),
  });
  await pausePageClockAt(page, opened);
  const { passOnePace, untilAnswered } = await watchRecordReads(page);
  keepLaunchStore(dashboard, { "open-dough": records });
  const { asked, codings } = historyReads(page);
  await showPage(page, origin);
  const onBoard = (title: string) =>
    sessionEntriesIn(
      storyCard(parts(page).recentlyDone, retainedStory.title),
    ).filter({
      hasText: title,
    });
  return { passOnePace, untilAnswered, asked, codings, onBoard };
}

test("Recently done lists sessions without history, and details read gzip history again only after its revision moves", async ({
  page,
  dashboard,
  origin,
}) => {
  const { first, passOnePace, untilAnswered, asked, codings, onBoard } =
    await test.step("Given a retained session on the Board", async () => {
      const first = retained(dashboard, openedAt, "First retained session");
      const shown = await showRetained(page, dashboard, origin, [first]);
      return { first, ...shown };
    });

  await test.step("When the page polls the machine overview", async () => {
    await expect(onBoard(first.request.title)).toBeVisible();
    await passOnePace();
    await givePageItsTurns(page);
  });

  await test.step("Then no history has been requested", () => {
    expect(asked).toEqual([]);
  });

  const sidebar = await test.step("When I expand Recently done sessions", () =>
    showRecentlyDone(page));

  await test.step("Then the retained row appears without a history request", async () => {
    await expect(sidebar.entries).toHaveCount(1);
    await givePageItsTurns(page);
    expect(asked).toEqual([]);
  });

  await test.step("When I close the Sessions sidebar", () =>
    sidebar.button.click());

  await test.step("And I inspect the session on the Board", () =>
    sessionDetails(onBoard(first.request.title)));

  await test.step("Then the first inspection reads gzip-encoded history", async () => {
    await expect.poll(() => asked).toEqual([undefined]);
    await expect.poll(() => codings).toEqual(["gzip"]);
  });

  await test.step("When I close and reopen the same session details", async () => {
    await untilAnswered();
    await closeSessionDetails(onBoard(first.request.title));
    await sessionDetails(onBoard(first.request.title));
  });

  await test.step("Then the reopened details use the held history", async () => {
    await givePageItsTurns(page);
    expect(asked).toHaveLength(1);
  });

  await test.step("When I close the session details", () =>
    closeSessionDetails(onBoard(first.request.title)));

  await test.step("Given a second session completed before the next poll", () => {
    const second = retained(dashboard, openedAt, "Second retained session");
    keepLaunchStore(dashboard, { "open-dough": [first, second] });
  });

  await test.step("When the next overview advertises the second session", async () => {
    await passOnePace();
    await expect(onBoard("Second retained session")).toBeVisible();
  });

  await test.step("Then the overview change has not read retained history", async () => {
    await givePageItsTurns(page);
    expect(asked).toHaveLength(1);
  });

  await test.step("When I inspect the first session again", () =>
    sessionDetails(onBoard(first.request.title)));

  await test.step("Then the request names the prior history revision", async () => {
    await expect.poll(() => asked).toHaveLength(2);
    expect(asked[1]).toEqual(expect.any(String));
  });
});
