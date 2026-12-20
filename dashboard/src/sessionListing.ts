// Retained Done listings carry a reporting reference, landing identity
// and report facts. Inspection adds the landing and report text. Launch
// instructions and resolved follow-up context stay on the machine.
import type { LaunchWithState } from "./launchRecord.ts";

function withoutFields<T extends object>(
  value: T,
  fields: readonly (keyof T)[],
): T {
  const leftOut: readonly PropertyKey[] = fields;
  return Object.fromEntries(
    Object.entries(value).filter(([key]) => !leftOut.includes(key)),
  ) as T;
}

export function sessionListing(record: LaunchWithState): LaunchWithState {
  const done = record.doneAt !== undefined;
  let request = done
    ? withoutFields(record.request, ["reporting"])
    : record.request;
  if (request.workflow === "ad-hoc" && request.followUp !== undefined) {
    request = {
      ...request,
      followUp: withoutFields(request.followUp, ["context"]),
    };
  } else if (!done) return record;
  const completion = record.completion;
  return {
    ...(done ? withoutFields(record, ["landing", "landingReporting"]) : record),
    request,
    ...(done &&
      completion !== undefined &&
      completion.message !== "" && {
        completion: undefined,
        completionListing: withoutFields(completion, ["message"]),
      }),
    ...(record.firstInput === undefined
      ? {}
      : {
          firstInput: withoutFields(record.firstInput, ["instruction"]),
        }),
    ...(done &&
      record.landing !== undefined && {
        landingListing: { identity: record.landing.identity },
      }),
    ...(done &&
      record.request.reporting !== undefined && {
        reportingReference: record.request.reporting.reference,
      }),
  };
}

// The reporting reference of a session as either its listing or a full answer
// (a mark-done, read, stop, delete or recovery answer) gives it.
export const reportingReferenceOf = (
  session: Pick<LaunchWithState, "request" | "reportingReference">,
) => session.reportingReference ?? session.request.reporting?.reference;

type SessionReport = Pick<LaunchWithState, "completion" | "completionListing">;

// A full answer and a listing agree on the report facts. Only the former
// supplies text, which takes precedence once the developer has inspected it.
export const completionOf = (session: SessionReport) =>
  session.completion ?? session.completionListing;

export const deferredCompletion = (session: SessionReport) =>
  session.completion === undefined ? session.completionListing : undefined;

// Keep the overview's current facts. Fill only omitted detail from the
// scoped read and attach text only to the report with the same receipt.
export function withRetainedDetail(
  listing: LaunchWithState,
  full: Pick<LaunchWithState, "completion" | "landing"> | undefined,
): LaunchWithState {
  if (full === undefined || listing.doneAt === undefined) return listing;
  const deferred = deferredCompletion(listing);
  return {
    ...listing,
    ...(deferred !== undefined &&
      deferred.receipt === full.completion?.receipt && {
        completion: { ...deferred, message: full.completion.message },
      }),
    ...(listing.landing === undefined &&
      listing.landingListing !== undefined &&
      full.landing !== undefined &&
      listing.landingListing.identity === full.landing.identity && {
        landing: full.landing,
      }),
  };
}
