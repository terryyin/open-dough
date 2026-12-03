import type { Page } from "@playwright/test";
import {
  composeSession,
  type TerminalServer,
} from "../../dashboard/test-support/agentTerminalBoundary.ts";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  notRefinedStory,
  publishStoryColumnsJourney,
  readyIdentity,
  readyStory,
  type StoryColumnsJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import {
  keyboardWithin,
  watchCommandShortcut,
} from "../../dashboard/test-support/pageShortcutsPage.ts";
import { holdSessionReads } from "../../dashboard/test-support/sessionStatePace.ts";
import { openStoryColumnsBoard } from "../../dashboard/test-support/storyColumnsBoard.ts";
import { noteTerminalTraffic } from "../../dashboard/test-support/touchTerminalPage.ts";

test.use({ projectFolders: ["open-dough"] });

const submitShortcut = "Meta+Enter";
let journey: StoryColumnsJourney;
let releaseSessionRead: (() => void) | undefined;
test.beforeAll(async () => {
  journey = await publishStoryColumnsJourney();
});
test.afterEach(() => {
  releaseSessionRead?.();
  releaseSessionRead = undefined;
});
test.afterAll(() => (journey as StoryColumnsJourney | undefined)?.cleanup());

async function openReadyTerminal(page: Page, dashboard: TerminalServer) {
  const { sessionId, shortId } = await composeSession(dashboard, "open-dough", {
    identity: readyIdentity,
    title: readyStory,
  });
  dashboard.claudeSessionBecomes(sessionId, "done-live");
  const board = await openStoryColumnsBoard(page, journey);
  const session = await board
    .listedSession(readyStory, sessionId)
    .reads("Ready for review");
  const { sent } = noteTerminalTraffic(page);
  const terminal = await session.openTerminal();
  await terminal.expectText(`attached ${shortId}`);
  return { board, session, terminal, sent };
}

test("Command+Enter from Session actions submits once and closes after confirmation", async ({
  page,
  dashboard,
}) => {
  const { session, terminal, sent } =
    await test.step("Given the terminal is attached to a session ready for review", () =>
      openReadyTerminal(page, dashboard));

  await test.step("And the developer has typed a follow-up", async () => {
    await terminal.writeInput("follow up from session actions");
  });

  await test.step("When the developer moves focus to Session actions with Alt+F10", async () => {
    await terminal.focusActions();
    await terminal.expectActionsFocused();
  });

  const releaseReread =
    await test.step("And the session has yet to report working", async () => {
      const { answer } = await holdSessionReads(page);
      releaseSessionRead = answer;
      return answer;
    });

  const sentBefore =
    await test.step("And the developer presses Command+Enter", async () => {
      const sentBefore = sent.length;
      await terminal.pressKey(submitShortcut);
      return sentBefore;
    });

  await test.step("Then the session receives the prompt and the terminal stays open", async () => {
    await expect
      .poll(() => session.attaches(dashboard)[0]?.lines)
      .toEqual(["follow up from session actions"]);
    await terminal.expectShown();
  });

  await test.step("When the session confirms it is working", () => {
    dashboard.claudeSessionBecomes(session.id, "working");
    releaseReread();
  });

  await test.step("Then the terminal closes and returns focus to its opener", async () => {
    await terminal.expectClosed();
    await session.expectOpenerFocused();
  });

  await test.step("And only one Enter reached the attachment", () => {
    expect(sent.slice(sentBefore)).toEqual(["\r"]);
  });
});

test("Command+Enter on the Board opener stays available to the Board", async ({
  page,
  dashboard,
}) => {
  const { session, terminal, sent } =
    await test.step("Given the terminal is attached to a session ready for review", () =>
      openReadyTerminal(page, dashboard));

  const shortcutWasTaken = await test.step("And Command+Enter is watched", () =>
    watchCommandShortcut(page, submitShortcut));

  await test.step("When the developer focuses the terminal opener on the Board", async () => {
    await session.focusOpener();
    await session.expectOpenerFocused();
  });

  const sentBefore = await test.step("And presses Command+Enter", async () => {
    const sentBefore = sent.length;
    await terminal.pressKey(submitShortcut);
    return sentBefore;
  });

  await test.step("Then the chord is available to the Board and no Enter reaches the open terminal", async () => {
    expect(await shortcutWasTaken()).toEqual([false]);
    await terminal.expectShown();
    expect(sent.slice(sentBefore)).toEqual([]);
  });
});

test("Command+Enter in a launch dialog stays available to the dialog", async ({
  page,
  dashboard,
}) => {
  const { board, terminal, sent } =
    await test.step("Given the terminal is attached to a session ready for review", () =>
      openReadyTerminal(page, dashboard));

  const shortcutWasTaken = await test.step("And Command+Enter is watched", () =>
    watchCommandShortcut(page, submitShortcut));

  await test.step("When the developer opens a launch dialog for another story", async () => {
    const dialog = await board.openStartDialog(notRefinedStory, "Execution");
    await expect.poll(() => keyboardWithin(dialog.dialog)).toBe(true);
  });

  const sentBefore = await test.step("And presses Command+Enter", async () => {
    const sentBefore = sent.length;
    await terminal.pressKey(submitShortcut);
    return sentBefore;
  });

  await test.step("Then the chord is available to the dialog and no Enter reaches the open terminal", async () => {
    expect(await shortcutWasTaken()).toEqual([false]);
    await terminal.expectShown();
    expect(sent.slice(sentBefore)).toEqual([]);
  });
});
