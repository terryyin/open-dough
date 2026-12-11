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
import type { LaunchRecord } from "../../dashboard/src/agentLaunch.ts";
import { recordsOf } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { setPageVisibility } from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  storyCardSessions,
  parts,
  expectSessionReads,
  workingByCardBorder,
  sessionStateOf,
  sessionNamedBy,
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
  otherQueuedIdentity,
  queuedIdentity,
} from "../../dashboard/test-support/support/startOrigin.ts";
import {
  publishOrigin,
  test,
} from "../../dashboard/test-support/support/startOriginTest.ts";
import { markReportRead } from "../../dashboard/test-support/support/sessionMessagePart.ts";
import { openCurrentTakenTerminal } from "../../dashboard/test-support/currentTakenTerminal.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";

test.use({ projectFolders: ["open-dough"], launchTimeoutMs: 30_000 });

const titleA = "Story A";
const titleB = "Story B";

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

async function expectDone(
  page: Page,
  entry: Locator,
  title: string,
  sessionId: string,
) {
  await expect(entry).toHaveCount(0);
  const doneEntry = await shownDoneSessionEntriesOf(page, title);
  await expect(doneEntry).toHaveCount(1);
  await expect(sessionStateOf(doneEntry)).toHaveText("Done");
  expect(await sessionNamedBy(doneEntry)).toBe(sessionId);
}

test("on a card and in the terminal, each open question follows its session's reading and goes away once it is complete", async ({
  page,
  dashboard,
  origin,
}) => {
  const { storyA, storyB } =
    await test.step("Given two launched stories", async () => ({
      storyA: await launchedStory(dashboard, origin, queuedIdentity, titleA),
      storyB: await launchedStory(
        dashboard,
        origin,
        otherQueuedIdentity,
        titleB,
      ),
    }));
  await test.step("And both report their work complete", async () => {
    await storyA.report();
    await storyB.report();
  });
  const { entryA, entryB } =
    await test.step("When the developer opens the board", async () => {
      await publishOrigin(page, origin);
      await page.goto("/");
      return {
        entryA: storyCardSessions(storyCard(parts(page).taken, titleA)),
        entryB: storyCardSessions(storyCard(parts(page).taken, titleB)),
      };
    });
  await test.step("And reads the reports on both working cards", async () => {
    await markReportRead(entryA);
    await markReportRead(entryB);
  });
  await test.step("Then each card shows its own working session", async () => {
    await expectSessionReads(entryA, workingByCardBorder);
    await expectSessionReads(entryB, workingByCardBorder);
  });
  const { shortIdA, shortIdB, before } =
    await test.step("Given the native sessions before either Done mark", () => ({
      shortIdA: shortIdOf(dashboard, storyA.sessionId),
      shortIdB: shortIdOf(dashboard, storyB.sessionId),
      before: dashboard.claudeStopCalls().length,
    }));

  await test.step("Then Story A's card question follows its live readings", async () => {
    await questionFollowsReadings(
      page,
      dashboard,
      storyA.sessionId,
      entryA,
      entryA,
    );
    expect(dashboard.claudeStopCalls()).toHaveLength(before);
  });
  await test.step("When the developer marks Story A's ready session done", async () => {
    await markDone(entryA);
  });
  await test.step("Then only its session is marked done and stopped", async () => {
    await expectDone(page, entryA, titleA, storyA.sessionId);
    expect(dashboard.claudeStopCalls().slice(before)).toEqual([
      expect.objectContaining({ argv: ["stop", shortIdA] }),
    ]);
  });

  const panel =
    await test.step("When the developer opens Story B's terminal", async () => {
      await openCurrentTakenTerminal(entryB);
      return terminalPanel(page);
    });
  await test.step("Then its terminal is attached", async () => {
    await expect(terminalScreenParts(panel).rows).toContainText("attached");
    expect(
      dashboard.claudeAttaches().filter(({ id }) => id === shortIdB),
    ).toHaveLength(1);
  });
  await test.step("Then the terminal question follows its live readings", async () => {
    await questionFollowsReadings(
      page,
      dashboard,
      storyB.sessionId,
      entryB,
      panel,
    );
    await expect(terminalScreenParts(panel).rows).toContainText("attached");
    expect(
      dashboard.claudeAttaches().filter(({ id }) => id === shortIdB),
    ).toHaveLength(1);
  });
  await test.step("And its session has not been stopped", () => {
    expect(dashboard.claudeStopCalls()).toHaveLength(before + 1);
  });
  await test.step("When the developer marks Story B's ready session done", async () => {
    await markDone(panel);
  });
  await test.step("Then that terminal closes with no reattachment", async () => {
    await expect(panel).toHaveCount(0);
    expect(
      dashboard.claudeAttaches().filter(({ id }) => id === shortIdB),
    ).toHaveLength(1);
  });
  await test.step("And Story B's own session is marked done and stopped", async () => {
    await expectDone(page, entryB, titleB, storyB.sessionId);
    expect(dashboard.claudeStopCalls().slice(before + 1)).toEqual([
      expect.objectContaining({ argv: ["stop", shortIdB] }),
    ]);
  });
  await test.step("And both original records remain, marked done once", async () => {
    const records = (await recordsOf(
      dashboard,
      "open-dough",
    )) as LaunchRecord[];
    expect(records.map(({ session }) => session.sessionId).sort()).toEqual(
      [storyA.sessionId, storyB.sessionId].sort(),
    );
    expect(records.every(({ doneAt }) => doneAt !== undefined)).toBe(true);
  });
});
