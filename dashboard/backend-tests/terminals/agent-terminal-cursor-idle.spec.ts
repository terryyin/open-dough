import { expect, test } from "vitest";
import { shows } from "../../test-support/agentTerminalBoundary.ts";
import {
  openCursorTerminal,
  type CursorTerminal,
} from "../../test-support/support/cursorTerminal.ts";
import type { DashboardServer } from "../../test-support/support/dashboardServer.ts";
import { withSavedCursorTerminal } from "../../test-support/support/savedCursorTerminal.ts";

async function rejoin(
  server: DashboardServer,
  sessionId: string,
  terminal: CursorTerminal,
) {
  terminal.socket.close();
  await terminal.closed;
  return openCursorTerminal(server, sessionId);
}

test("a bare follow-up prompt rejoins ready to type into the same Cursor client", async () => {
  await withSavedCursorTerminal("follow-up", async (server, cursor) => {
    const first = await openCursorTerminal(server, cursor.sessionId);
    expect(await shows(first, "Add a follow-up")).toBe(true);
    first.send({ cursorVisible: true, screen: ["→ Add a follow-up"] });
    await expect
      .poll(() => first.controls())
      .toContainEqual({
        readiness: "attached",
      });
    const [client] = cursor.attaches();
    if (client === undefined) throw new Error("No attached Cursor client.");

    const next = await rejoin(server, cursor.sessionId, first);

    await expect
      .poll(() => next.controls())
      .toContainEqual({
        readiness: "attached",
      });
    next.send({ input: "follow-up" });
    await expect.poll(() => cursor.input(client.pid)).toContain("follow-up");
    expect(cursor.attaches().map(({ pid }) => pid)).toEqual([client.pid]);
  });
});

test.each([
  { screen: "waiting", prompt: "Which color do you prefer" },
  { screen: "unrecognized", prompt: "Cursor Agent" },
] as const)(
  "$screen screen stays with the same client after detach",
  async ({ screen, prompt }) => {
    await withSavedCursorTerminal(screen, async (server, cursor) => {
      const terminal = await openCursorTerminal(server, cursor.sessionId);
      expect(await shows(terminal, prompt)).toBe(true);
      const [client] = cursor.attaches();
      if (client === undefined) throw new Error("No attached Cursor client.");

      const rejoined = await rejoin(server, cursor.sessionId, terminal);

      expect(await shows(rejoined, prompt)).toBe(true);
      rejoined.send({ input: "after-detach" });
      await expect
        .poll(() => cursor.input(client.pid))
        .toContain("after-detach");
      expect(cursor.attaches().map(({ pid }) => pid)).toEqual([client.pid]);
    });
  },
);
