// An instructed Cursor launch starts one kept terminal client and confirms
// the initial prompt when that client's screen is ready. Opening the terminal
// joins that client. A screen that is not the composer yet lives in
// ./agent-terminal-cursor-launch-unready.spec.ts.
// A client that leaves before acceptance is agent-terminal-cursor-exit.spec.ts.
import { realpathSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { shows } from "../../test-support/agentTerminalBoundary.ts";
import { installFakeCursor } from "../../test-support/support/fakeCursor.ts";
import { openCursorTerminal } from "../../test-support/support/cursorTerminal.ts";
import {
  codexResumeLog,
  enteredInstruction,
  keptCursor,
  expectKeptCursorInstruction,
  withInstructedCursor,
} from "../../test-support/support/keptCursorTurn.ts";
import { processRunning } from "../../test-support/support/processGroup.ts";
import { cursorInitialPromptArgs } from "../../server/hosts/cursor/command.ts";

const instruction = "hold this launch";
const notice =
  "Grok Build is still working on this session's launch prompt. The terminal opens when it finishes.";

describe(`Cursor launch turn`, () => {
  test("an instructed launch shows that client and accepts typing", async () => {
    const cursor = installFakeCursor({ screen: "working" });
    await withInstructedCursor(
      { mode: "boundary" },
      cursor,
      instruction,
      async (server, launched) => {
        expect(JSON.parse(launched.body)).toMatchObject({
          kind: "launched",
        });
        const recorded = keptCursor(server.home);
        const session = recorded.session;
        if (session.host !== "cursor" || session.location === "cloud") {
          throw new Error("Missing recorded Cursor session.");
        }
        const sessionId = session.sessionId;
        const workspace = session.continuation.workspace;
        expect(recorded.firstInput?.state).toBe("confirmed");
        expect(recorded.firstInput?.instruction).toContain(instruction);
        expect(cursor.calls().map((call) => call.args)).toEqual([]);
        expect(cursor.attaches()).toHaveLength(1);
        const client = cursor.attaches()[0];
        const pid = client?.pid ?? 0;
        expect(client?.args).toEqual([
          "--session-id",
          sessionId,
          "--cwd",
          workspace,
          ...cursorInitialPromptArgs(recorded.firstInput?.instruction ?? ""),
        ]);
        expect(client).toMatchObject({
          cwd: realpathSync(workspace),
          stdinTTY: true,
          stdoutTTY: true,
          cols: 80,
          rows: 24,
        });
        if (client === undefined) throw new Error("No attached Cursor client.");
        expect(path.basename(client.executable)).toBe("cursor-agent");
        expect(cursor.input(pid)).toBe("");
        expect(processRunning(pid)).toBe(true);

        const terminal = await openCursorTerminal(server, sessionId);
        expect(await shows(terminal, "ctrl+c to stop")).toBe(true);
        expect(terminal.output()).toContain("Add a follow-up");
        expect(terminal.output()).not.toContain(notice);
        expect(cursor.attaches()).toHaveLength(1);
        terminal.send({ input: "later" });
        await expect.poll(() => cursor.input(pid)).toContain("later");
        expect(cursor.calls()).toHaveLength(0);

        terminal.socket.close();
        await terminal.closed;
        expect(processRunning(pid)).toBe(true);
        const again = await openCursorTerminal(server, sessionId);
        await expect.poll(() => again.output()).toContain("ctrl+c to stop");
        expect(cursor.attaches()).toHaveLength(1);
        expect(cursor.attaches()[0]?.pid).toBe(pid);
        again.send({ input: "still" });
        await expect.poll(() => cursor.input(pid)).toContain("still");
        expect(server.claudeAttaches()).toEqual([]);
        expect(codexResumeLog(server)).toBe("");
      },
    );
  }, 60_000);

  test("a long multiline instruction is the initial prompt and is not typed", async () => {
    const cursor = installFakeCursor({ screen: "composer" });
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

  test("an answer typed while the agent is asking reaches that client", async () => {
    const cursor = installFakeCursor({ screen: "waiting" });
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
        expect(await shows(terminal, "Which color do you prefer")).toBe(true);
        expect(terminal.output()).not.toContain(notice);
        terminal.send({ input: "Red" });
        await expect.poll(() => cursor.input(pid)).toContain("Red");
        expect(cursor.attaches()).toHaveLength(1);
        expect(keptCursor(server.home).firstInput?.state).toBe("uncertain");
      },
    );
  }, 60_000);
});
