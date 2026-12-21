// The browser's requests to the local launch boundary
// (`../server/launchBoundary.ts`): an ordinary same-origin JSON POST that
// asks the launch owner to accept a launch, or to continue a kept attempt
// that needs reconciliation, or to note that a settled attempt reconciled with
// published state, or to verify an uncertain launch, and a GET of the
// Cursor runner's sessions; the GET of the machine's sessions is
// `./machineSessionsReads.ts`, requests about one recorded session are
// `./sessionRecordRequests.ts`, and the wait for an accepted attempt to change
// is `./attemptChangeWaits.ts`. A launch request answers
// once the owner accepted it, or with what was answered before anything was
// accepted; a refusal answers an error the boundary explains. What it answers
// crossed a process/HTTP boundary, so it is checked as external input. When
// no acceptance answer can be trusted, the launch may or may not have been
// accepted and started, and the answer says so.

import { z } from "zod";
import {
  acceptanceSchema,
  agentAcceptEndpoint,
  agentContinueEndpoint,
  agentNoSessionEndpoint,
  agentReconciledEndpoint,
  agentUpdateWorktreeEndpoint,
  agentVerifyEndpoint,
  type Acceptance,
  type AgentLaunchRequest,
  type AttemptObservation,
  type VerifiedAnswer,
  verifiedAnswerSchema,
} from "./agentLaunch.ts";
import {
  cursorRunnerSessionsEndpoint,
  runningCursorSessionsSchema,
  type RunningCursorSessions,
} from "./cursorRunnerSessions.ts";
import { cloudSessionsHint } from "./cloudStory.ts";
import { isCloudRequest } from "./launchRequest.ts";
import { hostDescription } from "./hostDescription.ts";
import {
  terminalHandoffAttach,
  terminalHandoffHeader,
} from "./agentTerminal.ts";

export const refusal = z.object({ error: z.string().min(1) });

// An ordinary same-origin JSON POST.
export const postJson = (
  endpoint: string,
  body: unknown,
  headers?: Readonly<Record<string, string>>,
) =>
  fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

// What names a kept attempt to the boundary.
const attemptReference = (attempt: AttemptObservation) => ({
  source: attempt.request.source,
  attempt: attempt.id,
});

// Why nothing was, or may not have been, launched. The boundary's reason
// categories are not needed by the card.
export type LaunchProblem = {
  readonly kind: "failed" | "uncertain";
  readonly explanation: string;
};

// What asking for a launch answers the page: the attempt the local service
// accepted, or a launch problem (`unacknowledged` when no answer could be
// trusted, so the service may have accepted it); or, for its dialog, the
// execution checkout's existing changes to confirm before anything starts.
export type AcceptanceAnswer =
  | Extract<
      Acceptance,
      {
        readonly kind:
          "accepted" | "existing-changes" | "base-ci" | "stop-unconfirmed";
      }
    >
  | (LaunchProblem & { readonly unacknowledged?: true });

function noTrustedAnswer(
  what: string,
  request: AgentLaunchRequest,
): AcceptanceAnswer {
  const hint = isCloudRequest(request)
    ? cloudSessionsHint(request.host)
    : hostDescription(request.host).uncertaintyHint;
  return {
    kind: "uncertain",
    unacknowledged: true,
    explanation: `The local dashboard server ${what}, so the launch may or may not have been accepted and its session may or may not have started.${hint === undefined ? "" : ` ${hint}`}`,
  };
}

export function requestAgentAcceptance(
  request: AgentLaunchRequest,
  // The page will open the terminal for this launch, as Start session does
  // for a start with nothing typed. The server then keeps that Cursor client
  // until the socket joins.
  attachTerminal = false,
): Promise<AcceptanceAnswer> {
  return askAcceptance(agentAcceptEndpoint, request, request, attachTerminal);
}

