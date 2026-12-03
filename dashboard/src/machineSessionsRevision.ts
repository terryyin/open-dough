// Which observation of the machine's sessions an answer reports
// (`../server/machineSessionObservation.ts`). A full answer carries its
// revision. A viewer naming in `sessionsRevisionHeader` the revision it holds
// is answered only that it is unchanged while that observation still stands,
// and with the full answer otherwise. A read naming none is answered in full.
// A read that also names `sessionsFreshHeader` must be answered by an
// observation begun after that read arrived.
// A read naming `sessionsHistoryAudience` in `sessionsAudienceParameter` is
// answered the machine's sessions history instead: every retained done
// session in full and the attempts that no longer need attention
// (`./launchAttemptSelection.ts`), under the history's own
// revision, which every full answer names as `historyRevision`; the same
// header rules apply to it. Any other audience is refused. A full answer
// carries the sessions as listings (`./sessionListing.ts`), leaving
// retained Done sessions' full entries to the history, and only the attempts
// that still need attention.

import { z } from "zod";
import { launchRecordsSchema, launchWithStateSchema } from "./agentLaunch.ts";
import { sessionHostSchema } from "./sessionReference.ts";
import {
  attemptObservationSchema,
  launchAttemptSchema,
} from "./launchOutcome.ts";

export const sessionsRevisionHeader = "x-open-dough-sessions-revision";
export const sessionsChangesHeader = "x-open-dough-sessions-changes";
export const sessionsFreshHeader = "x-open-dough-sessions-fresh";
export const sessionsAudienceParameter = "audience";
export const sessionsHistoryAudience = "history";
export const retainedSessionScope = {
  audience: "session",
  host: "host",
  session: "session",
} as const;
export const retainedSessionScopeSchema = z.object({
  host: sessionHostSchema,
  sessionId: z.string().min(1),
});
export const sessionsAttemptAudience = "attempt";
export const sessionsAttemptParameter = "attempt";
export const sessionsAttemptIdSchema = launchAttemptSchema.shape.id;

export const machineSessionsRevisionEvent = "machine-sessions-revision";
export const machineSessionsConfirmationMs = 15_000;
export const machineSessionsRevisionEventSchema = z.object({
  revision: z.string().min(1),
});

export type MachineSessionsNotice = {
  readonly revision: string;
  readonly signal: AbortSignal;
  readonly receivedAt: number;
};

export function machineSessionsRevisionFrom(data: string): string | undefined {
  try {
    const decoded = machineSessionsRevisionEventSchema.safeParse(
      JSON.parse(data),
    );
    return decoded.success ? decoded.data.revision : undefined;
  } catch {
    return undefined;
  }
}

const unchangedSchema = z.object({
  unchanged: z.literal(true),
  revision: z.string().min(1),
});

// A full answer, whose revision is absent when it was not observed as one,
// with the history's revision, or the word that the held revision still
// stands.
export const machineSessionsReadSchema = z.union([
  unchangedSchema,
  launchRecordsSchema.extend({
    revision: z.string().min(1).optional(),
    historyRevision: z.string().min(1).optional(),
  }),
]);

export type MachineSessionsRead = z.infer<typeof machineSessionsReadSchema>;

// The retained done sessions in full and the attempts that no longer need
// attention under the history's revision, or the word that the held history
// revision still stands.
export const sessionsHistoryReadSchema = z.union([
  unchangedSchema,
  z.object({
    revision: z.string().min(1),
    records: z.array(launchWithStateSchema),
    attempts: z.array(attemptObservationSchema).default([]),
  }),
]);

export type SessionsHistoryRead = z.infer<typeof sessionsHistoryReadSchema>;

// A page following its own accepted launch can ask for that attempt after it
// leaves the overview. An unreadable store cannot establish absence.
export const retainedAttemptReadSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("found"), attempt: attemptObservationSchema }),
  z.object({ kind: z.literal("missing") }),
  z.object({ kind: z.literal("unreadable") }),
]);

export type RetainedAttemptRead = z.infer<typeof retainedAttemptReadSchema>;

// One retained session as it stood at a particular history observation.
export const retainedSessionReadSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("found"),
    revision: z.string().min(1),
    record: launchWithStateSchema,
  }),
  z.object({ kind: z.literal("missing") }),
  z.object({ kind: z.literal("unreadable") }),
]);

export type RetainedSessionRead = z.infer<typeof retainedSessionReadSchema>;
