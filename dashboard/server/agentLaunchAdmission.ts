// Local admission for launch, continuation, update-worktree, reconciliation,
// verification, recovery and session actions.

import { sessionAttachmentEndpoint } from "../src/agentTerminal.ts";
import { sessionBranchEntryEndpoint } from "../src/sessionBranchResult.ts";
import {
  landingEndpoint,
  landingPrepareEndpoint,
} from "./launchLandingAdmission.ts";
import { refuseForgedCloudRequest } from "./cloudLaunchAdmission.ts";
import { completionEndpoint } from "./completionReporting.ts";
import {
  admitLaunchSettings,
  hostOptionsRequest,
  type AdmittedHostOptions,
} from "./launchSettingsAdmission.ts";
import { launchHostOptionsEndpoint } from "../src/launchHostOptions.ts";
import { cursorRunnerSessionsEndpoint } from "../src/cursorRunnerSessions.ts";
import { launchHost } from "./launchHosts.ts";
import type { IncomingMessage } from "node:http";
import {
  agentAcceptEndpoint,
  agentContinueEndpoint,
  agentLaunchEndpoint,
  agentLaunchRequestSchema,
  agentNoSessionEndpoint,
  agentReconciledEndpoint,
  agentUpdateWorktreeEndpoint,
  agentVerifyEndpoint,
  attemptRequestSchema,
  launchKindName,
  type AgentLaunchRequest,
  type LaunchRecord,
} from "../src/agentLaunch.ts";
import { agentDeleteEndpoint } from "../src/deleteRecord.ts";
import { agentDoneEndpoint } from "../src/doneMark.ts";
import { agentReadEndpoint } from "../src/readMark.ts";
import { agentRecoverEndpoint } from "../src/sessionRecovery.ts";
import { agentStopEndpoint } from "../src/sessionStop.ts";
import {
  redirectsReorderConflict,
  withReorderConflictPolicy,
} from "../src/reorderConflictRequest.ts";
import type { CompletionReport } from "../src/completionReport.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { AgentLaunches } from "./agentLaunches.ts";
import type { AdmittedAttempt } from "./launchAttemptAnswer.ts";
import { withSelectedOptions } from "./launchOptions.ts";
import { withSessionPolicy } from "./launchSessionPolicy.ts";
import { RefusedRequest, verifyLocalOrigin } from "./localOrigin.ts";
import { executionCheckout } from "./executionCheckout.ts";
import { type LocalFolder } from "./localFolder.ts";
import { jsonBody } from "./jsonRequestBody.ts";
import {
  deleteRequest,
  doneRequest,
  knownSource,
  readRequest,
  recoverRequest,
  stopRequest,
} from "./sessionAdmission.ts";
import {
  launchExactReads,
  type LaunchExactAdmitted,
} from "./launchExactReads.ts";
import { sessionsRequest, type AdmittedSessions } from "./sessionsAdmission.ts";
import { automaticStartMessageReadEndpoint } from "../src/automaticStartMessage.ts";
import {
  automaticStartMessageReadRequest,
  type AdmittedAutomaticStartMessageRead,
} from "./automaticStartMessageReadMark.ts";

export type Admitted =
  | AdmittedSessions
  | { readonly kind: "drain" }
  | { readonly kind: "cursor-sessions" }
  | AdmittedHostOptions
  | LaunchExactAdmitted
  | AdmittedAutomaticStartMessageRead
  | {
      // Answered once the launch is accepted.
      readonly kind: "accept";
      readonly source: PublishedSource;
      readonly request: AgentLaunchRequest;
    }
  | AdmittedAttempt
  | {
      readonly kind: "done";
      readonly source: PublishedSource;
      readonly record: LaunchRecord;
      readonly folder: LocalFolder;
    }
  | {
      readonly kind: "delete";
      readonly source: PublishedSource;
      readonly record: LaunchRecord;
    }
  | {
      readonly kind: "recover";
      readonly source: PublishedSource;
      readonly record: LaunchRecord;
    }
  | {
      readonly kind: "stop";
      readonly source: PublishedSource;
      readonly record: LaunchRecord;
      readonly folder: LocalFolder;
    }
  | {
      // A read mark on a session whose report is unread.
      readonly kind: "read";
      readonly source: PublishedSource;
      readonly record: LaunchRecord & {
        readonly completion: CompletionReport;
      };
    };

