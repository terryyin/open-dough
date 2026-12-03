// While Mark as done's question is open (./agent-launch-done-question.spec.ts
// on a card, ./agent-terminal-done.spec.ts in the terminal), its
// statement follows the session as the page reads it again: a Working session
// that comes to wait for input is asked about as waiting, with the question
// still open; a session with a read `completed` report that comes to read
// Ready for review is complete, so the question goes away and Mark as done is
// back, marking it done in one click. The page reads again on becoming
// visible (../../dashboard/test-support/autoRefreshJourney.ts), so an open question or panel stays. Real
// start, launch, installed reporting command, store and page; only the
// synthetic `claude` and GitHub are fakes.

import type { Locator, Page } from "@playwright/test";
import { setPageVisibility } from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  storyCardSessions,
  parts,
  expectSessionReads,
  workingByCardBorder,
  sessionStateOf,
  shownDoneSessionEntriesOf,
} from "../../dashboard/test-support/dashboardPage.ts";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";
import {
  terminalPanel,
  terminalScreenParts,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  doneQuestion,
  expectAsked,
  expectQuestion,
  markAsDone,
  markDone,
  stillWorking,
  waitingForInput,
} from "../../dashboard/test-support/support/markDone.ts";
import {
  launchedStory,
  shortIdOf,
} from "../../dashboard/test-support/support/reportedLaunch.ts";
import {
  queuedIdentity,
  type StartOrigin,
} from "../../dashboard/test-support/support/startOrigin.ts";
import {
  publishOrigin,
  test,
} from "../../dashboard/test-support/support/startOriginTest.ts";
import { markReportRead } from "../../dashboard/test-support/support/sessionMessagePart.ts";
import { openCurrentTakenTerminal } from "../../dashboard/test-support/currentTakenTerminal.ts";

test.use({ projectFolders: ["open-dough"], launchTimeoutMs: 30_000 });

const titleA = "Story A";

// Story A launched in Claude, reported `completed`, its report read on its
// card entry while it reads Working.
async function reportedWorkingEntry(
  page: Page,
  dashboard: DashboardServer,
  origin: StartOrigin,
) {
  const story = await launchedStory(dashboard, origin, queuedIdentity, titleA);
  await story.report();
  await publishOrigin(page, origin);
  await page.goto("/");
  const entry = storyCardSessions(
    parts(page).taken.getByRole("article", { name: titleA, exact: true }),
  );
  await markReportRead(entry);
  await expectSessionReads(entry, workingByCardBorder);
  return { sessionId: story.sessionId, entry };
}

// The session's native state changes and the page reads it again in place.
async function becomesAndReads(
  page: Page,
  dashboard: DashboardServer,
  sessionId: string,
  state: "blocked" | "done-live",
) {
  dashboard.claudeSessionBecomes(sessionId, state);
  await setPageVisibility(page, "hidden");
  await setPageVisibility(page, "visible");
}

// Asks about the Working session in this scope, then follows two readings:
// waiting, with the question still open and the keyboard on Keep open; then
// Ready for review, with the question gone and Mark as done back.
async function questionFollowsReadings(
  page: Page,
  dashboard: DashboardServer,
  sessionId: string,
  entry: Locator,
  scope: Locator,
) {
  await expectAsked(scope, stillWorking);

  await becomesAndReads(page, dashboard, sessionId, "blocked");
  await expect(sessionStateOf(entry)).toHaveText("Needs input");
  await expectQuestion(scope, waitingForInput);

  await becomesAndReads(page, dashboard, sessionId, "done-live");
  await expect(sessionStateOf(entry)).toHaveText("Ready for review");
  await expect(doneQuestion(scope)).toHaveCount(0);
  await expect(markAsDone(scope)).toHaveCount(1);
  await expect(markAsDone(scope)).toBeEnabled();
}

async function expectDone(page: Page, entry: Locator) {
  await expect(entry).toHaveCount(0);
  const doneEntry = await shownDoneSessionEntriesOf(page, titleA);
  await expect(sessionStateOf(doneEntry)).toHaveText("Done");
}

test("on a card, the open question follows the session's reading and goes away once it is complete", async ({
  page,
  dashboard,
  origin,
}) => {
  const { sessionId, entry } = await reportedWorkingEntry(
    page,
    dashboard,
    origin,
  );
  const shortId = shortIdOf(dashboard, sessionId);
  const before = dashboard.claudeStopCalls().length;

  await questionFollowsReadings(page, dashboard, sessionId, entry, entry);
  expect(dashboard.claudeStopCalls()).toHaveLength(before);

  await markDone(entry);

  await expectDone(page, entry);
  expect(dashboard.claudeStopCalls().slice(before)).toEqual([
    expect.objectContaining({ argv: ["stop", shortId] }),
  ]);
});

test("in the terminal, the open question follows the session's reading and goes away once it is complete", async ({
  page,
  dashboard,
  origin,
}) => {
  const { sessionId, entry } = await reportedWorkingEntry(
    page,
    dashboard,
    origin,
  );
  await openCurrentTakenTerminal(entry);
  const panel = terminalPanel(page);
  await expect(terminalScreenParts(panel).rows).toContainText("attached");
  const before = dashboard.claudeStopCalls().length;

  await questionFollowsReadings(page, dashboard, sessionId, entry, panel);
  await expect(terminalScreenParts(panel).rows).toContainText("attached");
  expect(dashboard.claudeStopCalls()).toHaveLength(before);

  await markDone(panel);

  await expect(panel).toHaveCount(0);
  await expectDone(page, entry);
});
