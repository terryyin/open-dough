import type { Page } from "@playwright/test";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { installHostedStart } from "./cloudHostedStart.ts";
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
  installHostedStart(codexProtocol.binDir, origin);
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
} else if (process.argv[5].startsWith("$dough-execute-plan ") || fs.existsSync(home + "/prepare")) {
  console.log(JSON.stringify({type:"turn.started"}));
  const receipt = require("./hosted-start.cjs").start(process.argv[5]);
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

// Lets a refinement's hosted turn announce its preparation and end, instead of
// staying connected.
export function prepareInCloud(home: string) {
  writeFileSync(path.join(home, "prepare"), "");
}

// The hosted start's receipt becomes readable only after the turn ends.
export function completedStart(home: string) {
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
