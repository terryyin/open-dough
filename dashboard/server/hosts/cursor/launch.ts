// One Cursor session in the dashboard workspace. The dashboard chooses the
// session id. An instruction then starts one kept terminal client in the
// machine-local Cursor runner, `cursor-agent --session-id <id> --cwd <path>`
// plus `--model` only when one was chosen and `--reasoning-effort` only when
// one was chosen, then `--verbatim -- <prompt>`. This process does not spawn
// that agent. The opening instruction is that positional initial prompt.
// The record stays uncertain until the screen is ready for that session, and the client
// exiting does not accept it. The launch returns once the client is running
// and the first screen has been judged, or the launch wait aborts while keep
// is still open — that abort answers uncertain/timed-out for unconfirmed
// instruction delivery and does not kill the client. Acceptance of a later
// screen is recorded after the return. An unattached session with no
// instruction still keeps the id and starts no client. The stored resume
// command is `cursor-agent --cwd <path> --resume <id>` and never carries
// `--model`, and Default omits it. A blank start with a chosen model or
// reasoning effort is
// refused before a client starts: no run would apply it. An images-only
// start or a follow-up is not blank: its first prompt is the attached-images
// list or the follow-up's context, so a chosen model is admitted. A chosen
// model first establishes its session configuration scope
// (./sessionScope.ts), cloned from the developer's current Cursor
// configuration and recorded on the continuation, and the first client is
// kept with that scope; when the scope cannot be established the launch is
// refused before a client starts rather than run against the shared
// configuration. Default launches create no scope. No worktree, trust, or
// approval flag is passed. When the runner cannot be reached, no
// `cursor-agent` is started.

import { randomUUID } from "node:crypto";
import { isCloudRequest } from "../../../src/agentLaunch.ts";
import type { CursorSession, FirstInput } from "../../../src/launchRecord.ts";
import { hostName, shellCommand } from "../../../src/sessionCapabilities.ts";
import type { LaunchHost } from "../../launchHosts.ts";
import { launchSessionName, type HostLaunch } from "../../hostLaunch.ts";
import { cursorAgent } from "./exec.ts";
import {
  aborted,
  keptClientTimedOut,
  sessionEndedExplanation,
  missingLaunchPath,
  runnerUnreachable,
  timedOut,
  untilAbort,
} from "./launchOutcomes.ts";
import { cursorBlankModelExplanation, cursorPrompt } from "./prompt.ts";
import {
  establishCursorSessionScope,
  removeCursorSessionScope,
} from "./sessionScope.ts";
import { setRecordPendingInputExplanation } from "../../launchRecordStore.ts";
import {
  cursorCreateFlags,
  cursorInitialPromptArgs,
  cursorResumeFlags,
} from "./command.ts";
import { currentCursorRunnerPort } from "./runnerCurrent.ts";
import { keepCursorClient } from "./runnerClient.ts";
import { terminalHandoffRequested } from "../../terminalHandoff.ts";
import { cursorTerminalSize } from "./terminal.ts";
import { launchCursorCloud } from "./cloud.ts";

