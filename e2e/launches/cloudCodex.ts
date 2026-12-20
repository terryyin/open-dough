import { expect, type Page } from "@playwright/test";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { appendedFileRecords } from "../../dashboard/test-support/support/appendedRecords.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import type { FakeCodex } from "../../dashboard/test-support/support/fakeCodex.ts";

export const thread = "aaaa1111-2222-4777-8666-000000112233";

// Only the cloud command is new. Keep the fixture's ordinary daemon and
// terminal executable in this same private bin directory.
function installCloudCommand(codexProtocol: FakeCodex, origin: string) {
  const executable = path.join(codexProtocol.binDir, "codex");
  renameSync(executable, `${executable}.cjs`);
  writeFileSync(
    executable,
    `#!/usr/bin/env node
if (process.argv[2] !== "exec") return require("./codex.cjs");
const fs = require("node:fs");
const home = require("node:os").homedir();
const prompt = process.argv.at(-1);
fs.appendFileSync(home + "/submitted", JSON.stringify({args:process.argv.slice(2), cwd:process.cwd(), pid:process.pid}) + "\\n");
console.log(JSON.stringify({type:"thread.started", thread_id:"${thread}"}));
if (fs.existsSync(home + "/refuse")) {
  console.log(JSON.stringify({type:"error", message:"Cloud turn refused"}));
  process.exitCode = 1;
} else if (fs.existsSync(home + "/hold-refusal")) {
  const watcher = fs.watch(home, () => {
    if (!fs.existsSync(home + "/release-refusal")) return;
    watcher.close();
    console.log(JSON.stringify({type:"turn.failed", error:{message:"The requested model is unavailable (modelNotFound)"}}));
    process.exitCode = 1;
  });
  console.log(JSON.stringify({type:"turn.started"}));
} else if (prompt.startsWith("$dough-execute-plan ")) {
  console.log(JSON.stringify({type:"turn.started"}));
  function finish(result) {
    fs.writeFileSync(home + "/receipt", result);
    fs.renameSync(home + "/receipt", home + "/completed");
  }
  process.once("uncaughtExceptionMonitor", error => finish(JSON.stringify({
    failure: error.message, status: error.status, stdout: error.stdout?.toString()
  })));
  // A separate clone runs the installed Take with the submitted identity.
  const run = require("node:child_process").execFileSync;
  const hosted = home + "/hosted";
  const [, identity, mode] = prompt.split(/\\s+/);
  const [, publisher] = prompt.match(/publisher ID ([a-z0-9.-]+)\\./);
  run("git", ["clone", "-c", "user.name=Cloud Developer", "-c",
    "user.email=cloud@example.test", ${JSON.stringify(origin)}, hosted]);
  const receipt = run(process.execPath, [
    ".agents/skills/dough-execute-plan/scripts/execution-start.mjs", "start",
    "--integration", hosted, "--workspace", hosted + "/.worktrees/example",
    "--branch", "exec/example", "--identity", identity, "--publisher-id", publisher,
    "--mode", mode.slice(2), "--remote", "origin", "--target", "main",
    "--push-authorized", "--workspace-authorized", "--host", "codex",
  ], {cwd: hosted});
  console.log(JSON.stringify({type:"turn.completed"}));
  finish(receipt);
} else {
  console.log(JSON.stringify({type:"turn.started"}));
  if (fs.existsSync(home + "/initial-question")) {
    const question = fs.readFileSync(home + "/initial-question", "utf8");
    console.log(JSON.stringify({type:"item.completed", item:{type:"agent_message", text:question}}));
    console.log(JSON.stringify({type:"turn.completed"}));
    return;
  }
  // Keep the CLI connected to a hosted turn until the dashboard closes.
  process.on("SIGTERM", () => {
    fs.writeFileSync(home + "/client.exited", "SIGTERM");
    process.exit(0);
  });
  fs.watch(home, () => {});
}
`,
    { mode: 0o755 },
  );
}

type Submission = { args: string[]; cwd: string; pid: number };

export function cloudSubmissions(home: string) {
  return appendedFileRecords<Submission>(path.join(home, "submitted"));
}

// The installed start runs a real clone and push. Use the launch budget
// for its atomic outcome, and surface child failures without retrying them.
export async function expectPublishedTake(home: string, origin: StartOrigin) {
  const file = path.join(home, "completed");
  await expect
    .poll(() => existsSync(file), {
      timeout: launchWaitMs,
      message:
        "Expected the hosted Take to produce a receipt or a runner failure",
    })
    .toBe(true);
  const outcome: unknown = JSON.parse(readFileSync(file, "utf8"));
  if (outcome && typeof outcome === "object" && "failure" in outcome)
    throw new Error(`Hosted Take failed: ${JSON.stringify(outcome)}`);
  expect(outcome).toMatchObject({
    ok: true,
    publishedSha: (await origin.originGit("rev-parse", "main")).trim(),
  });
  return outcome;
}

export function refuseCloudTurn(home: string) {
  writeFileSync(path.join(home, "refuse"), "");
}

export function cloudTurnAsks(home: string, question: string) {
  writeFileSync(path.join(home, "initial-question"), question);
}

export function holdCloudTurnRefusal(home: string) {
  writeFileSync(path.join(home, "hold-refusal"), "");
  return () => {
    writeFileSync(path.join(home, "release-refusal"), "");
  };
}

export async function prepareCloudProject({
  codexProtocol,
  page,
  origin,
}: {
  codexProtocol: FakeCodex | undefined;
  page: Page;
  origin: StartOrigin;
}) {
  if (!codexProtocol) throw new Error("Missing Codex fixture");
  installCloudCommand(codexProtocol, origin.origin);
  const published = await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  await page.goto("/");
  return { published, native: codexProtocol };
}

export function unloadCloudThread(native: FakeCodex) {
  native.observations.set(thread, {
    status: { type: "notLoaded" },
    turns: [],
    metadataError: { code: -32600, message: `thread not loaded: ${thread}` },
  });
}
