// A Cursor client that leaves before the first prompt is accepted.
// An exit Cursor printed is recorded as ended, and Continue adds no
// session. A client that is gone without that ending is replaced.
import { describe, expect, test } from "vitest";
import { launch } from "../../test-support/agentLaunchBoundary.ts";
import { readCursorRunnerSessions } from "../../server/hosts/cursor/runnerClient.ts";
import { installFakeCursor } from "../../test-support/support/fakeCursor.ts";
import {
  enteredInstruction,
  instructedCursorRequest,
  keptCursor,
  expectKeptCursorInstruction,
  withInstructedCursor,
} from "../../test-support/support/keptCursorTurn.ts";
import { processRunning } from "../../test-support/support/processGroup.ts";

const instruction = "hold this launch";

describe(`Cursor client exit`, () => {
  test("a client that exits before the prompt is accepted shows Cursor's text and Continue adds no session", async () => {
    const printed = "Error: No prompt provided for print mode\r\n";
    const cursor = installFakeCursor({
      screen: "exit",
      exitText: printed,
    });
    const story = "start this session";
    await withInstructedCursor(
      { mode: "boundary" },
      cursor,
      story,
      async (server, launched) => {
        const ended = `Error: No prompt provided for print mode\nThe session ended.`;
        expect(JSON.parse(launched.body)).toEqual({
          kind: "uncertain",
          reason: "unconfirmed",
          explanation: ended,
        });
        const recorded = keptCursor(server.home);
        expect(recorded.firstInput).toMatchObject({
          state: "uncertain",
          explanation: ended,
        });
        const sessionId = recorded.session.sessionId;
        expect(cursor.calls().map((call) => call.args)).toEqual([
          ["create-chat"],
        ]);
        expect(cursor.attaches()).toHaveLength(1);
        expect(cursor.attaches()[0]).toMatchObject({
          stdinTTY: true,
          stdoutTTY: true,
          sessionId,
        });
        expect(processRunning(cursor.attaches()[0]?.pid ?? 0)).toBe(false);

        const again = await launch(server, instructedCursorRequest(story));
        expect(JSON.parse(again.body)).toEqual({
          kind: "uncertain",
          reason: "unconfirmed",
          explanation: ended,
        });
        expect(cursor.calls().map((call) => call.args)).toEqual([
          ["create-chat"],
        ]);
        expect(keptCursor(server.home).session.sessionId).toBe(sessionId);
        expect(cursor.attaches()).toHaveLength(1);
      },
    );
  }, 60_000);

  test("the client exiting does not accept the instruction, and the next launch submits it in a new conversation", async () => {
    const cursor = installFakeCursor({ screen: "trust" });
    const replacementId = "b1c2d3e4-f5a6-4789-abcd-ef0123456789";
    await withInstructedCursor(
      { mode: "boundary" },
      cursor,
      instruction,
      async (server) => {
        const pid = cursor.attaches()[0]?.pid ?? 0;
        process.kill(pid, "SIGKILL");
        await expect
          .poll(() => processRunning(pid), { timeout: 5_000 })
          .toBe(false);
        await expect
          .poll(() => readCursorRunnerSessions(server.home))
          .toEqual({
            kind: "running",
            sessions: [],
          });
        expect(keptCursor(server.home).firstInput?.state).toBe("uncertain");
        expect(enteredInstruction(cursor, pid)).not.toContain(instruction);

        cursor.setAttachMode("follow-up");
        cursor.queueCreateChatId(replacementId);
        const again = await launch(
          server,
          instructedCursorRequest(instruction),
        );
        expect(JSON.parse(again.body)).toMatchObject({
          kind: "launched",
          record: {
            session: { sessionId: replacementId },
            firstInput: { state: "confirmed" },
          },
        });
        expect(cursor.calls().map((call) => call.args)).toEqual([
          ["create-chat"],
          ["create-chat"],
        ]);
        const resumed = cursor.attaches().at(-1);
        expect(resumed?.sessionId).toBe(replacementId);
        expect(enteredInstruction(cursor, resumed?.pid ?? 0)).toBe(
          expectKeptCursorInstruction(server, instruction),
        );
        expect(keptCursor(server.home).session.sessionId).toBe(replacementId);
        expect(keptCursor(server.home).firstInput).toMatchObject({
          state: "confirmed",
        });
      },
    );
  }, 60_000);
});
