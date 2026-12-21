// What an admitted Claude terminal socket passes: real WebSocket upgrades reach
// agentTerminals.ts on the launch boundary mounted on a plain HTTP server, with
// fake-claude recording native attach calls. Same-origin recorded sessions
// pass output, input and size; socket close ends attachment while keeping the
// session (server close: agent-terminal-close.spec.ts; done marks:
// agent-terminal-reopen.spec.ts). Which upgrades attach at all:
// agent-terminal-admission.spec.ts.

import { once } from "node:events";
import type { IncomingMessage } from "node:http";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import WebSocket from "ws";
import { claudeHost } from "../../server/claudeHost.ts";
import type { TerminalMessage } from "../../src/agentTerminal.ts";
import {
  openDoughFolder,
  recordsOf,
} from "../../test-support/agentLaunchBoundary.ts";
import {
  composeSession,
  lastAttachEnded,
  openTerminal,
  shows,
  terminalUrl,
  type RecordedSession,
  type TerminalServer,
} from "../../test-support/agentTerminalBoundary.ts";
import { startClaudeTerminalBoundary } from "../../test-support/terminalBoundaryHttp.ts";
import { syntheticPty } from "../support/syntheticPty.ts";

let stopBoundary: () => Promise<void>;
let server: TerminalServer;
let session: RecordedSession;

function attachCalls() {
  return server.claudeCalls().filter((call) => call.argv[0] === "attach");
}

beforeAll(async () => {
  const started = await startClaudeTerminalBoundary(["open-dough"]);
  server = started.server;
  stopBoundary = started.stop;
  session = await composeSession(server);
});

afterAll(async () => {
  await stopBoundary();
});

test("attaches a same-origin socket to the recorded session and passes output, input, and size", async () => {
  const terminal = await openTerminal(server, session);

  expect(await shows(terminal, `attached ${session.shortId} 80x24`)).toBe(true);
  expect(attachCalls()).toEqual([
    { argv: ["attach", session.shortId], cwd: openDoughFolder(server) },
  ]);

  terminal.send({ input: "hello" });
  terminal.send({ input: "\r" });
  expect(await shows(terminal, "echo hello")).toBe(true);

  terminal.send({ resize: { cols: 120, rows: 40 } });
  expect(await shows(terminal, "resized 120x40")).toBe(true);

  terminal.socket.close();
  expect(await lastAttachEnded(server)).toBe("SIGHUP");
  expect(await recordsOf(server, "open-dough")).toMatchObject([
    {
      session: { sessionId: session.sessionId },
      sessionState: { kind: "available" },
    },
  ]);
  expect(server.claudeLaunchCalls()).toEqual([]);
});

// Control the native read boundaries so both upgrades see identical redraws.
async function redrawBytes(perMessageDeflate: boolean, screens: string[]) {
  const { pty, emit } = syntheticPty((input) => emit(`echo ${input}`));
  const attach = vi.spyOn(claudeHost, "attach").mockReturnValueOnce({
    pty,
    ready: (screen) => screen === "ready",
  });
  const socket = new WebSocket(
    terminalUrl(server, "open-dough", session.sessionId),
    {
      origin: server.origin,
      perMessageDeflate,
    },
  );
  try {
    const observe = once(socket, "message");
    const [response] = (await once(socket, "upgrade")) as [IncomingMessage];
    expect(await observe).toEqual([
      Buffer.from('{"readiness":"observe"}'),
      true,
    ]);
    socket.send(
      JSON.stringify({
        screen: ["ready"],
        cursorVisible: true,
      } satisfies TerminalMessage),
    );
    expect(await once(socket, "message")).toEqual([
      Buffer.from('{"readiness":"attached"}'),
      true,
    ]);

    // Count WebSocket bytes both ways after the handshake and readiness exchange.
    const { socket: wire } = response;
    const before = { up: wire.bytesWritten, down: wire.bytesRead };
    const received: string[] = [];
    socket.on("message", (data: Buffer, binary) => {
      if (!binary) received.push(data.toString());
    });
    for (const key of ["a", "b"]) {
      for (const screen of screens) emit(screen);
      socket.send(JSON.stringify({ input: key } satisfies TerminalMessage));
      await expect.poll(() => received.at(-1)).toBe(`echo ${key}`);
    }
    expect(received).toEqual([...screens, "echo a", ...screens, "echo b"]);
    // The last echo answers the last key, so every sent byte is counted too.
    return {
      up: wire.bytesWritten - before.up,
      down: wire.bytesRead - before.down,
    };
  } finally {
    socket.terminate();
    attach.mockRestore();
  }
}

test("negotiated redraws stay within their byte caps and use fewer bytes while preserving ordered text, controls and input", async () => {
  const screens = Array.from(Array(50).keys(), (frame) =>
    Array.from(
      Array(22).keys(),
      (row) =>
        `\x1b[${row + 1};1H\x1b[32m✓ Session ${row} running ${"━".repeat(14)} ${frame}%\x1b[0m`,
    ).join(""),
  );
  const ordinary = await redrawBytes(false, screens);
  const negotiated = await redrawBytes(true, screens);
  console.info("Terminal redraw bytes", { ordinary, negotiated });
  expect(negotiated.down).toBeLessThan(ordinary.down);

  // Five runs each took exactly 38 B up and 17,428 B down. A redraw is about
  // 174 B compressed and 1,850 B plain. Down leaves 5% for another platform's
  // zlib, under one plain redraw. Keys go uncompressed, so up leaves less than
  // one more 19 B key frame.
  const activity = "100 negotiated terminal redraws and 2 keys, bytes";
  expect(negotiated.down, `${activity} down`).toBeLessThanOrEqual(18_300);
  expect(negotiated.up, `${activity} up`).toBeLessThanOrEqual(50);
});

describe("a bad frame closes the socket", () => {
  test.each([
    { message: "plain text", sent: "hello" },
    { message: "a command", sent: { command: "ls" } },
    { message: "input that is not text", sent: { input: 7 } },
    {
      message: "an oversized resize",
      sent: { resize: { cols: 5_000, rows: 40 } },
    },
    { message: "binary data", sent: Buffer.from("hello\r") },
  ])(
    "closes the socket on $message and ends its attach process",
    async ({ sent }) => {
      const terminal = await openTerminal(server, session);
      expect(await shows(terminal, "attached")).toBe(true);

      if (Buffer.isBuffer(sent)) {
        terminal.socket.send(sent, { binary: true });
      } else {
        terminal.send(sent);
      }

      expect(await terminal.closed).toBe(1008);
      expect(await lastAttachEnded(server)).toBe("SIGHUP");
      expect(terminal.output()).not.toContain("echo");
    },
  );
});
