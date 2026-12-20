// Codex CLI cloud events identify a thread before they confirm the turn.
// Only confirmation creates a dashboard session. Its subsequent activity
// and the workflow's Git publications are independent of the CLI exit.
import { randomUUID } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import { createInterface } from "node:readline";
import { z } from "zod";
import type { CodexSession } from "../../../src/agentLaunch.ts";
import type { PublishedSource } from "../../../src/publishedSource.ts";
import { developerShellEnvironment } from "../../developerShellEnvironment.ts";
import {
  HostOperationFailure,
  launchSessionName,
  type HostLaunch,
} from "../../hostLaunch.ts";
import type { LaunchRecording } from "../../launchRecording.ts";
import type { SubmissionCheckout } from "../../submissionCheckout.ts";
import { inOwnRepository } from "../../submissionContents.ts";
import { storyInput, type StoryInput } from "./input.ts";

// Keep draining the JSON stream while the hosted turn runs. When the
// dashboard closes, retire its own CLI clients, never the saved threads.
const clients = new Set<ChildProcess>();
const closeGraceMs = 2_000;
export function closeCloudClients() {
  for (const client of clients) {
    client.kill();
    // One that stays must not keep its checkout, and so this server, open.
    const force = setTimeout(() => {
      client.kill("SIGKILL");
      client.stdout?.destroy();
      client.stderr?.destroy();
    }, closeGraceMs);
    client.once("close", () => {
      clearTimeout(force);
    });
  }
  clients.clear();
}

const cloudEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("thread.started"), thread_id: z.uuid() }),
  z.object({ type: z.literal("turn.started") }),
  z.object({ type: z.literal("error"), message: z.string() }),
  z.object({
    type: z.literal("turn.failed"),
    error: z.object({ message: z.string() }),
  }),
]);

function submission(
  checkout: SubmissionCheckout,
  input: string,
  signal: AbortSignal,
): Promise<{ thread: string } | Exclude<HostLaunch, { kind: "launched" }>> {
  return new Promise((resolve) => {
    const client = spawn("codex", ["exec", "--cloud", "--json", input], {
      cwd: checkout.path,
      env: inOwnRepository(developerShellEnvironment(process.env)),
      stdio: ["ignore", "pipe", "pipe"],
    });
    clients.add(client);
    checkout.heldUntil(
      new Promise((released) => {
        client.once("close", () => {
          clients.delete(client);
          released();
        });
      }),
    );
    const lines = createInterface({ input: client.stdout });
    let thread: string | undefined;
    let detail = "";
    const abort = () => {
      client.kill();
      unconfirmed("The cloud launch wait ended.");
    };
    const finish = () => {
      signal.removeEventListener("abort", abort);
      client.off("close", closed);
      lines.removeAllListeners("line");
      lines.close();
      client.stdout.resume();
      client.stderr.resume();
    };
    const unconfirmed = (message: string) => {
      finish();
      resolve({
        kind: "uncertain",
        reason: signal.aborted ? "timed-out" : "unconfirmed",
        explanation: `Codex Cloud did not confirm the first input. Check ${thread ?? "cloud history"} before retrying. ${new HostOperationFailure(message).message}`,
      });
    };
    const closed = () => {
      unconfirmed(detail);
    };
    signal.addEventListener("abort", abort, { once: true });
    client.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      detail = (detail + chunk).slice(-500);
    });
    client.once("error", (error) => {
      finish();
      resolve({
        kind: "failed",
        reason: "refused",
        explanation: `Cannot start Codex Cloud. ${error.message}`,
      });
    });
    client.once("close", closed);
    lines.on("line", (line) => {
      let raw: unknown;
      try {
        raw = JSON.parse(line);
      } catch {
        return;
      }
      const event = cloudEvent.safeParse(raw).data;
      if (!event) return;
      if (event.type === "thread.started") {
        thread = event.thread_id;
      } else if (event.type === "turn.started") {
        if (!thread) {
          unconfirmed("Missing cloud thread ID.");
          return;
        }
        finish();
        resolve({ thread });
      } else {
        const message =
          event.type === "error" ? event.message : event.error.message;
        finish();
        resolve({
          kind: "failed",
          reason: "refused",
          explanation: `Codex Cloud refused the first input. ${new HostOperationFailure(message).message}`,
        });
      }
    });
  });
}

export async function launchCloud(
  source: PublishedSource,
  request: StoryInput,
  checkout: SubmissionCheckout | undefined,
  signal: AbortSignal,
  record: LaunchRecording | undefined,
): Promise<HostLaunch> {
  if (!record || !request.cloudRevision || !checkout || request.reporting)
    throw new Error(
      "Codex Cloud needs a verified published checkout and independent recording.",
    );
  const target = `origin/${source.ref}`;
  const execution = request.workflow === "execution";
  const required = execution
    ? "queued, Ready and eligible with its Trunk Mode plan"
    : "queued";
  const authority = execution
    ? `I authorize creation of a hosted workspace, one Take, execution, delivery and wrap-up on ${target} for this story only. No assignment exists yet. Use stable publisher ID codex-cloud.${randomUUID()}. Use the configured CI checks. Report the Take and completion receipts or any blocker.`
    : `I authorize creation of a hosted workspace, one Preparing announcement, preparation landing and release on ${target} for this story only. No execution.`;
  const input = storyInput(
    request,
    [
      "Run the installed tracked workflow in Codex Cloud.",
      `Before mutation verify the GitHub origin is ${source.repository}, fetched ${target} is ${request.cloudRevision}, and ${request.identity} is ${required} there. Stop on mismatch.`,
      authority,
    ].join(" "),
  );
  signal.throwIfAborted();
  const result = await submission(checkout, input, signal);
  if (!("thread" in result)) return result;
  const session: CodexSession = {
    host: "codex",
    location: "cloud",
    sessionId: result.thread,
    name: launchSessionName(source, request),
  };
  await record.session(session, { state: "confirmed", instruction: input });
  return { kind: "launched", session, sessionState: { kind: "unknown" } };
}
