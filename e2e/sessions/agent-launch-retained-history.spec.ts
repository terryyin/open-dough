// Recently done lists the overview. Opening a completed session's Follow up
// reads only that record and reuses the answer while its revision holds.

import type { Page } from "@playwright/test";
import { agentLaunchEndpoint } from "../../dashboard/src/agentLaunch.ts";
import type { LaunchRecord } from "../../dashboard/src/launchRecord.ts";
import {
  retainedSessionReadSchema,
  retainedSessionScope,
  sessionsAudienceParameter,
  sessionsHistoryAudience,
} from "../../dashboard/src/machineSessionsRevision.ts";
import type { SessionReference } from "../../dashboard/src/sessionReference.ts";
import {
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { followUpControl } from "../../dashboard/test-support/sessionEntryAccess.ts";
import { pausePageClockAt } from "../../dashboard/test-support/dashboardTest.ts";
import { givePageItsTurns } from "../../dashboard/test-support/pageRequestNotes.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { storyA } from "../../Distribution/tests/support/queued-repository.mjs";
import { doneStoryFiles } from "../../dashboard/test-support/support/followUpStories.ts";
import { showRecentlyDone } from "../../dashboard/test-support/recentlyDoneSessionsSidebarPage.ts";
import {
  keepLaunchStore,
  keepMoreLaunchRecordsBesideServer,
} from "../../dashboard/test-support/support/launchStore.ts";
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

function sessionHistoryReads(page: Page) {
  const requested: { host: string | null; sessionId: string | null }[] = [];
  const bulk: string[] = [];
  const replies: Promise<unknown>[] = [];
  const audience = (url: URL) =>
    url.pathname === agentLaunchEndpoint
      ? url.searchParams.get(sessionsAudienceParameter)
      : undefined;
  page.on("request", (request) => {
    if (request.method() !== "GET") return;
    const url = new URL(request.url());
    if (audience(url) === sessionsHistoryAudience) bulk.push(request.url());
    if (audience(url) === retainedSessionScope.audience)
      requested.push({
        host: url.searchParams.get(retainedSessionScope.host),
        sessionId: url.searchParams.get(retainedSessionScope.session),
      });
  });
  page.on("response", (response) => {
    if (audience(new URL(response.url())) === retainedSessionScope.audience)
      replies.push(response.json() as Promise<unknown>);
  });
  return {
    expectScopes: (...sessions: readonly SessionReference[]) => {
      expect({ requested, bulk }).toEqual({ requested: sessions, bulk: [] });
    },
    expectRetainedAnswer: async (
      index: number,
      session: LaunchRecord["session"],
    ) => {
      const answer = await replies[index];
      expect(answer).toEqual({
        kind: "found",
        revision: expect.any(String),
        record: expect.objectContaining({ session }),
      });
      const parsed = retainedSessionReadSchema.parse(answer);
      if (parsed.kind !== "found")
        throw new Error("Expected a retained answer.");
      return parsed.revision;
    },
  };
}

function retained(dashboard: DashboardServer, now: number, title: string) {
  const launchedAt = now - 30 * minute;
  const sessionId = dashboard.claudeListsSession({
    name: title,
    cwd: dashboard.home,
    startedAt: launchedAt,
  });
  // Claude Code no longer lists it, so its conversation is unavailable and
  // the card offers Follow up instead of a terminal.
  dashboard.claudeSessionBecomes(sessionId, "forgotten");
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
  const reads = sessionHistoryReads(page);
  await showPage(page, origin);
  const onBoard = (title: string) =>
    sessionEntriesIn(
      storyCard(parts(page).recentlyDone, retainedStory.title),
    ).filter({
      hasText: title,
    });
  return { passOnePace, untilAnswered, ...reads, onBoard };
}

test("Recently done lists without history and Follow up reads only the inspected session", async ({
  page,
  dashboard,
  origin,
}) => {
  const {
    first,
    firstScope,
    passOnePace,
    untilAnswered,
    expectScopes,
    expectRetainedAnswer,
    onBoard,
  } = await test.step("Given a retained session on the Board", async () => {
    const first = retained(dashboard, openedAt, "First retained session");
    const shown = await showRetained(page, dashboard, origin, [first]);
    return {
      first,
      firstScope: {
        host: first.session.host,
        sessionId: first.session.sessionId,
      },
      ...shown,
    };
  });

  await test.step("When the page polls the machine overview", async () => {
    await expect(onBoard(first.request.title)).toBeVisible();
    await passOnePace();
    await givePageItsTurns(page);
  });

  await test.step("Then no history has been requested", () => {
    expectScopes();
  });

  const sidebar = await test.step("When I expand Recently done sessions", () =>
    showRecentlyDone(page));

  await test.step("Then the retained row appears without a history request", async () => {
    await expect(sidebar.entries).toHaveCount(1);
    await givePageItsTurns(page);
    expectScopes();
  });

  await test.step("When I close the Sessions sidebar", () =>
    sidebar.button.click());

  await test.step("And I open the session's Follow up on the Board", () =>
    followUpControl(onBoard(first.request.title)).click());

  const firstRevision =
    await test.step("Then the first inspection reads only that retained session", async () => {
      await untilAnswered();
      expectScopes(firstScope);
      return expectRetainedAnswer(0, first.session);
    });

  await test.step("When I close the Follow up", () =>
    page.keyboard.press("Escape"));

  await test.step("And I reopen the same session's Follow up", () =>
    followUpControl(onBoard(first.request.title)).click());

  await test.step("Then the reopened Follow up uses the held history", async () => {
    await givePageItsTurns(page);
    expectScopes(firstScope);
  });

  await test.step("When I close the Follow up", () =>
    page.keyboard.press("Escape"));

  await test.step("Given a second session completed before the next poll", () =>
    keepMoreLaunchRecordsBesideServer(dashboard, [
      retained(dashboard, openedAt, "Second retained session"),
    ]));

  await test.step("When the page polls the machine overview", passOnePace);

  await test.step("Then the second session appears without a history read", async () => {
    await expect(onBoard("Second retained session")).toBeVisible();
    await givePageItsTurns(page);
    expectScopes(firstScope);
  });

  await test.step("When I open the first session's Follow up again", () =>
    followUpControl(onBoard(first.request.title)).click());

  await test.step("Then the new observation is read for that same session alone", async () => {
    await untilAnswered();
    expectScopes(firstScope, firstScope);
    expect(await expectRetainedAnswer(1, first.session)).not.toBe(
      firstRevision,
    );
  });
});
