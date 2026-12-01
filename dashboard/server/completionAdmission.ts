// Admission and immutable delivery identity stay tied to the accepted launch.
import { z } from "zod";
import type { LaunchAttemptRecord } from "../src/agentLaunch.ts";
import type { LaunchRecord } from "../src/launchRecord.ts";
import type { CreationRecord } from "../src/launchCreation.ts";
import {
  completedWithoutAttention,
  completionSchema,
  type CompletionReport,
} from "../src/completionReport.ts";
import { sessionHostSchema } from "../src/sessionReference.ts";
import { keptRecords } from "./launchRecordStore.ts";
import { RefusedRequest, verifySameOrigin } from "./localOrigin.ts";
import { knownSource } from "./sessionAdmission.ts";

export const submissionSchema = z
  .strictObject({
    delivery: z.uuid().optional(),
    source: z.string().min(1),
    host: sessionHostSchema,
    reference: completionSchema.shape.reference,
    session: z.string().min(1).optional(),
    outcome: completionSchema.shape.outcome,
    message: completionSchema.shape.message,
    nextStory: completionSchema.shape.nextStory,
  })
  .refine(
    (report) =>
      (completedWithoutAttention(report) || report.message.trim().length > 0) &&
      (report.outcome === "completed" || report.nextStory === undefined),
  );
export type CompletionSubmission = z.infer<typeof submissionSchema>;

export type CompletionRequestAdmission = {
  readonly method: string | undefined;
  readonly origin: string | null | undefined;
  readonly host: string | undefined;
  readonly fetchSite?: string | string[] | null | undefined;
  readonly body: () => Promise<unknown>;
};

// Admits a completion report from its wire values: local origin metadata,
// POST, then the body, read only once both pass, parsing as the submission
// for a known project. Shared by the HTTP adapter and the installed reporting
// script's fetch bridge.
export async function admitCompletionRequest(
  request: CompletionRequestAdmission,
): Promise<CompletionSubmission> {
  verifySameOrigin(request.origin, request.host, request.fetchSite);
  if (request.method !== "POST")
    throw new RefusedRequest(405, "Only POST is accepted here.");
  const parsed = submissionSchema.safeParse(await request.body());
  if (!parsed.success)
    throw new RefusedRequest(400, "The completion request is malformed.");
  knownSource(parsed.data.source);
  return parsed.data;
}

// The caller selects this project's records before matching the launch identity.
export function isReportingRecord(
  record: LaunchRecord | CreationRecord,
  report: Pick<CompletionSubmission, "reference" | "host">,
): record is LaunchRecord {
  return (
    "session" in record &&
    record.request.reporting?.reference === report.reference &&
    record.session.host === report.host
  );
}

// The reporting launch's kept record among the report's project records.
export async function reportingRecord(
  report: Pick<CompletionSubmission, "source" | "reference" | "host">,
): Promise<LaunchRecord | undefined> {
  return (await keptRecords(report.source)).find((entry) =>
    isReportingRecord(entry, report),
  );
}

export function reportingAttempt(
  attempts: readonly LaunchAttemptRecord[] | undefined,
  report: Pick<CompletionSubmission, "source" | "host" | "reference">,
  origin: string,
): LaunchAttemptRecord {
  const attempt = attempts?.find(
    (entry) =>
      entry.id === report.reference &&
      entry.request.source === report.source &&
      entry.request.host === report.host,
  );
  if (attempt?.reporting === undefined || attempt.reportingOrigin !== origin)
    throw new RefusedRequest(
      404,
      "This dashboard accepted no such reporting launch.",
    );
  if (attempt.reportingDeletedAt !== undefined)
    throw new RefusedRequest(409, "The reporting session was deleted.");
  return attempt;
}

export function sameCompletionContent(
  previous: Pick<CompletionReport, "outcome" | "message" | "nextStory">,
  report: CompletionSubmission,
): void {
  if (
    previous.outcome !== report.outcome ||
    previous.message !== report.message ||
    previous.nextStory !== report.nextStory
  )
    throw new RefusedRequest(
      409,
      "A completion delivery cannot change its original outcome, message or next story.",
    );
}
