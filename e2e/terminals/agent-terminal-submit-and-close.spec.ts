// Command+Enter sends no input on a working session. On a focused ready
// terminal, it submits one Enter and closes as Close once activity leaves
// ready. An attachment ending before leave-ready keeps the terminal open.
// Panel focus and repeats are proved by
// dashboard/frontend-tests/terminals/terminal-submit-and-close.spec.ts. The
// synthetic `claude` is ./fixtures/fake-claude.

import { composeSession } from "../../dashboard/test-support/agentTerminalBoundary.ts";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { recordsOf } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  notRefinedStory,
  publishStoryColumnsJourney,
  readyIdentity,
  readyStory,
  takenStory,
  type StoryColumnsJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import { watchCommandShortcut } from "../../dashboard/test-support/pageShortcutsPage.ts";
import { processRunning } from "../../dashboard/test-support/support/processGroup.ts";
import {
  openStoryColumnsBoard,
  type ListedSession,
  type StoryColumnsBoard,
} from "../../dashboard/test-support/storyColumnsBoard.ts";
import {
  confirmationUnavailable,
  submitAndCloseEnter,
} from "../../dashboard/src/submitAndCloseTerminal.ts";
import { terminalScreen } from "../../dashboard/test-support/terminalScreen.ts";
import { noteTerminalTraffic } from "../../dashboard/test-support/touchTerminalPage.ts";

test.use({ projectFolders: ["open-dough"] });

const submitAndCloseKey = "Meta+Enter";
const queued = {
  taken: [],
  backlog: [takenStory, readyStory, notRefinedStory],
};

type Terminal = ReturnType<typeof terminalScreen>;
type Scene = {
  board: StoryColumnsBoard;
  session: ListedSession;
  terminal: Terminal;
  sent: string[];
  submitKeyTaken: () => Promise<boolean[] | undefined>;
  sentBefore: number;
};

let columnsJourney: StoryColumnsJourney;
let scene: Scene;

test.describe("Command+Enter submit and close", () => {
  test.beforeAll(async () => {
    columnsJourney = await publishStoryColumnsJourney();
  });
  test.afterAll(() =>
    (columnsJourney as StoryColumnsJourney | undefined)?.cleanup(),
  );

  test("ready Command+Enter submits one line and closes after leave-ready; disconnect without leave-ready keeps confirmation unavailable", async ({
    page,
    dashboard,
  }) => {
    await test.step("Given the ready story has an existing Execution session", async () => {
      const { sessionId } = await composeSession(dashboard, "open-dough", {
        identity: readyIdentity,
        title: readyStory,
      });
      const board = await openStoryColumnsBoard(page, columnsJourney);
      scene = {
        board,
        session: board.listedSession(readyStory, sessionId),
        terminal: undefined as unknown as Terminal,
        sent: noteTerminalTraffic(page).sent,
        submitKeyTaken: () => Promise.resolve(undefined),
        sentBefore: 0,
      };
    });

    await test.step("And the board shows the queued stories", async () => {
      await scene.board.showsStories(queued);
      await scene.board.settled();
    });

    await test.step("Given that session's terminal shows its attachment", async () => {
      scene.terminal = await scene.session.openTerminal();
      await scene.terminal.expectText(
        `attached ${scene.session.id.slice(0, 8)}`,
      );
    });

    await test.step("Given the session is working and the terminal input is focused", async () => {
      dashboard.claudeSessionBecomes(scene.session.id, "working");
      await scene.session.reads("Working");
      await scene.terminal.focusInput();
    });

    await test.step("When the developer presses Command+Enter", async () => {
      scene.sentBefore = scene.sent.length;
      await scene.terminal.pressKey(submitAndCloseKey);
    });

    await test.step("Then the shortcut sends nothing and the terminal stays open", async () => {
      expect(scene.sent.slice(scene.sentBefore)).toEqual([]);
      await scene.terminal.expectShown();
    });

    await test.step("Given the session is ready for review and the input is focused", async () => {
      dashboard.claudeSessionBecomes(scene.session.id, "done-live");
      await scene.session.reads("Ready for review");
      await scene.terminal.focusInput();
    });

    await test.step("And the session is listed working by the time its Enter is confirmed", () => {
      dashboard.claudeSessionBecomes(scene.session.id, "working");
    });

    await test.step("And Command+Enter is watched", async () => {
      scene.submitKeyTaken = await watchCommandShortcut(
        page,
        submitAndCloseKey,
      );
    });

    await test.step("When the developer types follow up and presses Command+Enter", async () => {
      await scene.terminal.insertText("follow up");
      scene.sentBefore = scene.sent.length;
      await scene.terminal.pressKey(submitAndCloseKey);
    });

    await test.step("Then the session receives that one Enter and line", async () => {
      await expect
        .poll(() => scene.session.attaches(dashboard)[0]?.lines)
        .toEqual(["follow up"]);
      expect(scene.sent.slice(scene.sentBefore)).toEqual([submitAndCloseEnter]);
      expect(await scene.submitKeyTaken()).toContain(true);
    });

    await test.step("And the terminal closes as Close", async () => {
      await scene.terminal.expectClosed();
      await scene.board.expectBannerShown();
      await scene.session.expectOpenerFocused();
    });

    await test.step("And the attach has ended", async () => {
      await expect
        .poll(() =>
          scene.session
            .attaches(dashboard)
            .every(
              (attached) =>
                attached.endedBy !== undefined && !processRunning(attached.pid),
            ),
        )
        .toBe(true);
    });

    await test.step("And the session stays available and is not marked done", async () => {
      const record = (await recordsOf(dashboard, "open-dough")).find(
        (kept) =>
          (kept as { session: { sessionId: string } }).session.sessionId ===
          scene.session.id,
      ) as { doneAt?: string } | undefined;
      expect(record).toMatchObject({ sessionState: { kind: "available" } });
      expect(record?.doneAt).toBeUndefined();
    });

    await test.step("Given the terminal is open again on the same session", async () => {
      scene.terminal = await scene.session.openTerminal();
      await scene.terminal.expectText(
        `attached ${scene.session.id.slice(0, 8)}`,
      );
    });

    await test.step("And the session is ready for review with the input focused", async () => {
      dashboard.claudeSessionBecomes(scene.session.id, "done-live");
      await scene.session.reads("Ready for review");
      await scene.terminal.focusInput();
    });

    await test.step("When the developer types retry later and presses Command+Enter", async () => {
      await scene.terminal.insertText("retry later");
      await scene.terminal.pressKey(submitAndCloseKey);
    });

    await test.step("And that line has reached the session", async () => {
      await expect
        .poll(() =>
          scene.session
            .attaches(dashboard)
            .at(-1)
            ?.lines.includes("retry later"),
        )
        .toBe(true);
    });

    await test.step("When the attach ends before the session leaves ready", () => {
      const live = scene.session.attaches(dashboard).at(-1);
      if (live === undefined) {
        throw new Error("expected a live attach");
      }
      process.kill(live.pid);
    });

    await test.step("Then the terminal stays open and confirmation is unavailable", async () => {
      await scene.terminal.expectStatus(confirmationUnavailable);
      await scene.terminal.expectShown();
      await scene.terminal.expectStatus("The terminal ended");
    });
  });
});
