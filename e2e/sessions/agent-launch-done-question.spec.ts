// Mark as done on a card's session asks first, in place, unless the session's
// intended work is complete: its latest report is `completed` and it reads
// neither working nor waiting for input. The question names the most
// pressing situation (still working; waiting for your input; reported
// unfinished work; not reported complete, with its reading), starts on Keep
// open, and is a group labelled by its words. Keep open or Escape leaves the
// session, its record and its report's read state as they were and puts the
// keyboard back on Mark as done; the question's Mark as done marks the session
// done as the one-click mark does. The terminal's own Mark as done on a
// reported session is ./agent-terminal-done-report.spec.ts. Real start, launch, installed reporting
// command, store and page; only the synthetic `claude` and GitHub are fakes.

import { claudeSessionNameOf } from "../../dashboard/test-support/nativeSessionName.ts";
import type { Locator, Page } from "@playwright/test";
import type { LaunchRecord } from "../../dashboard/src/agentLaunch.ts";
import { recordsOf } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  storyCardSessions,
  parts,
  expectSessionReads,
  workingByCardBorder,
  sessionStateOf,
  sessionUnreadReportOf,
  shownDoneSessionEntriesOf,
} from "../../dashboard/test-support/dashboardPage.ts";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";
import {
  doneQuestion,
  expectAsked,
  keepOpen,
  markAsDone,
  markDone,
  stillWorking,
  waitingForInput,
} from "../../dashboard/test-support/support/markDone.ts";
import {
  doneNameOf,
  launchedStory,
  shortIdOf,
} from "../../dashboard/test-support/support/reportedLaunch.ts";
import {
  otherQueuedIdentity,
  queuedIdentity,
  type StartOrigin,
} from "../../dashboard/test-support/support/startOrigin.ts";
import {
  publishOrigin,
  test,
} from "../../dashboard/test-support/support/startOriginTest.ts";
import { markReportRead } from "../../dashboard/test-support/support/sessionMessagePart.ts";
import {
  openUntilRead,
  reloadUntilRead,
} from "../../dashboard/test-support/pageRequestNotes.ts";

// A session waiting for input is not renamed; that wait is kept short.
test.use({
  projectFolders: ["open-dough"],
  launchTimeoutMs: 30_000,
  extraEnv: { DOUGH_DONE_RENAME_WAIT_MS: "2000" },
});

const titleA = "Story A";
const titleB = "Story B";

// Story A and Story B, each launched in its own Claude session.
async function launchedStories(
  dashboard: DashboardServer,
  origin: StartOrigin,
) {
  return {
    storyA: await launchedStory(dashboard, origin, queuedIdentity, titleA),
    storyB: await launchedStory(dashboard, origin, otherQueuedIdentity, titleB),
  };
}

async function openPage(page: Page, origin: StartOrigin) {
  await publishOrigin(page, origin);
  await openUntilRead(page);
  const entryOf = (title: string) =>
    storyCardSessions(
      parts(page).taken.getByRole("article", { name: title, exact: true }),
    );
  return { entryOf };
}

const recordOf = async (dashboard: DashboardServer, sessionId: string) =>
  ((await recordsOf(dashboard, "open-dough")) as LaunchRecord[]).find(
    (record) => record.session.sessionId === sessionId,
  );

// Expects the question with these words, then answers it by Keep open, or by
// Escape: the question goes, Mark as done is back with the keyboard on it,
// and the session is still listed on its card with the reading it had; no
// session is stopped and no record is marked done.
async function expectAskedThenKept(
  dashboard: DashboardServer,
  entry: Locator,
  statement: string,
  answer: "Keep open" | "Escape" = "Keep open",
) {
  // A working entry names no state; its card's border says Working.
  const reading = await sessionStateOf(entry).allTextContents();
  const stopsBefore = dashboard.claudeStopCalls().length;
  const question = await expectAsked(entry, statement);
  if (answer === "Escape") await entry.page().keyboard.press("Escape");
  else await keepOpen(question).click();
  await expect(doneQuestion(entry)).toHaveCount(0);
  await expect(markAsDone(entry)).toBeFocused();
  await expect(entry).toHaveCount(1);
  await expect(sessionStateOf(entry)).toHaveText(reading);
  expect(dashboard.claudeStopCalls()).toHaveLength(stopsBefore);
  const records = (await recordsOf(dashboard, "open-dough")) as LaunchRecord[];
  expect(records.filter((record) => record.doneAt !== undefined)).toEqual([]);
}

