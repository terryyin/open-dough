// Reports have separate marks/messages; activity owns state/place. Read keeps open;
// Done confirms unfinished work. Terminal: ./agent-terminal-done-report.spec.ts;
// messages: ../../dashboard/frontend-tests/sessions/session-unread-report-message.spec.ts.
// Real page/server, synthetic hosts/GitHub.
import { claudeSessionNameOf } from "../../dashboard/test-support/nativeSessionName.ts";
import { sessionAction } from "../../dashboard/test-support/support/sessionEntryDisclosure.ts";

import {
  expectSessionReads,
  workingByCardBorder,
  sessionStateOf,
  sessionUnreadReportOf,
  storyCardAttentionOf,
  storyCardSessions,
  storyCardUnreadReportsOf,
  shownDoneSessionEntriesOf,
} from "../../dashboard/test-support/dashboardPage.ts";
import { showColumn } from "../../dashboard/test-support/boardPage.ts";
import {
  expect,
  pausePageClockAt,
} from "../../dashboard/test-support/dashboardTest.ts";
import { watchRecordReads } from "../../dashboard/test-support/sessionStatePace.ts";
import {
  expectSessionsSidebarSessionEntryShown,
  expectTooltipLine,
  sessionsSidebarParts,
  sessionsSidebarSessionEntryTooltipOf,
  unreadSessionReport,
} from "../../dashboard/test-support/sessionsSidebarPage.ts";
import {
  idleBetweenSteps,
  markDoneAnyway,
} from "../../dashboard/test-support/support/markDone.ts";
import {
  launchedStory,
  reportedMessage,
} from "../../dashboard/test-support/support/reportedLaunch.ts";
import {
  expectCollapsed,
  expectExpanded,
  messagePartOf,
} from "../../dashboard/test-support/support/sessionMessagePart.ts";
import {
  otherQueuedIdentity,
  queuedIdentity,
} from "../../dashboard/test-support/support/startOrigin.ts";
import {
  doneNameOf,
  expectMarked,
  expectOneNeedingAttention,
  newerMessage,
  publishOrigin,
  recordOf,
  shortIdOf,
  sidebarTitles,
  takenStoryCard,
  test,
  titleA,
  unreadWords,
} from "../../dashboard/test-support/support/unreadReportPage.ts";
import { storyInspect } from "../../dashboard/test-support/storyCardControls.ts";

const titleB = "Story B";

