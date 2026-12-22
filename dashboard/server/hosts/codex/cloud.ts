// The dashboard records the native thread at opening-turn acknowledgment.
// A later refusal of that turn stays on the kept session.
import { spawn } from "node:child_process";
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
import type { CloudSubmission } from "../../cloudSubmission.ts";
import type { LaunchRecording } from "../../launchRecording.ts";
import type { SubmissionCheckout } from "../../submissionCheckout.ts";
import { hostedOutcomeInstruction } from "./hostedOutcomeInstruction.ts";
import { SubmissionClients } from "../../submissionClients.ts";
import { inOwnRepository } from "../../submissionContents.ts";
import { storyInput, type StoryInput } from "./input.ts";

// Keep draining the JSON stream while the hosted turn runs. When the
// dashboard closes, retire its own CLI clients, never the saved threads.
const clients = new SubmissionClients();
export function closeCloudClients() {
  clients.stopAll();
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
  checkout: SubmissionCheckout,
  args: string[],
  signal: AbortSignal,
): Promise<
  | { thread: string; openingFailure: Promise<string | undefined> }
  | Exclude<HostLaunch, { kind: "launched" }>
> {
  return new Promise((resolve) => {
    const client = spawn("codex", args, {
      cwd: checkout.path,
      env: inOwnRepository(developerShellEnvironment(process.env)),
      stdio: ["ignore", "pipe", "pipe"],
    });
    const submitting = clients.follow(checkout, (forced) => {
      client.kill(forced);
      if (forced === undefined) return;
      client.stdout.destroy();
      client.stderr.destroy();
    });
    client.once("close", () => {
      submitting.closed();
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
  cloud: CloudSubmission | undefined,
  signal: AbortSignal,
  record: LaunchRecording | undefined,
): Promise<HostLaunch> {
  if (!record || !cloud || request.reporting)
    throw new Error(
      "Codex Cloud needs a verified published checkout and independent recording.",
    );
  const hostedOutcome = await hostedOutcomeInstruction(source, request, signal);
  const instruction = hostedOutcome
    ? `${cloud.instruction}\n\n${hostedOutcome.instruction}`
    : cloud.instruction;
  const input = storyInput(request, instruction);
  signal.throwIfAborted();
  const args = ["exec", "--cloud", "--json"];
  if (request.model !== undefined) args.push("--model", request.model);
  if (request.effort !== undefined) args.push("--effort", request.effort);
  args.push(input);
  const result = await submission(cloud.checkout, args, signal);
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
