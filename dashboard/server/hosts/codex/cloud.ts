// The dashboard records the native thread at opening-turn acknowledgment.
// A later refusal of that turn stays on the kept session.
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
import type { LocalFolder } from "../../localFolder.ts";
import { hostedOutcomeInstruction } from "./hostedOutcomeInstruction.ts";
import { storyInput, type StoryInput } from "./input.ts";

// Keep draining the JSON stream while the hosted turn runs. When the
// dashboard closes, retire its own CLI clients, never the saved threads.
const clients = new Set<ChildProcess>();
export function closeCloudClients() {
  for (const client of clients) client.kill();
  clients.clear();
}

const cloudEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("thread.started"), thread_id: z.uuid() }),
  z.object({ type: z.literal("turn.started") }),
  z.object({ type: z.literal("turn.completed") }),
  z.object({ type: z.literal("error"), message: z.string() }),
  z.object({
    type: z.literal("turn.failed"),
    error: z.object({ message: z.string() }),
  }),
]);

function submission(
  cwd: string,
  args: string[],
  signal: AbortSignal,
): Promise<
  | { thread: string; openingFailure: Promise<string | undefined> }
  | Exclude<HostLaunch, { kind: "launched" }>
> {
  return new Promise((resolve) => {
    const client = spawn("codex", args, {
      cwd,
      env: developerShellEnvironment(process.env),
      stdio: ["ignore", "pipe", "pipe"],
    });
    clients.add(client);
    client.once("close", () => {
      clients.delete(client);
    });
    const lines = createInterface({ input: client.stdout });
    let reportOpeningFailure: (explanation?: string) => void;
    const openingFailure = new Promise<string | undefined>((settled) => {
      reportOpeningFailure = settled;
    });
    let thread: string | undefined;
    let detail = "";
    let acknowledged = false;
    const abort = () => {
      client.kill();
      unconfirmed("The cloud launch wait ended.");
    };
    const finish = (failure?: string) => {
      signal.removeEventListener("abort", abort);
      client.off("close", closed);
      lines.removeAllListeners("line");
      lines.close();
      client.stdout.resume();
      client.stderr.resume();
      reportOpeningFailure(failure);
    };
    const unconfirmed = (message: string) => {
      finish();
      resolve({
        kind: "uncertain",
        reason: signal.aborted ? "timed-out" : "unconfirmed",
        explanation: `Codex Cloud did not confirm the first input. Check ${thread ?? "cloud history"} before retrying. ${new HostOperationFailure(message).message}`,
      });
    };
    const refused = (explanation: string) => {
      finish();
      resolve({ kind: "failed", reason: "refused", explanation });
    };
    const closed = (code: number | null) => {
      if (acknowledged) finish();
      else if (code === 2 && thread === undefined)
        refused(
          `Cannot start Codex Cloud. ${new HostOperationFailure(detail).message}`,
        );
      else unconfirmed(detail);
    };
    signal.addEventListener("abort", abort, { once: true });
    client.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      detail = (detail + chunk).slice(-500);
    });
    client.once("error", (error) => {
      refused(
        `Cannot start Codex Cloud. ${new HostOperationFailure(error.message).message}`,
      );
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
      if (acknowledged) {
        if (event.type === "turn.failed") {
          finish(
            `Codex Cloud's opening turn failed. ${new HostOperationFailure(event.error.message).message}`,
          );
        } else if (event.type === "turn.completed") finish();
        return;
      }
      if (event.type === "thread.started") {
        thread = event.thread_id;
      } else if (event.type === "turn.started") {
        if (!thread) {
          unconfirmed("Missing cloud thread ID.");
          return;
        }
        acknowledged = true;
        signal.removeEventListener("abort", abort);
        resolve({ thread, openingFailure });
      } else if (event.type === "error" || event.type === "turn.failed") {
        const message =
          event.type === "error" ? event.message : event.error.message;
        refused(
          `Codex Cloud refused the first input. ${new HostOperationFailure(message).message}`,
        );
      }
    });
  });
}

export async function launchCloud(
  source: PublishedSource,
  request: StoryInput,
  folder: LocalFolder,
  signal: AbortSignal,
  record: LaunchRecording | undefined,
): Promise<HostLaunch> {
  if (!record || !request.cloudRevision || request.reporting)
    throw new Error(
      "Codex Cloud needs a verified published revision and independent recording.",
    );
  const target = `origin/${source.ref}`;
  const execution = request.workflow === "execution";
  const required = execution
    ? "queued, Ready and eligible with its Trunk Mode plan"
    : "queued";
  const authority = execution
    ? `I authorize creation of a hosted workspace, one Take, execution, delivery and wrap-up on ${target} for this story only. No assignment exists yet. Use stable publisher ID codex-cloud.${randomUUID()}. Use the configured CI checks. Report the Take and completion receipts or any blocker.`
    : `I authorize creation of a hosted workspace, one Preparing announcement, preparation landing and release on ${target} for this story only. No execution.`;
  const hostedOutcome = await hostedOutcomeInstruction(source, request, signal);
  const input = storyInput(
    request,
    [
      "Run the installed tracked workflow in Codex Cloud.",
      `Before mutation verify the GitHub origin is ${source.repository}, fetched ${target} is ${request.cloudRevision}, and ${request.identity} is ${required} there. Stop on mismatch.`,
      authority,
      hostedOutcome?.instruction ?? "",
    ]
      .filter(Boolean)
      .join("\n\n"),
  );
  signal.throwIfAborted();
  const args = ["exec", "--cloud", "--json"];
  if (request.model !== undefined) args.push("--model", request.model);
  if (request.effort !== undefined) args.push("--effort", request.effort);
  args.push(input);
  const result = await submission(folder.path, args, signal);
  if (!("thread" in result)) return result;
  const session: CodexSession = {
    host: "codex",
    location: "cloud",
    sessionId: result.thread,
    name: launchSessionName(source, request),
    ...(hostedOutcome && { hostedOutcomeReference: hostedOutcome.reference }),
  };
  await record.session(session, { state: "confirmed", instruction: input });
  void result.openingFailure
    .then((explanation) =>
      explanation === undefined
        ? undefined
        : record.openingTurnFailed(explanation),
    )
    .catch((error: unknown) => {
      console.error(
        "The Codex Cloud opening-turn failure could not be saved.",
        error,
      );
    });
  return { kind: "launched", session, sessionState: { kind: "unknown" } };
}
