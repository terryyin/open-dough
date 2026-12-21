// A Cursor launch whose screen is not the composer yet. Trust that never
// becomes the composer does not receive the instruction. A screen that
// becomes ready, a trust screen that becomes the arrow composer, and a long
// instruction on that composer confirm the initial prompt without typing it.
// A ready screen that accepts the instruction and later typing lives in
// ./agent-terminal-cursor-launch.spec.ts.
import { describe, expect, test } from "vitest";
import { launch } from "../../test-support/agentLaunchBoundary.ts";
import { shows } from "../../test-support/agentTerminalBoundary.ts";
import { installFakeCursor } from "../../test-support/support/fakeCursor.ts";
import { openCursorTerminal } from "../../test-support/support/cursorTerminal.ts";
import {
  enteredInstruction,
  instructedCursorRequest,
  keptCursor,
  expectKeptCursorInstruction,
  withInstructedCursor,
} from "../../test-support/support/keptCursorTurn.ts";
import { processRunning } from "../../test-support/support/processGroup.ts";

const instruction = "hold this launch";
const unconfirmed =
  "This launch's recorded conversation has a first input that is not confirmed, so no other conversation was started. Check the recorded conversation for that input.";

describe(`Cursor launch turn`, () => {
  test("a trust prompt that never becomes the composer does not receive the instruction", async () => {
    const cursor = installFakeCursor({ screen: "trust" });
    await withInstructedCursor(
      { mode: "boundary" },
      cursor,
      instruction,
      async (server) => {
        const recorded = keptCursor(server.home);
        expect(recorded.firstInput).toMatchObject({ state: "uncertain" });
        const pid = cursor.attaches()[0]?.pid ?? 0;
        expect(enteredInstruction(cursor, pid)).not.toContain(instruction);
        expect(processRunning(pid)).toBe(true);
        expect(cursor.attaches()).toHaveLength(1);

        const again = await launch(
          server,
          instructedCursorRequest(instruction),
        );
        expect(JSON.parse(again.body)).toEqual({
          kind: "uncertain",
          reason: "unconfirmed",
          explanation: unconfirmed,
        });
        expect(cursor.calls().map((call) => call.args)).toEqual([]);
        expect(enteredInstruction(cursor, pid)).not.toContain(instruction);
        expect(cursor.attaches()).toHaveLength(1);
      },
    );
  }, 60_000);

  test("a screen that is not ready receives the instruction when it becomes ready", async () => {
    const cursor = installFakeCursor({
      screen: "trust",
      becomeReady: true,
    });
    await withInstructedCursor(
      { mode: "boundary" },
      cursor,
      instruction,
      async (server) => {
        const recorded = keptCursor(server.home);
        expect(recorded.firstInput).toMatchObject({ state: "uncertain" });
        const pid = cursor.attaches()[0]?.pid ?? 0;
        expect(enteredInstruction(cursor, pid)).not.toContain(instruction);
        const terminal = await openCursorTerminal(
          server,
          recorded.session.sessionId,
        );
        expect(await shows(terminal, "Do you trust this workspace?")).toBe(
          true,
        );
        terminal.send({ input: "trust-answer" });
        await expect.poll(() => cursor.input(pid)).toContain("trust-answer");
        expect(enteredInstruction(cursor, pid)).not.toContain(instruction);

        cursor.showReady();
        await expect
          .poll(() => keptCursor(server.home).firstInput?.state)
          .toBe("confirmed");
        expect(enteredInstruction(cursor, pid)).not.toContain(instruction);
        expect(cursor.attaches()[0]?.args.at(-1)).toContain(instruction);
        expect(cursor.attaches()).toHaveLength(1);
        expect(cursor.attaches()[0]?.pid).toBe(pid);
        expect(processRunning(pid)).toBe(true);
      },
    );
  }, 60_000);

  test("a trust screen receives the instruction when the arrow composer appears", async () => {
    const cursor = installFakeCursor({ screen: "trust" });
    await withInstructedCursor(
      { mode: "boundary" },
      cursor,
      instruction,
      async (server) => {
        const recorded = keptCursor(server.home);
        expect(recorded.firstInput).toMatchObject({ state: "uncertain" });
        const pid = cursor.attaches()[0]?.pid ?? 0;
        expect(enteredInstruction(cursor, pid)).not.toContain(instruction);
        const terminal = await openCursorTerminal(
          server,
          recorded.session.sessionId,
        );
        expect(await shows(terminal, "Do you trust this workspace?")).toBe(
          true,
        );

        cursor.setAttachMode("arrow");
        expect(await shows(terminal, "❯")).toBe(true);
        await expect
          .poll(() => keptCursor(server.home).firstInput?.state)
          .toBe("confirmed");
        expect(enteredInstruction(cursor, pid)).not.toContain(instruction);
        expect(cursor.attaches()[0]?.args.at(-1)).toContain(instruction);
        expect(cursor.attaches()).toHaveLength(1);
        expect(cursor.attaches()[0]?.pid).toBe(pid);
      },
    );
  }, 60_000);

  test("a long multiline instruction is confirmed on the arrow composer without typing", async () => {
    const cursor = installFakeCursor({ screen: "arrow" });
    const story = `${instruction}\n${"line of the launch instruction. ".repeat(40)}`;
    await withInstructedCursor(
      { mode: "boundary" },
      cursor,
      story,
      async (server) => {
        const pid = cursor.attaches()[0]?.pid ?? 0;
        await expect
          .poll(() => keptCursor(server.home).firstInput?.state)
          .toBe("confirmed");
        expect(cursor.input(pid)).toBe("");
        expect(cursor.attaches()[0]?.args.at(-1)).toBe(
          expectKeptCursorInstruction(server, story),
        );
      },
    );
  }, 60_000);
});