export const launchCursor: LaunchHost["launch"] = async (
  source,
  request,
  folder,
  signal,
  established,
  record,
  submission,
): Promise<HostLaunch> => {
  if (isCloudRequest(request))
    return launchCursorCloud(source, request, submission, signal, record);
  if (record === undefined) {
    throw new Error("Durable launch recording is required.");
  }
  const prompt = cursorPrompt(request, established?.handoff);
  const chosenModel = request.model;
  const chosenEffort = request.effort;
  // Only a blank unattached session has no prompt. Any other missing prompt
  // is refused before a client starts, so a skill launch is never recorded empty.
  if (prompt === undefined && request.workflow !== "ad-hoc") {
    return {
      kind: "failed",
      reason: "unavailable",
      explanation: `${hostName("cursor")} was not given a first prompt. Nothing was launched.`,
    };
  }
  if (
    prompt === undefined &&
    (chosenModel !== undefined || chosenEffort !== undefined)
  ) {
    return {
      kind: "failed",
      reason: "refused",
      explanation: cursorBlankModelExplanation,
    };
  }
  const workspace = established?.workspace.path ?? folder.path;
  // A chosen model establishes its scope before the client starts, so Cursor's
  // persistence lands in the scope from the first turn. Failure refuses
  // here rather than launching against the shared configuration.
  const configScope =
    chosenModel === undefined ? undefined : await establishCursorSessionScope();
  if (chosenModel !== undefined && configScope === undefined) {
    return {
      kind: "failed",
      reason: "unavailable",
      explanation: `${hostName("cursor")}'s current configuration could not be copied into a configuration for this session, so the chosen model was not started. Check your ${hostName("cursor")} configuration, then start again. Nothing was launched.`,
    };
  }
  const abandonScope = async (): Promise<void> => {
    if (configScope !== undefined) {
      await removeCursorSessionScope(configScope).catch(() => undefined);
    }
  };
  if (aborted(signal)) {
    await abandonScope();
    return timedOut(undefined);
  }
  // A prompted start needs a runner before any session is recorded. An
  // unreachable runner starts nothing, matching a launch that never began.
  if (prompt !== undefined && (await currentCursorRunnerPort()) === undefined) {
    await abandonScope();
    return runnerUnreachable();
  }
  const sessionId = randomUUID();
  const session: CursorSession = {
    host: "cursor",
    sessionId,
    name: launchSessionName(source, request),
    continuation: {
      workspace,
      args: [cursorAgent, ...cursorResumeFlags(workspace, sessionId)],
      ...(configScope === undefined ? {} : { configScope }),
    },
  };
  // Blank keeps the id and starts no client. A prompt stays uncertain until
  // the started session's screen is ready.
  const first: FirstInput =
    prompt === undefined
      ? { state: "not-requested", intent: "blank" }
      : {
          state: "uncertain",
          instruction: prompt,
          explanation: `${hostName("cursor")} has not confirmed the first prompt. Continue the recorded session before starting again.`,
        };
  try {
    await record.session(session, first);
  } catch {
    await abandonScope();
    return {
      kind: "uncertain",
      reason: "unconfirmed",
      explanation: `The dashboard chose session ${session.sessionId}, and could not save it. No prompt was submitted. Continue with \`${shellCommand(session.continuation.args)}\`.`,
    };
  }
  if (prompt === undefined) {
    return { kind: "launched", session, sessionState: { kind: "unknown" } };
  }
  if (aborted(signal)) return timedOut(session);
  // Start session opens a terminal for this client. The follow-up prompt
  // keeps that process, including when this launch does not open a terminal.
  const attachTerminal = terminalHandoffRequested();
  const kept = keepCursorClient({
    command: cursorAgent,
    args: [
      ...cursorCreateFlags(workspace, session.sessionId),
      ...(chosenModel === undefined ? [] : ["--model", chosenModel]),
      ...(chosenEffort === undefined
        ? []
        : ["--reasoning-effort", chosenEffort]),
      ...cursorInitialPromptArgs(prompt),
    ],
    cwd: workspace,
    cols: cursorTerminalSize.cols,
    rows: cursorTerminalSize.rows,
    sourceId: source.id,
    session,
    ...(configScope === undefined ? {} : { configScope }),
    instruction: prompt,
    initialPrompt: true,
    ...(attachTerminal ? { handoff: true } : {}),
  });
  const outcome = await Promise.race([
    kept,
    untilAbort(signal).then(() => "aborted" as const),
  ]);
  if (outcome === "aborted") {
    return keptClientTimedOut(source.id, session);
  }
  if (outcome.kind !== "kept" && outcome.kind !== "already-held") {
    if (outcome.kind === "unreachable") {
      return runnerUnreachable();
    }
    if (outcome.kind === "missing") {
      return missingLaunchPath(workspace);
    }
    if (outcome.kind === "exited") {
      const explanation = sessionEndedExplanation(outcome.text);
      await setRecordPendingInputExplanation(source.id, session, explanation);
      return {
        kind: "uncertain",
        reason: "unconfirmed",
        explanation,
      };
    }
    return {
      kind: "uncertain",
      reason: "unconfirmed",
      explanation: `${hostName("cursor")} kept session ${session.sessionId}. The first prompt was not confirmed. Continue with \`${shellCommand(session.continuation.args)}\`.`,
    };
  }
  return { kind: "launched", session, sessionState: { kind: "unknown" } };
};
