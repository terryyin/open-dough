import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, onTestFinished, vi } from "vitest";

// Gate every `fetch --progress` Git call the server makes, and release it to
// the real origin once the case has observed the progress or stall behavior:
// `send` writes a progress report to the latest gated Git's stderr, and
// `fetch` lets it run.
export function gatedGit(root: string) {
  const bin = path.join(root, "bin");
  const log = path.join(root, "sync-processes.log");
  const gate = fileURLToPath(
    new URL("./gatedGitFetchProcess.mjs", import.meta.url),
  );
  const git = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
  mkdirSync(bin);
  writeFileSync(log, "");
  writeFileSync(
    path.join(bin, "git"),
    `#!/bin/sh
case " $* " in
  *" fetch --progress "*) exec "$DOUGH_SYNC_TEST_NODE" "$DOUGH_SYNC_TEST_GATE" "$@" ;;
esac
exec "$DOUGH_SYNC_TEST_GIT" "$@"
`,
    { mode: 0o755 },
  );
  vi.stubEnv("PATH", `${bin}${path.delimiter}${process.env.PATH ?? ""}`);
  vi.stubEnv("DOUGH_SYNC_TEST_GIT", git);
  vi.stubEnv("DOUGH_SYNC_TEST_LOG", log);
  vi.stubEnv("DOUGH_SYNC_TEST_GATE", gate);
  vi.stubEnv("DOUGH_SYNC_TEST_NODE", process.execPath);
  const events = () => readFileSync(log, "utf8").trim().split("\n");
  const pids = () =>
    events()
      .filter((event) => event.startsWith("pid "))
      .map((event) => Number(event.slice(4)));
  return {
    pids,
    events,
    send(report: string) {
      const pid = pids().at(-1);
      if (pid === undefined)
        throw new Error("Expected a Git process to receive its report");
      appendFileSync(`${log}.${pid}`, `${report}\n`);
    },
  };
}

// Fake the inactivity timers. The returned count of armed inactivity windows
// moves only when a real Git progress report reaches its production reader.
export function inactivityClock(inactivityMs: number) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const timers = vi.spyOn(globalThis, "setTimeout");
  onTestFinished(() => {
    timers.mockRestore();
    vi.useRealTimers();
  });
  return () =>
    timers.mock.calls.filter(([, delay]) => delay === inactivityMs).length;
}

// Vitest advances mocked time by the poll interval. Child-process receipts
// use real I/O, so they wait without spending any of Git's virtual budget;
// the real wait covers the check's probe and process starts on a loaded
// machine, inside the default test timeout.
export function waitForGit<T>(read: () => T) {
  return expect.poll(read, { interval: 0, timeout: 4_000 });
}
