import { expect, test } from "vitest";
import { shows } from "../../test-support/agentTerminalBoundary.ts";
import { openCursorTerminal } from "../../test-support/support/cursorTerminal.ts";
import { admit } from "../../test-support/support/keptCursorTurn.ts";
import { withSavedCursorTerminal } from "../../test-support/support/savedCursorTerminal.ts";

test("a second Cursor socket receives the held client's replay and ongoing output", async () => {
  await withSavedCursorTerminal("working", async (server, cursor) => {
    const first = await openCursorTerminal(server, cursor.sessionId);
    await admit(first);
    const beforeJoin = first.output();
    const second = await openCursorTerminal(server, cursor.sessionId);

    await expect
      .poll(() => second.replays())
      .toEqual([{ replay: { cols: 80, rows: 24 } }]);
    await expect
      .poll(() => second.controls())
      .toEqual([{ readiness: "attached" }]);
    await expect
      .poll(() => {
        const redraw = first.output().slice(beforeJoin.length);
        return (
          redraw.includes("ctrl+c to stop") && second.output().endsWith(redraw)
        );
      })
      .toBe(true);
    expect(cursor.attaches()).toHaveLength(1);
  });
});

test("abrupt disconnection leaves the working Cursor client available to rejoin", async () => {
  await withSavedCursorTerminal("working", async (server, cursor) => {
    const terminal = await openCursorTerminal(server, cursor.sessionId);
    await admit(terminal);
    const [client] = cursor.attaches();
    if (client === undefined) throw new Error("No attached Cursor client.");

    terminal.socket.terminate();
    await terminal.closed;
    const rejoined = await openCursorTerminal(server, cursor.sessionId);

    expect(await shows(rejoined, "ctrl+c to stop")).toBe(true);
    expect(cursor.attaches().map(({ pid }) => pid)).toEqual([client.pid]);
    rejoined.send({ input: "kept-turn" });
    await expect.poll(() => cursor.input(client.pid)).toContain("kept-turn");
  });
});
