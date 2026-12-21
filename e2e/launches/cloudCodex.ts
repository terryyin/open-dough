import { expect, type Page } from "@playwright/test";
import {
  hostedOutcomeRef,
  type HostedOutcomeReceipt,
} from "../../Distribution/src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs";
import type { KeptLaunch } from "../../dashboard/test-support/support/launchStore.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { renameSync, writeFileSync } from "node:fs";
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
const prompt = process.argv.at(-1);
fs.appendFileSync(home + "/submitted", JSON.stringify({args:process.argv.slice(2), cwd:process.cwd(), pid:process.pid}) + "\\n");
console.log(JSON.stringify({type:"thread.started", thread_id:"${thread}"}));
function emitInitialQuestion() {
  if (!fs.existsSync(home + "/initial-question")) return false;
  const question = fs.readFileSync(home + "/initial-question", "utf8");
  console.log(JSON.stringify({type:"item.completed", item:{type:"agent_message", text:question}}));
  return true;
}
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
} else if (prompt.startsWith("$dough-execute-plan ") || fs.existsSync(home + "/prepare")) {
  console.log(JSON.stringify({type:"turn.started"}));
  function finish(result) {
    fs.writeFileSync(home + "/receipt", result);
    fs.renameSync(home + "/receipt", home + "/completed");
  }
  process.once("uncaughtExceptionMonitor", error => finish(JSON.stringify({
    failure: error.message, status: error.status, stdout: error.stdout?.toString()
  })));
  const receipt = require("./hosted-start.cjs").start(prompt);
  emitInitialQuestion();
  console.log(JSON.stringify({type:"turn.completed"}));
  finish(receipt);
} else {
  console.log(JSON.stringify({type:"turn.started"}));
  if (emitInitialQuestion()) {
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

type OutcomeSubject = Pick<
  HostedOutcomeReceipt,
  "project" | "story" | "workflow"
>;

export function submittedHostedOutcome(
  home: string,
  records: readonly KeptLaunch[],
  subject: OutcomeSubject,
) {
  const submissions = cloudSubmissions(home);
  expect(submissions).toHaveLength(1);
  const input = submissions[0]?.args.at(-1);
  expect(input).toContain("--hosted-start");
  expect(input).toContain(hostedOutcomeRef);
  expect(input).toContain("dough-land/references/hosted-outcome.md");
  const contextLine = input
    ?.split("\n")
    .find((line) => line.startsWith('{"project":'));
  if (!contextLine) throw new Error("Missing hosted outcome context");
  const context = JSON.parse(contextLine) as OutcomeSubject & {
    launch: string;
  };
  expect(context).toEqual({
    ...subject,
    launch: expect.stringMatching(
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/,
    ),
  });
  expect(records).toMatchObject([
    { session: { sessionId: thread, hostedOutcomeReference: context.launch } },
  ]);
  return context;
}

// Lets a refinement's hosted turn announce its preparation and end, instead of
// staying connected.
export function prepareInCloud(home: string) {
  writeFileSync(path.join(home, "prepare"), "");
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
