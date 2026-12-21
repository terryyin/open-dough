// Submits one hosted Claude Code session with `claude --cloud`, which needs a
// terminal, prints the session it created and exits. The address it printed is
// the only evidence of that session. Nothing is ever typed into the client:
// its question whether to trust the folder is the developer's to answer.
import { spawn as spawnPty, type IPty } from "@lydell/node-pty";
import type { ClaudeCloudSession } from "../../../src/hostSession.ts";
import type { PublishedSource } from "../../../src/publishedSource.ts";
import type { StoryLaunchRequest } from "../../../src/launchRequest.ts";
import { shellCommand } from "../../../src/sessionCapabilities.ts";
import type { CloudSubmission } from "../../cloudSubmission.ts";
import { developerShellEnvironment } from "../../developerShellEnvironment.ts";
import {
  HostOperationFailure,
  launchSessionName,
  type HostLaunch,
} from "../../hostLaunch.ts";
import type { LaunchRecording } from "../../launchRecording.ts";
import type { SubmissionCheckout } from "../../submissionCheckout.ts";
import { SubmissionClients } from "../../submissionClients.ts";
import { inOwnRepository } from "../../submissionContents.ts";
import { asksForTrust, createdSession, shownLines } from "./cloudOutput.ts";
import { claudeInstruction, missingClaude } from "./input.ts";
import { claudeExecutableMissing } from "./runtime.ts";

type Refused = Exclude<HostLaunch, { kind: "launched" }>;
type Address = Pick<ClaudeCloudSession, "sessionId" | "url">;

const clients = new SubmissionClients();
// Wide enough that Claude Code wraps nothing it prints here.
const size = { cols: 1_000, rows: 50 };
const outputLimit = 256 * 1024;

export function closeClaudeCloudClients() {
  clients.stopAll();
}

function uncertain(signal: AbortSignal): Refused {
  return {
    kind: "uncertain",
    reason: signal.aborted ? "timed-out" : "unconfirmed",
    explanation:
      "Claude Code did not confirm a cloud session, so one may or may not have started. Check https://claude.ai/code for it before starting again.",
  };
}

function untrusted(checkout: SubmissionCheckout): Refused {
  return {
    kind: "failed",
    reason: "folder-not-trusted",
    explanation: `Claude Code asks you to trust the folder cloud starts of this project use, so nothing was submitted. Run \`cd ${shellCommand([checkout.path])} && claude\` once in a terminal, choose "Yes, I trust this folder" and exit Claude Code. Then start again.`,
  };
}

// Node-pty passes a variable set to undefined as that word.
const terminalEnvironment = () =>
  Object.fromEntries(
    Object.entries(
      inOwnRepository(developerShellEnvironment(process.env)),
    ).filter(([, value]) => value !== undefined),
  );

function submitted(
  checkout: SubmissionCheckout,
  input: string,
  signal: AbortSignal,
): Promise<Address | Refused> {
  return new Promise((resolve) => {
    const client: IPty = spawnPty("claude", ["--cloud", input], {
      name: "xterm-256color",
      cwd: checkout.path,
      env: terminalEnvironment(),
      ...size,
    });
    const submitting = clients.follow(checkout, (forced) => {
      client.kill(forced);
    });
    let output = "";
    // The client may have printed its session as the wait ended, so the answer
    // waits until it has closed and all it printed is read.
    const ended = () => {
      submitting.stop();
    };
    signal.addEventListener("abort", ended, { once: true });
    client.onData((chunk) => {
      output = (output + chunk).slice(-outputLimit);
      if (submitting.stopping || !asksForTrust(shownLines(output))) return;
      checkout.keep();
      submitting.stop();
      resolve(untrusted(checkout));
    });
    client.onExit(({ exitCode }) => {
      signal.removeEventListener("abort", ended);
      const lines = shownLines(output);
      const created = createdSession(lines, !submitting.stopping);
      if (created !== undefined || exitCode === 0 || submitting.stopping)
        resolve(created?.address ?? uncertain(signal));
      else
        resolve({
          kind: "failed",
          reason: "refused",
          explanation: `Claude Code refused to start a cloud session, so nothing was submitted. ${new HostOperationFailure(lines.join(" ").slice(-300)).message}`,
        });
      submitting.closed();
    });
  });
}

export async function launchClaudeCloud(
  source: PublishedSource,
  request: StoryLaunchRequest,
  cloud: CloudSubmission | undefined,
  signal: AbortSignal,
  record: LaunchRecording | undefined,
): Promise<HostLaunch> {
  const input = claudeInstruction(request, cloud?.instruction);
  if (!record || !cloud || input === undefined)
    throw new Error(
      "Claude Code cloud needs a verified published checkout and independent recording.",
    );
  const { checkout } = cloud;
  const folder = { path: checkout.path, shown: checkout.path };
  if (await claudeExecutableMissing(folder, process.env))
    return {
      kind: "failed",
      reason: "not-installed",
      explanation: missingClaude,
    };
  signal.throwIfAborted();
  const result = await submitted(checkout, input, signal);
  if ("kind" in result) return result;
  const session: ClaudeCloudSession = {
    host: "claude",
    location: "cloud",
    ...result,
    name: launchSessionName(source, request),
  };
  await record.session(session, { state: "confirmed", instruction: input });
  return { kind: "launched", session, sessionState: { kind: "unknown" } };
}
