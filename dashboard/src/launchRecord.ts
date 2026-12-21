// Durable native launch evidence and current session observations.
import { z } from "zod";
import {
  launchLandingSchema,
  landingReportingSchema,
} from "./launchLanding.ts";
import { completionSchema, listedReportSchema } from "./completionReport.ts";
export { completionSchema, type CompletionReport } from "./completionReport.ts";
import { recordedLaunchRequestSchema } from "./launchRequest.ts";
import {
  establishedPreparationSchema,
  establishedStartSchema,
} from "./establishedStart.ts";
export {
  assignedAgent,
  establishedPreparationSchema,
  establishedStartSchema,
  isEstablishedOneShot,
  type EstablishedContext,
  type EstablishedPreparation,
  type EstablishedStart,
} from "./establishedStart.ts";
import { hostedLaunchSchema } from "./hostedLaunch.ts";
import { establishedSessionSchema } from "./unattachedSession.ts";
import { defaultLaunchStartSchema } from "./defaultLaunchStart.ts";
import { sessionBranchEvidenceSchema } from "./sessionBranchResult.ts";
import { hostSessionSchema } from "./hostSession.ts";
export {
  hostSessionSchema,
  type ClaudeSession,
  type CodexSession,
  type CursorSession,
  type HostSession,
} from "./hostSession.ts";

export const firstInputSchema = z.object({
  // not-requested is intentional blank launch intent, never a retryable input.
  state: z.enum(["awaiting", "confirmed", "uncertain", "not-requested"]),
  // Awaiting blank materialization must never submit a saved empty turn.
  intent: z.literal("blank").optional(),
  turnId: z.string().optional(),
  // Exact launch intent retained for native history reconciliation.
  instruction: z.string().optional(),
  explanation: z.string().optional(),
});
export type FirstInput = z.infer<typeof firstInputSchema>;

// How many days this machine keeps a launch's record after its session is
// marked done.
export const launchRetentionDays = 30;

export const launchRecordSchema = z.object({
  request: recordedLaunchRequestSchema,
  session: hostSessionSchema,
  // What the launch's start established, for a workflow that has one.
  start: establishedStartSchema.optional(),
  // What a refinement launch's preparation established.
  preparation: establishedPreparationSchema.optional(),
  // What an unattached launch's start established (`./unattachedSession.ts`).
  establishedSession: establishedSessionSchema.optional(),
  // Where a default launch started (`./defaultLaunchStart.ts`).
  defaultStart: defaultLaunchStartSchema.optional(),
  launchedAt: z.iso.datetime(),
  firstInput: firstInputSchema.optional(),
  completion: completionSchema.optional(),
  // The receipt of the quiet report that found its story back in the queue.
  returnedToBacklog: z.uuid().optional(),
  landing: launchLandingSchema.optional(),
  landingReporting: landingReportingSchema.optional(),
  // Old records may still own internal refs in their saved repository.
  sessionCommits: z.object({ repository: z.string().min(1) }).optional(),
  ...sessionBranchEvidenceSchema.shape,
  // Which hosted launch a cloud session came from (`./hostedLaunch.ts`).
  hostedLaunch: hostedLaunchSchema.optional(),
  // The receipt of the report the developer marked read (`./readMark.ts`);
  // a report with any other receipt is unread while the session is not done.
  reportRead: z.uuid().optional(),
  doneAt: z.iso.datetime().optional(),
  dispositionChangedAt: z.iso.datetime().optional(),
  // Native operations may fail even though local done intent was retained.
  doneProblem: z.string().max(1_200).optional(),
  // A stop the host could not confirm, with the remaining state it named.
  // Retained until a later stop is confirmed; it blocks a replacement
  // writer in the same workspace unless explicitly overridden.
  stopUnconfirmed: z.string().max(1_200).optional(),
});

export type LaunchRecord = z.infer<typeof launchRecordSchema>;

export { establishedPlace, recordedWorkspace } from "./establishedPlace.ts";

// Native availability and activity, normalized by the host. Retained native
// conversations remain resumable. An unreadable or skipped observation
// confirms no absence. This state is never stored.
export const sessionStateSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("available"),
    availability: z.enum(["loaded", "retained"]),
    activity: z.enum([
      "working",
      "waiting",
      "review",
      "failed",
      "interrupted",
      "awaiting-instruction",
      "unknown",
    ]),
    waitingFor: z.string().optional(),
    // Host-owned provenance when native activity cannot be recognized.
    description: z.string().optional(),
    // An explicit unfamiliar native answer versus an incomplete activity read.
    unknownReason: z.enum(["unrecognized", "incomplete"]).optional(),
  }),
  z.object({ kind: z.literal("unavailable") }),
  z.object({ kind: z.literal("not-observed") }),
  z.object({
    kind: z.literal("unknown"),
    // Words this observation shows as written. Absent uses the host's
    // unknown wording. These words are not a shared activity.
    label: z.string().min(1).optional(),
  }),
]);
export type SessionState = z.infer<typeof sessionStateSchema>;

// A session can offer Open terminal until the host confirms the conversation
// is unavailable. An unreadable or skipped observation leaves that check open.
export function attachOpens(sessionState: SessionState): boolean {
  return sessionState.kind !== "unavailable";
}

// Whether a recorded session's record may be deleted: while observation is
// unknown, or while the conversation is unavailable and it is not marked done
// (Session unavailable). A session marked done reads Done, not unavailable.
export function recordDeletable({
  sessionState,
  doneAt,
}: {
  sessionState: SessionState;
  doneAt?: string | undefined;
}): boolean {
  return (
    sessionState.kind === "unknown" ||
    (sessionState.kind === "unavailable" && doneAt === undefined)
  );
}

// Current observations and overview-only listing facts are never stored.
export const workspaceStateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("available") }),
  z.object({ kind: z.literal("missing") }),
  z.object({ kind: z.literal("unknown") }),
]);
export type WorkspaceState = z.infer<typeof workspaceStateSchema>;

export const launchWithStateSchema = launchRecordSchema.extend({
  workspaceState: workspaceStateSchema.optional(),
  sessionState: sessionStateSchema,
  // A Done report with a message deferred until inspection.
  completionListing: listedReportSchema.optional(),
  reportingReference: z.uuid().optional(),
  landingListing: launchLandingSchema.pick({ identity: true }).optional(),
});

export type LaunchWithState = z.infer<typeof launchWithStateSchema>;