// Asks the local service to continue the project's kept attempt that needs
// reconciliation, answered as a launch is.
export function requestAttemptContinuation(
  attempt: AttemptObservation,
): Promise<AcceptanceAnswer> {
  return askAcceptance(
    agentContinueEndpoint,
    attemptReference(attempt),
    attempt.request,
  );
}

// Applies the verified release updater to the attempt's launch worktree, then
// continues that same attempt. A refused update does not launch.
export function requestUpdateWorktreeAndRetry(
  attempt: AttemptObservation,
): Promise<AcceptanceAnswer> {
  return askAcceptance(
    agentUpdateWorktreeEndpoint,
    attemptReference(attempt),
    attempt.request,
  );
}

async function askAcceptance(
  endpoint: string,
  body: unknown,
  request: AgentLaunchRequest,
  attachTerminal = false,
): Promise<AcceptanceAnswer> {
  let response: Response;
  try {
    response = await postJson(
      endpoint,
      body,
      attachTerminal
        ? { [terminalHandoffHeader]: terminalHandoffAttach }
        : undefined,
    );
  } catch {
    return noTrustedAnswer("could not be reached", request);
  }
  const answered: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    // A refusal happens before anything is accepted.
    const refused = refusal.safeParse(answered);
    return refused.success
      ? {
          kind: "failed",
          explanation: `${refused.data.error} Nothing was launched.`,
        }
      : noTrustedAnswer(`answered HTTP ${String(response.status)}`, request);
  }
  const answer = acceptanceSchema.safeParse(answered);
  return answer.success
    ? answer.data
    : noTrustedAnswer(
        "answered in a shape this dashboard does not understand",
        request,
      );
}

// Notes with the local service that a settled attempt reconciled with the
// published state this page shows, so every page on this machine reads it
// so. Whatever it answers, or none, changes nothing on this page.
export async function noteAttemptReconciled(
  attempt: AttemptObservation,
): Promise<void> {
  try {
    await postJson(agentReconciledEndpoint, attemptReference(attempt));
  } catch {
    // Another page judges it again.
  }
}

// Asks the local service to settle a story attempt whose launch is uncertain
// from its host's own session listing: the attempt as settled, or why it
// stays unresolved, including when no trustworthy answer came.
export const requestLaunchVerification = (attempt: AttemptObservation) =>
  askSettlement(agentVerifyEndpoint, attempt);

// Tells the local service that the developer found no session of an
// unconfirmed cloud start, answered as a verification is.
export const requestNoSession = (attempt: AttemptObservation) =>
  askSettlement(agentNoSessionEndpoint, attempt);

async function askSettlement(
  endpoint: string,
  attempt: AttemptObservation,
): Promise<VerifiedAnswer> {
  const unanswered = (what: string): VerifiedAnswer => ({
    kind: "unresolved",
    explanation: `The local dashboard server ${what}, so whether this launch started its session is still not known.`,
  });
  try {
    const response = await postJson(endpoint, attemptReference(attempt));
    const answered: unknown = await response.json().catch(() => undefined);
    if (!response.ok) {
      const refused = refusal.safeParse(answered);
      return refused.success
        ? { kind: "unresolved", explanation: refused.data.error }
        : unanswered(`answered HTTP ${String(response.status)}`);
    }
    const answer = verifiedAnswerSchema.safeParse(answered);
    return answer.success
      ? answer.data
      : unanswered("answered in a shape this dashboard does not understand");
  } catch {
    return unanswered("could not be reached");
  }
}

// Whether the Cursor runner is running, and the sessions it holds. Undefined
// when no trustworthy answer came. This read starts no agent.
export async function readRunningCursorSessions(): Promise<
  RunningCursorSessions | undefined
> {
  try {
    const response = await fetch(cursorRunnerSessionsEndpoint);
    if (!response.ok) return undefined;
    const answer = runningCursorSessionsSchema.safeParse(await response.json());
    return answer.success ? answer.data : undefined;
  } catch {
    return undefined;
  }
}
