import { spawn, execFile } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  checkoutRoot,
  receiptPrefix,
} from "../../../src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs";

const exec = promisify(execFile);
export const hookPath = fileURLToPath(
  new URL(
    "../../../src/skills/dough-execute-plan/scripts/ci-host-hook.mjs",
    import.meta.url,
  ),
);

export function setup(root = checkoutRoot) {
  const storage = mkdtempSync(join(tmpdir(), "ci-hook-test-"));
  return { root, storage };
}

export const failure = { type: "CI_FAILURE", runId: 42, attempt: 1 };

export const discoveryAdvisory = {
  type: "CI_DISCOVERY_DELAYED",
  revisions: ["abc1234"],
};

export const throttleAdvisory = {
  type: "CI_MONITOR_THROTTLED",
  waitSeconds: 40,
  resumesAt: "2026-09-05T12:00:40.000Z",
};

export const stopHookName = (host) => (host === "cursor" ? "stop" : "Stop");

export const receiptLine = (directory) =>
  `${receiptPrefix}${JSON.stringify({ directory })}\n`;

// The shell output a host reports for a tool call that printed `stdout`.
export const toolStdout = (stdout) => ({
  tool_output: JSON.stringify({ output: stdout }),
  tool_response: { stdout },
});

export const input = (host, directory, overrides = {}) => ({
  session_id: "main",
  conversation_id: "main",
  generation_id: "coordinator-turn",
  transcript_path: "/test/main.jsonl",
  hook_event_name: host === "cursor" ? "postToolUse" : "PostToolUse",
  tool_name: host === "cursor" ? "Shell" : "Bash",
  ...toolStdout(directory ? receiptLine(directory) : ""),
  ...overrides,
});

export const context = (output) =>
  output.additional_context ?? output.hookSpecificOutput?.additionalContext;

export async function runHostHook(
  host,
  hookInput,
  {
    env = process.env,
    storage = env.DOUGH_CI_MAILBOX_ROOT,
    path = hookPath,
    cwd,
  },
) {
  const child = exec(process.execPath, [path, host], {
    cwd,
    env: { ...env, DOUGH_CI_MAILBOX_ROOT: storage },
    maxBuffer: 4 * 1024 * 1024,
  });
  child.child.stdin.end(JSON.stringify(hookInput));
  return JSON.parse((await child).stdout);
}

export async function interruptHostHookWhileWriting(
  host,
  hookInput,
  { storage },
) {
  const child = spawn(process.execPath, [hookPath, host], {
    env: { ...process.env, DOUGH_CI_MAILBOX_ROOT: storage },
    stdio: ["pipe", "pipe", "pipe"],
  });
  child.stdin.end(JSON.stringify(hookInput));
  await once(child.stdout, "readable");
  const exited = once(child, "exit");
  child.kill("SIGKILL");
  await exited;
}