test("an unread report is its own mark beside the session's native reading", async ({
  page,
  dashboard,
  origin,
}) => {
  const storyA = await launchedStory(dashboard, origin, queuedIdentity, titleA);
  const storyB = await launchedStory(
    dashboard,
    origin,
    otherQueuedIdentity,
    titleB,
  );
  const sessionA = storyA.sessionId;
  const sessionB = storyB.sessionId;
  await storyA.report();
  dashboard.claudeSessionBecomes(sessionA, "done-live");
  await publishOrigin(page, origin);
  await pausePageClockAt(page, new Date());
  const { passOnePace } = await watchRecordReads(page);
  await page.goto("/");
  const { button, badge, row } = sessionsSidebarParts(page);
  const cardA = takenStoryCard(page, titleA);
  const cardB = takenStoryCard(page, titleB);
  await button.click();
  const rowA = row(titleA);
  const rowB = row(titleB);

  // 1. Reported and natively done: ready, needing attention, marked apart.
  await expectSessionsSidebarSessionEntryShown(
    rowA,
    "Ready for review",
    "ready",
  );
  await expectSessionsSidebarSessionEntryShown(rowB, "Working", "working");
  await expectMarked(rowA, rowB);
  await expect(rowB.getByRole("img")).toHaveCount(0);
  expect(await sidebarTitles(page)).toEqual([titleA, titleB]);
  await expectOneNeedingAttention(page, cardA);
  await expect(storyCardUnreadReportsOf(cardA)).toHaveText("1 unread report");
  await expect(sessionStateOf(cardA)).toHaveText("Ready for review");
  await expect(sessionUnreadReportOf(cardA)).toHaveText(unreadWords);
  // Reconcile both starts before advancing page time beyond the read bound.
  for (const card of [cardA, cardB])
    await expect(await storyInspect(card)).toBeEnabled();

  // New instruction: Working by launch time, still unread, with no attention.
  dashboard.claudeSessionBecomes(sessionA, "working");
  await passOnePace();
  await expectSessionsSidebarSessionEntryShown(rowA, "Working", "working");
  await expect.poll(() => sidebarTitles(page)).toEqual([titleB, titleA]);
  await expectMarked(rowA, rowB);
  await expect(badge).toHaveCount(0);
  await expect(storyCardAttentionOf(cardA)).toHaveCount(0);
  await expect(storyCardUnreadReportsOf(cardA)).toHaveText("1 unread report");
  await expectSessionReads(cardA, workingByCardBorder);
  await expect(sessionUnreadReportOf(cardA)).toHaveText(unreadWords);

  // 3. Then waiting for input: into the attention group, counted, marked.
  dashboard.claudeSessionBecomes(sessionA, "blocked");
  await passOnePace();
  await expectSessionsSidebarSessionEntryShown(
    rowA,
    "Needs input",
    "needs-input",
  );
  await expect.poll(() => sidebarTitles(page)).toEqual([titleA, titleB]);
  await expectMarked(rowA, rowB);
  await expectOneNeedingAttention(page, cardA);

  // Unavailable: unread/unsettled, outside the attention group and count.
  dashboard.claudeSessionBecomes(sessionA, "working");
  await storyB.report();
  await passOnePace();
  await expect(unreadSessionReport(rowB, unreadWords)).toBeVisible();
  dashboard.claudeSessionBecomes(sessionB, "forgotten");
  await passOnePace();
  await expectSessionsSidebarSessionEntryShown(
    rowB,
    "Session unavailable",
    "unsettled",
  );
  await expect(unreadSessionReport(rowB, unreadWords)).toBeVisible();
  await expectTooltipLine(rowB, unreadWords);
  await expect(badge).toHaveCount(0);
  await expect.poll(() => sidebarTitles(page)).toEqual([titleB, titleA]);
  await expect(storyCardAttentionOf(cardB)).toHaveCount(0);
  await expect(storyCardUnreadReportsOf(cardB)).toHaveText("1 unread report");
  // Its message is read on its entry only: nothing opens a side panel for it.
  await expect(
    cardB.getByRole("button", { name: /^(Read|Open) / }),
  ).toHaveCount(0);
  await sessionsSidebarSessionEntryTooltipOf(rowB).click();
  await expect(page.locator(".side-panel")).toHaveCount(0);

  // Read removes unread marks/lines and collapses; native state/place/Done stay.
  // The session keeps running; its receipt becomes read without a Done mark.
  await expectSessionsSidebarSessionEntryShown(rowA, "Working", "working");
  const entryA = cardA.getByRole("article");
  const messageA = messagePartOf(entryA);
  await expectExpanded(messageA, "Completed with attention", reportedMessage);
  const stopsBefore = dashboard.claudeStopCalls().length;
  await messageA.markRead.click();
  await expect(storyCardUnreadReportsOf(cardA)).toHaveCount(0);
  await expect(sessionUnreadReportOf(cardA)).toHaveCount(0);
  await expect(rowA.getByRole("img")).toHaveCount(0);
  await expect(sessionsSidebarSessionEntryTooltipOf(rowA)).not.toHaveAttribute(
    "title",
    new RegExp(unreadWords),
  );
  await expectCollapsed(messageA, "Completed with attention");
  await expectSessionsSidebarSessionEntryShown(rowA, "Working", "working");
  await expectSessionReads(cardA, workingByCardBorder);
  await expect(await sessionAction(entryA, "Mark as done")).toBeVisible();
  expect(await sidebarTitles(page)).toEqual([titleB, titleA]);
  await expect(storyCardUnreadReportsOf(cardB)).toHaveText("1 unread report");
  const recordA = await recordOf(dashboard, sessionA);
  expect(recordA?.reportRead).toBeDefined();
  expect(recordA?.reportRead).toBe(recordA?.completion?.receipt);
  expect(recordA?.doneAt).toBeUndefined();
  expect(dashboard.claudeStopCalls()).toHaveLength(stopsBefore);

  // Waiting after Read adds attention/count, without an unread mark.
  dashboard.claudeSessionBecomes(sessionA, "blocked");
  await passOnePace();
  await expectSessionsSidebarSessionEntryShown(
    rowA,
    "Needs input",
    "needs-input",
  );
  await expect.poll(() => sidebarTitles(page)).toEqual([titleA, titleB]);
  await expect(rowA.getByRole("img")).toHaveCount(0);
  await expectOneNeedingAttention(page, cardA);
  await expect(storyCardUnreadReportsOf(cardA)).toHaveCount(0);

  // A newer report supersedes expansion choice: unread/expanded, then collapsed on Read.
  await messageA.heading.click();
  await expectExpanded(messageA, "Completed with attention", reportedMessage);
  await storyA.report({ outcome: "unfinished", message: newerMessage });
  await passOnePace();
  await expect(sessionUnreadReportOf(cardA)).toHaveText(
    "Unread report: Unfinished work",
  );
  await expectExpanded(messageA, "Unfinished work", newerMessage);
  await messageA.markRead.click();
  await expectCollapsed(messageA, "Unfinished work");

  // Done stops/marks the session, moves it to Recently done and collapses its message.
  // Read stays absent; idle sessions are renamed natively without an open terminal.
  const stopsBeforeDone = dashboard.claudeStopCalls().length;
  const doneNameA = doneNameOf(dashboard, sessionA);
  const shortIdA = shortIdOf(dashboard, sessionA);
  idleBetweenSteps(dashboard, sessionA);
  await markDoneAnyway(entryA);
  await expect(rowA).toHaveCount(0);
  await expect(badge).toHaveCount(0);
  await expect(storyCardSessions(cardA)).toHaveCount(0);
  const doneA = await shownDoneSessionEntriesOf(page, titleA);
  await expect(sessionStateOf(doneA)).toHaveText("Done");
  await expect(sessionUnreadReportOf(doneA)).toHaveCount(0);
  expect(claudeSessionNameOf(dashboard, sessionA)).toBe(doneNameA);
  await expect(doneA).not.toContainText("rename failed");
  expect((await recordOf(dashboard, sessionA))?.doneProblem).toBeUndefined();
  expect(dashboard.claudeStopCalls().slice(stopsBeforeDone)).toEqual([
    expect.objectContaining({ argv: ["stop", shortIdA] }),
  ]);
  const recentMessageA = messagePartOf(doneA);
  await showColumn(page, "Taken");
  await expectCollapsed(recentMessageA, "Unfinished work");
  await recentMessageA.heading.click();
  await expectExpanded(recentMessageA, "Unfinished work", newerMessage);
  await expect(recentMessageA.markRead).toHaveCount(0);
});
