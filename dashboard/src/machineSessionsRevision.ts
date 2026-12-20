// The machine overview carries session listings and attempts needing
// attention. A held overview revision permits an unchanged answer or, with
// sessionsChangesHeader, changes from the previous distinct revision.
// Ask by host and session ID for one retained Done session or by attempt
// ID for one start. Other audiences are refused. sessionsFreshHeader
// requires an observation begun after the request arrived.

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

export const machineSessionsReadSchema = z.union([
  unchangedSchema,
  launchRecordsSchema.extend({
    revision: z.string().min(1).optional(),
  }),
]);

export type MachineSessionsRead = z.infer<typeof machineSessionsReadSchema>;

// A page following its own accepted launch can ask for that attempt after it
// leaves the overview. An unreadable store cannot establish absence.
export const retainedAttemptReadSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("found"), attempt: attemptObservationSchema }),
  z.object({ kind: z.literal("missing") }),
  z.object({ kind: z.literal("unreadable") }),
]);

export type RetainedAttemptRead = z.infer<typeof retainedAttemptReadSchema>;

// Only the selected session identity, report and landing leave the server.
export const retainedSessionReadSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("found"),
    record: launchWithStateSchema
      .pick({ completion: true, landing: true })
      .extend({ session: retainedSessionScopeSchema }),
  }),
  z.object({ kind: z.literal("missing") }),
  z.object({ kind: z.literal("unreadable") }),
]);

export type RetainedSessionRead = z.infer<typeof retainedSessionReadSchema>;
