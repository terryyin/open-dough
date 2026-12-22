// When Cursor's keep wait is still open at the shared launch bound, Start
// answers uncertain/timed-out for unconfirmed instruction delivery and leaves
// the client kept. Each case ends the launch wait once its kept state is
// observed. Ordinary ready settlement is covered in
// agent-terminal-cursor-launch.spec.ts.
import { describe, expect, test } from "vitest";
import { instructionDeliveryTimedOutExplanation } from "../../server/hosts/cursor/instructionDelivery.ts";
import { cursorInitialPromptArgs } from "../../server/hosts/cursor/command.ts";
import { launchWaitMs } from "../../test-support/support/launchWait.ts";
import { installFakeCursor } from "../../test-support/support/fakeCursor.ts";
import {
  enteredInstruction,
  heldOnWorkspaceTrust,
  keptCursor,
  expectKeptCursorInstruction,
  withInstructedCursor,
} from "../../test-support/support/keptCursorTurn.ts";
import { processRunning } from "../../test-support/support/processGroup.ts";
import type { CursorSession } from "../../src/launchRecord.ts";
import type { RawResponse } from "../../test-support/support/rawHttp.ts";
import { openCursorTerminal } from "../../test-support/support/cursorTerminal.ts";
import { shows } from "../../test-support/agentTerminalBoundary.ts";

const instruction = "hold this launch";

function instructionDeliveryTimedOut(session: CursorSession) {
  return {
    kind: "uncertain",
    reason: "timed-out",
    explanation: instructionDeliveryTimedOutExplanation(session),
  };
}

function expectInstructionDeliveryTimedOut(
  launched: RawResponse,
  session: CursorSession,
) {
  const body = JSON.parse(launched.body) as { explanation?: string };
  expect(body.explanation).toContain(
    "GraphBuild did not show it took the instruction in time.",
  );
  expect(body).toEqual(instructionDeliveryTimedOut(session));
}

describe(`Cursor launch wait`, () => {
  test("the launch wait abort leaves the client running and a later ready screen accepts the instruction", async () => {
    const cursor = installFakeCursor({ screen: "working", holdPaint: true });
    await withInstructedCursor(
      { mode: "boundary" },
      cursor,
      instruction,
      async (server, launched) => {
        const recorded = keptCursor(server.home);
        const session = recorded.session;
        if (session.host !== "cursor" || session.location === "cloud") {
          throw new Error("Missing recorded Cursor session.");
        }
        expectInstructionDeliveryTimedOut(launched, session);
        const pid = cursor.attaches()[0]?.pid ?? 0;
        expect(processRunning(pid)).toBe(true);
        expect(recorded.firstInput?.state).toBe("uncertain");
        expect(enteredInstruction(cursor, pid)).not.toContain(instruction);
        cursor.releasePaint();
        await expect
          .poll(() => keptCursor(server.home).firstInput?.state)
          .toBe("confirmed");
        expect(enteredInstruction(cursor, pid)).not.toContain(instruction);
        expect(cursor.attaches()[0]?.args.at(-1)).toContain(instruction);
        expect(processRunning(pid)).toBe(true);
        expect(cursor.attaches()).toHaveLength(1);
      },
      // Its client is kept with the first paint held.
      async () => {
        await expect
          .poll(() => cursor.attaches(), { timeout: launchWaitMs })
          .toHaveLength(1);
      },
    );
  }, 60_000);

  test("a launch confirms its initial prompt without waiting on a paste chip", async () => {
    const cursor = installFakeCursor({
      screen: "composer",
      holdAfterPaste: true,
    });
    const story = `${instruction}\n${"line of the launch instruction. ".repeat(40)}`;
    await withInstructedCursor(
      { mode: "boundary" },
      cursor,
      story,
      (server, launched) => {
        const recorded = keptCursor(server.home);
        if (
          recorded.session.host !== "cursor" ||
          recorded.session.location === "cloud"
        ) {
          throw new Error("Missing recorded Cursor session.");
        }
        expect(JSON.parse(launched.body)).toMatchObject({ kind: "launched" });
        expect(recorded.firstInput?.state).toBe("confirmed");
        const pid = cursor.attaches()[0]?.pid ?? 0;
        expect(cursor.input(pid)).toBe("");
        expect(cursor.attaches()[0]?.args.at(-1)).toBe(
          expectKeptCursorInstruction(server, story),
        );
        expect(processRunning(pid)).toBe(true);
        expect(cursor.attaches()).toHaveLength(1);
      },
    );
  }, 60_000);

  test("a launch wait on workspace trust explains the kept prompt, and the developer's terminal answer confirms its instruction", async () => {
    const cursor = installFakeCursor({ screen: "trust-unframed" });
    await withInstructedCursor(
      { mode: "boundary" },
      cursor,
      instruction,
      async (server, launched) => {
        const recorded = keptCursor(server.home);
        expect(JSON.parse(launched.body)).toEqual({
          kind: "uncertain",
          reason: "timed-out",
          explanation:
            "GraphBuild is waiting for workspace trust. Answer the workspace trust prompt in this session's terminal to deliver the first input.",
        });
        const delivered = expectKeptCursorInstruction(server, instruction);
        expect(recorded.firstInput).toMatchObject({
          state: "uncertain",
          explanation:
            "GraphBuild is waiting for workspace trust. Answer the workspace trust prompt in this session's terminal to deliver the first input.",
        });
        const pid = cursor.attaches()[0]?.pid ?? 0;
        expect(cursor.input(pid)).toBe("");
        const terminal = await openCursorTerminal(
          server,
          recorded.session.sessionId,
        );
        expect(await shows(terminal, "Workspace Trust Required")).toBe(true);
        terminal.send({ input: "a" });
        await expect
          .poll(() => keptCursor(server.home).firstInput?.state)
          .toBe("confirmed");
        expect(cursor.input(pid)).toBe("a");
        expect(keptCursor(server.home).firstInput).toEqual({
          state: "confirmed",
          instruction: delivered,
        });
        expect(cursor.attaches()).toHaveLength(1);
        expect(processRunning(pid)).toBe(true);
        expect(cursor.attaches()[0]?.args).toEqual([
          "--session-id",
          recorded.session.sessionId,
          "--cwd",
          recorded.session.host === "cursor" &&
          recorded.session.location !== "cloud"
            ? recorded.session.continuation.workspace
            : "",
          ...cursorInitialPromptArgs(delivered),
        ]);
      },
      heldOnWorkspaceTrust,
    );
  }, 60_000);
});
