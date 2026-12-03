import { composeSession } from "../../dashboard/test-support/agentTerminalBoundary.ts";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  publishStoryColumnsJourney,
  readyIdentity,
  readyStory,
  type StoryColumnsJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import { holdSessionReads } from "../../dashboard/test-support/sessionStatePace.ts";
import {
  expectCovering,
  resizeUntilArranged,
} from "../../dashboard/test-support/sidePanelFrame.ts";
import { openStoryColumnsBoard } from "../../dashboard/test-support/storyColumnsBoard.ts";
import { noteTerminalTraffic } from "../../dashboard/test-support/touchTerminalPage.ts";

test.use({ projectFolders: ["open-dough"] });

const readyStoryWork = { identity: readyIdentity, title: readyStory };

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

test("the keyboard action submits once and waits for the session to leave ready", async ({
  page,
  dashboard,
}) => {
  const { sessionId, shortId } =
    await test.step("Given the story has a session ready for review", async () => {
      const recorded = await composeSession(
        dashboard,
        "open-dough",
        readyStoryWork,
      );
      dashboard.claudeSessionBecomes(recorded.sessionId, "done-live");
      return recorded;
    });

  const session =
    await test.step("And the Board shows the session is ready for review", async () => {
      const board = await openStoryColumnsBoard(page, journey);
      return board
        .listedSession(readyStory, sessionId)
        .reads("Ready for review");
    });

  const { terminal, sent } =
    await test.step("And the terminal is attached", async () => {
      const { sent } = noteTerminalTraffic(page);
      const terminal = await session.openTerminal();
      return {
        terminal: await terminal.expectText(`attached ${shortId}`),
        sent,
      };
    });

  await test.step("And the developer has typed follow up", async () => {
    await terminal.writeInput("follow up");
  });

  const releaseReread =
    await test.step("And confirmation reads are held", async () => {
      const { answer } = await holdSessionReads(page);
      releaseSessionRead = answer;
      return answer;
    });

  const sentBefore =
    await test.step("When the developer activates Submit and close with the keyboard", async () => {
      const sentBefore = sent.length;
      await terminal.submitAndClose({ using: "keyboard" });
      return sentBefore;
    });

  await test.step("Then the session receives follow up and the terminal stays open", async () => {
    await expect
      .poll(() => session.attaches(dashboard)[0]?.lines)
      .toEqual(["follow up"]);
    await terminal.expectShown();
  });

  await test.step("When the developer activates Submit and close again", async () => {
    await terminal.submitAndClose({ using: "keyboard" });
  });

  await test.step("And the session is observed working", () => {
    dashboard.claudeSessionBecomes(sessionId, "working");
    releaseReread();
  });

  await test.step("Then the terminal closes and restores focus to its opener", async () => {
    await terminal.expectClosed();
    await session.expectOpenerFocused();
  });

  await test.step("And only one Enter and one line were sent", () => {
    expect(sent.slice(sentBefore)).toEqual(["\r"]);
    expect(session.attaches(dashboard)[0]?.lines).toEqual(["follow up"]);
  });
});

test("the action is reachable in a narrow panel and keeps the terminal open without confirmation", async ({
  page,
  dashboard,
}) => {
  const { sessionId, shortId } =
    await test.step("Given the story has a working session", async () => {
      const recorded = await composeSession(
        dashboard,
        "open-dough",
        readyStoryWork,
      );
      dashboard.claudeSessionBecomes(recorded.sessionId, "working");
      return recorded;
    });

  const session =
    await test.step("And the Board shows that session", async () => {
      const board = await openStoryColumnsBoard(page, journey);
      return board.listedSession(readyStory, sessionId);
    });

  const { terminal, sent } =
    await test.step("And the terminal is attached", async () => {
      const { sent } = noteTerminalTraffic(page);
      const terminal = await session.openTerminal();
      return {
        terminal: await terminal.expectText(`attached ${shortId}`),
        sent,
      };
    });

  const sentBefore =
    await test.step("And the developer has typed retry later", async () => {
      await terminal.writeInput("retry later");
      return sent.length;
    });

  await test.step("When the developer clicks Submit and close while the session is working", async () => {
    await terminal.submitAndClose({ using: "pointer" });
  });

  await test.step("Then the terminal stays open and sends no Enter", async () => {
    await terminal.expectShown();
    expect(sent.slice(sentBefore)).toEqual([]);
  });

  await test.step("Given the session is now ready for review", async () => {
    dashboard.claudeSessionBecomes(sessionId, "done-live");
    await session.reads("Ready for review");
  });

  await test.step("And the terminal covers the narrow Dashboard", async () => {
    await resizeUntilArranged(terminal.panel, { width: 360, height: 700 });
    await expectCovering(terminal.panel);
  });

  await test.step("When the developer clicks Submit and close in the narrow terminal", async () => {
    await terminal.submitAndClose({ using: "pointer" });
  });

  await test.step("Then the session receives retry later and one Enter", async () => {
    await expect
      .poll(() => session.attaches(dashboard)[0]?.lines)
      .toEqual(["retry later"]);
    expect(sent.slice(sentBefore)).toEqual(["\r"]);
  });

  await test.step("When the attachment ends before the session leaves ready", () => {
    const attachment = session.attaches(dashboard)[0];
    if (attachment === undefined)
      throw new Error("Expected the live attachment");
    process.kill(attachment.pid);
  });

  await test.step("Then the terminal stays open and reports confirmation is unavailable", async () => {
    await terminal.expectStatus("The terminal ended");
    await terminal.expectStatus("Confirmation is unavailable");
    await terminal.expectShown();
  });

  await test.step("When the developer clicks Submit and close without an attachment", async () => {
    await terminal.submitAndClose({ using: "pointer" });
  });

  await test.step("Then the terminal stays open without sending another line or Enter", async () => {
    await terminal.expectShown();
    expect(sent.slice(sentBefore)).toEqual(["\r"]);
    expect(session.attaches(dashboard)[0]?.lines).toEqual(["retry later"]);
  });
});
