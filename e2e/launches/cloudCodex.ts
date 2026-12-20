import type { Page } from "@playwright/test";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { installSubmissionCapture } from "./cloudSubmission.ts";
import { appendedFileRecords } from "../../dashboard/test-support/support/appendedRecords.ts";
import type { FakeCodex } from "../../dashboard/test-support/support/fakeCodex.ts";

export const thread = "aaaa1111-2222-4777-8666-000000112233";

// Only the cloud command is new. Keep the fixture's ordinary daemon and
// terminal executable in this same private bin directory.
function installCloudCommand(codexProtocol: FakeCodex, origin: string) {
  const executable = path.join(codexProtocol.binDir, "codex");
  renameSync(executable, `${executable}.cjs`);
  installSubmissionCapture(codexProtocol.binDir);
  writeFileSync(
    executable,
    `#!/usr/bin/env node
if (process.argv[2] !== "exec") return require("./codex.cjs");
const fs = require("node:fs");
const home = require("node:os").homedir();
require("./capture-submission.cjs");
fs.appendFileSync(home + "/submitted", JSON.stringify({args:process.argv.slice(2), cwd:process.cwd(), pid:process.pid}) + "\\n");
console.log(JSON.stringify({type:"thread.started", thread_id:"${thread}"}));
if (fs.existsSync(home + "/refuse")) {
  console.log(JSON.stringify({type:"error", message:"Cloud turn refused"}));
  process.exitCode = 1;
} else if (process.argv[5].startsWith("$dough-execute-plan ")) {
  console.log(JSON.stringify({type:"turn.started"}));
  // A separate clone runs the installed Take with the submitted identity.
  const run = require("node:child_process").execFileSync;
  const hosted = home + "/hosted";
  const [, identity, mode] = process.argv[5].split(/\\s+/);
  const [, publisher] = process.argv[5].match(/publisher ID ([a-z0-9.-]+)\\./);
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
  fs.writeFileSync(home + "/receipt", receipt);
  fs.renameSync(home + "/receipt", home + "/completed");
} else {
  // Keep the CLI connected to a hosted turn until the dashboard closes.
  process.on("SIGTERM", () => {
    fs.writeFileSync(home + "/client.exited", "SIGTERM");
    process.exit(0);
  });
  fs.watch(home, () => {});
  console.log(JSON.stringify({type:"turn.started"}));
}
`,
    { mode: 0o755 },
  );
}

type Submission = { args: string[]; cwd: string; pid: number };

export function cloudSubmissions(home: string) {
  return appendedFileRecords<Submission>(path.join(home, "submitted"));
}

// The hosted Take receipt becomes readable only after the turn ends.
export function completedTake(home: string) {
  const file = path.join(home, "completed");
  return existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as unknown)
    : undefined;
}

export function refuseCloudTurn(home: string) {
  writeFileSync(path.join(home, "refuse"), "");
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