// A request about one of the project's kept attempts.
async function attemptRequest(
  req: IncomingMessage,
  kind: AdmittedAttempt["kind"],
): Promise<AdmittedAttempt> {
  const parsed = attemptRequestSchema.safeParse(await jsonBody(req));
  if (!parsed.success) {
    throw new RefusedRequest(400, `The ${kind} request is malformed.`);
  }
  return {
    kind,
    source: knownSource(parsed.data.source),
    attempt: parsed.data.attempt,
  };
}

export function admittedLaunchRequest(value: unknown): AgentLaunchRequest {
  const parsed = agentLaunchRequestSchema.safeParse(value);
  if (!parsed.success) {
    throw new RefusedRequest(400, "The launch request is malformed.");
  }
  const request = parsed.data;
  refuseForgedCloudRequest(request, value);
  if (request.workflow !== "ad-hoc") return request;
  // Maintenance marks, resolved follow-up context and attached note versions
  // are server-owned; a reorder conflict directs its session alone.
  if (
    request.maintenance !== undefined ||
    redirectsReorderConflict(request) ||
    request.followUp?.context !== undefined ||
    request.followUp?.storyIdentity !== undefined ||
    (request.followUp !== undefined &&
      "notes" in request.followUp &&
      request.followUp.notes !== undefined)
  ) {
    throw new RefusedRequest(400, "The launch request is malformed.");
  }
  return withReorderConflictPolicy(request);
}

export async function acceptLaunchRequest(value: unknown): Promise<Admitted> {
  const request = admittedLaunchRequest(value);
  const source = knownSource(request.source);
  const host = launchHost(request.host);
  if (host === undefined) {
    throw new RefusedRequest(
      400,
      `${launchKindName(request.workflow)} cannot be launched in this host.`,
    );
  }
  const project = executionCheckout(source);
  await admitLaunchSettings(request, host);
  const selected = await withSelectedOptions(request, project);
  return {
    kind: "accept",
    source,
    request: await withSessionPolicy(selected, project),
  };
}

async function launchRequest(req: IncomingMessage): Promise<Admitted> {
  return acceptLaunchRequest(await jsonBody(req));
}

// The requests only a POST may make, by path.
const postRequests = new Map<
  string,
  (req: IncomingMessage, launches: AgentLaunches) => Promise<Admitted>
>([
  ["/__agent-launch/drain", () => Promise.resolve({ kind: "drain" })],
  [agentDoneEndpoint, doneRequest],
  [agentReadEndpoint, readRequest],
  [automaticStartMessageReadEndpoint, automaticStartMessageReadRequest],
  [agentDeleteEndpoint, deleteRequest],
  [agentRecoverEndpoint, recoverRequest],
  [agentStopEndpoint, stopRequest],
  [agentAcceptEndpoint, launchRequest],
  [agentContinueEndpoint, (req) => attemptRequest(req, "continue")],
  [agentReconciledEndpoint, (req) => attemptRequest(req, "reconciled")],
  [agentVerifyEndpoint, (req) => attemptRequest(req, "verify")],
  [agentNoSessionEndpoint, (req) => attemptRequest(req, "no-session")],
  [
    agentUpdateWorktreeEndpoint,
    (req) => attemptRequest(req, "update-worktree"),
  ],
]);

// Every path whose requests this boundary admits or refuses.
export const launchBoundaryPaths: ReadonlySet<string> = new Set([
  completionEndpoint,
  sessionBranchEntryEndpoint,
  sessionAttachmentEndpoint,
  landingEndpoint,
  landingPrepareEndpoint,
  launchHostOptionsEndpoint,
  agentLaunchEndpoint,
  ...launchExactReads.keys(),
  cursorRunnerSessionsEndpoint,
  ...postRequests.keys(),
]);

export async function admitted(
  req: IncomingMessage,
  url: URL,
  launches: AgentLaunches,
): Promise<Admitted> {
  verifyLocalOrigin(req);
  const exactRead = launchExactReads.get(url.pathname);
  if (exactRead !== undefined) {
    if (req.method !== "GET")
      throw new RefusedRequest(405, "Only GET is accepted here.");
    return exactRead(url);
  }
  const postOnly = postRequests.get(url.pathname);
  if (postOnly !== undefined) {
    if (req.method !== "POST") {
      throw new RefusedRequest(405, "Only POST is accepted here.");
    }
    return postOnly(req, launches);
  }
  if (req.method !== "GET") {
    throw new RefusedRequest(405, "Only GET is accepted here.");
  }
  if (url.pathname === launchHostOptionsEndpoint)
    return hostOptionsRequest(url);
  if (url.pathname === cursorRunnerSessionsEndpoint) {
    return { kind: "cursor-sessions" };
  }
  return sessionsRequest(url, req.headers);
}

export { admittedAttach } from "./terminalAdmission.ts";
