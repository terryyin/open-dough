// Preserves the launch terminal handoff sent to older Cursor runners. The
// current runner keeps the client across terminal socket closure regardless
// of the flag.
import { AsyncLocalStorage } from "node:async_hooks";

const handoff = new AsyncLocalStorage<boolean>();
const pending = new Set<string>();

export function withTerminalHandoff<T>(enabled: boolean, run: () => T): T {
  return handoff.run(enabled, run);
}

export function terminalHandoffRequested(): boolean {
  return handoff.getStore() === true;
}

// Captured on the accept that asked for a terminal, then read when that
// attempt's launch reaches the host. The launch itself runs after accept
// has answered.
export function rememberTerminalHandoff(
  attemptId: string,
  enabled: boolean,
): void {
  if (enabled) pending.add(attemptId);
}

export function takeTerminalHandoff(attemptId: string): boolean {
  return pending.delete(attemptId);
}