test("a session not reported complete asks first with its situation; Keep open and Escape leave it, and confirming marks it done", async ({
  page,
  dashboard,
  origin,
}) => {
  // A green CI run used 27s of the 30s default, and the failing run reached
  // the first Mark as done only as that limit expired.
  test.setTimeout(60_000);
  const { storyA, storyB } = await launchedStories(dashboard, origin);
  const { entryOf } = await openPage(page, origin);
  const entryA = entryOf(titleA);
  const entryB = entryOf(titleB);
  const before = dashboard.claudeStopCalls().length;

  await test.step("(b) Working, no report: asks that it is still working; Keep open leaves it running", async () => {
    await expectSessionReads(entryA, workingByCardBorder);
    await expectAskedThenKept(dashboard, entryA, stillWorking);
  });

  await test.step("(h) Escape on the open question answers Keep open", async () => {
    await expectAskedThenKept(dashboard, entryA, stillWorking, "Escape");
  });

  await test.step("(e) Ready for review, never reported: asks that it has not reported its work complete, with its reading", async () => {
    dashboard.claudeSessionBecomes(storyA.sessionId, "done-live");
    await reloadUntilRead(page);
    await expect(sessionStateOf(entryA)).toHaveText("Ready for review");
    await expectAskedThenKept(
      dashboard,
      entryA,
      "This session has not reported its work complete. It reads Ready for review.",
    );
  });

  await test.step("(g) Session unavailable, never reported: asks with that reading", async () => {
    dashboard.claudeSessionBecomes(storyB.sessionId, "forgotten");
    await reloadUntilRead(page);
    await expect(sessionStateOf(entryB)).toHaveText("Session unavailable");
    await expectAskedThenKept(
      dashboard,
      entryB,
      "This session has not reported its work complete. It reads Session unavailable.",
    );
  });

  await test.step("(d) Needs input: asks that it is waiting for your input; confirming stops it as Mark as done does, without typing a rename into its prompt", async () => {
    dashboard.claudeSessionBecomes(storyA.sessionId, "blocked");
    await reloadUntilRead(page);
    await expect(sessionStateOf(entryA)).toHaveText("Needs input");
    const doneName = doneNameOf(dashboard, storyA.sessionId);
    const shortId = shortIdOf(dashboard, storyA.sessionId);
    const attachesBefore = dashboard.claudeAttaches().length;
    const question = await expectAsked(entryA, waitingForInput);
    await markDone(question);

    await expect(entryA).toHaveCount(0);
    const doneA = await shownDoneSessionEntriesOf(page, titleA);
    await expect(sessionStateOf(doneA)).toHaveText("Done");
    await expect(doneA).toContainText(
      "Claude Code rename failed: The session was still working when the wait ended.",
    );
    expect(claudeSessionNameOf(dashboard, storyA.sessionId)).not.toBe(doneName);
    expect(dashboard.claudeAttaches().slice(attachesBefore)).toEqual([]);
    expect(dashboard.claudeStopCalls().slice(before)).toEqual([
      expect.objectContaining({ argv: ["stop", shortId] }),
    ]);
    const done = await recordOf(dashboard, storyA.sessionId);
    expect(done?.doneAt).toBeDefined();
  });
});

test("a completed report marks done at once only while the session neither works nor waits; an unfinished report asks and Keep open leaves it read", async ({
  page,
  dashboard,
  origin,
}) => {
  const { storyA, storyB } = await launchedStories(dashboard, origin);
  await storyA.report();
  await storyB.report({ outcome: "unfinished" });
  dashboard.claudeSessionBecomes(storyB.sessionId, "done-live");
  const { entryOf } = await openPage(page, origin);
  const entryA = entryOf(titleA);
  const entryB = entryOf(titleB);
  const before = dashboard.claudeStopCalls().length;

  await test.step("(c) reported completed, read, then Working: asks that it is still working", async () => {
    await markReportRead(entryA);
    await expectSessionReads(entryA, workingByCardBorder);
    await expectAskedThenKept(dashboard, entryA, stillWorking);
  });

  await test.step("(f) reported unfinished, read, Ready for review: asks that it reported unfinished work; Keep open leaves the report read", async () => {
    await expect(sessionUnreadReportOf(entryB)).toHaveText(
      "Unread report: Unfinished work",
    );
    await markReportRead(entryB);
    await expect(sessionStateOf(entryB)).toHaveText("Ready for review");
    await expectAskedThenKept(
      dashboard,
      entryB,
      "This session reported unfinished work.",
    );
    await expect(sessionUnreadReportOf(entryB)).toHaveCount(0);
    const record = await recordOf(dashboard, storyB.sessionId);
    expect(record?.reportRead).toBe(record?.completion?.receipt);
  });

  await test.step("(a) reported completed with a reminder, read, Ready for review: one click marks it done", async () => {
    dashboard.claudeSessionBecomes(storyA.sessionId, "done-live");
    await reloadUntilRead(page);
    await expect(sessionStateOf(entryA)).toHaveText("Ready for review");
    const shortId = shortIdOf(dashboard, storyA.sessionId);

    await markDone(entryA);

    await expect(entryA).toHaveCount(0);
    const doneA = await shownDoneSessionEntriesOf(page, titleA);
    await expect(sessionStateOf(doneA)).toHaveText("Done");
    expect(dashboard.claudeStopCalls().slice(before)).toEqual([
      expect.objectContaining({ argv: ["stop", shortId] }),
    ]);
  });
});
