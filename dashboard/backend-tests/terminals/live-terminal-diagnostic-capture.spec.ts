// Raw diagnostic capture on LiveTerminalClient stays within the declared
// budget before keep/exit settles, still explains an early exit with a useful
// tail, and is released after a successful keep so later redraw traffic does
// not accumulate a lifetime string.
import type { IPty } from "@lydell/node-pty";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { expect, test } from "vitest";
import {
  diagnosticCaptureBudgetBytes,
  LiveTerminalClient,
} from "../../server/liveTerminalClient.ts";
import { settleKeep } from "../../server/terminalKeep.ts";
import { syntheticPty } from "../support/syntheticPty.ts";

const session = makeMe.aHostSession
  .cursor({
    sessionId: "6f1e8c2a-9b34-4d5e-8f70-1a2b3c4d5e6f",
    continuation: { workspace: "/tmp" },
  })
  .named("Diagnostic capture")
  .please();

function watchedClient(pty: IPty, tracked: Map<IPty, LiveTerminalClient>) {
  const client = new LiveTerminalClient({
    pty,
    key: "diagnostic-capture",
    hostName: "Cursor",
    keep: true,
    session,
    admitted: false,
    size: { cols: 80, rows: 24 },
    readiness: undefined,
    startupFailure: undefined,
    isTracked: () => tracked.has(pty),
    untrack: () => tracked.delete(pty),
  });
  tracked.set(pty, client);
  client.watch();
  return client;
}

test("output above the diagnostic budget keeps only a useful tail for processExit", async () => {
  const { pty, emit, exit } = syntheticPty();
  const tracked = new Map<IPty, LiveTerminalClient>();
  const client = watchedClient(pty, tracked);
  const head = "HEAD-DROPPED-PREFIX";
  const tail = "EARLY-EXIT-MARKER";
  emit(`${head}${"A".repeat(diagnosticCaptureBudgetBytes)}${tail}`);
  expect(client.retainedDiagnosticBytes()).toBeLessThanOrEqual(
    diagnosticCaptureBudgetBytes,
  );
  expect(client.retainedDiagnosticBytes()).toBeGreaterThan(0);
  exit();
  const text = await client.processExit;
  expect(Buffer.byteLength(text, "utf8")).toBeLessThanOrEqual(
    diagnosticCaptureBudgetBytes,
  );
  expect(text).toContain(tail);
  expect(text).not.toContain(head);
});

test("a successful keep releases diagnostic capture so later output does not accumulate", async () => {
  const { pty, emit, exit } = syntheticPty();
  const tracked = new Map<IPty, LiveTerminalClient>();
  let client!: LiveTerminalClient;
  const settling = settleKeep({
    existing: undefined,
    pty,
    tracked: (held) => tracked.has(held),
    start: () => {
      client = watchedClient(pty, tracked);
      return client;
    },
  });
  emit("held prompt ready\r\n");
  await expect(settling).resolves.toMatchObject({ kind: "kept" });
  expect(client.retainedDiagnosticBytes()).toBe(0);
  emit("X".repeat(diagnosticCaptureBudgetBytes + 4096));
  expect(client.retainedDiagnosticBytes()).toBe(0);
  exit();
  expect(await client.processExit).toBe("");
});
