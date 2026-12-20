// The machine's sessions overview lists a retained Done session by its
// listing facts (`../server/machineSessionsFragments.ts`). Reporting handoff,
// landing evidence, report and first input text and follow-up context come with
// its scoped read when a developer inspects a retained session
// (`./retainedHistory.ts`). The listing keeps the handoff's reference,
// which names the session's published record. Open sessions are listed in full
// except that a follow-up lists its source without the resolved context or the
// copy in its first input text.

import type { FollowUp } from "./followUpRequest.ts";
import type { FirstInput, LaunchWithState } from "./launchRecord.ts";

// The detail a Done session's listing leaves for the history, by where it
// sits in the record.
const historyOnlyFields = {
  record: ["landing", "landingReporting"],
  request: ["reporting"],
  followUp: ["context"],
  firstInput: ["instruction"],
} as const satisfies {
  record: readonly (keyof LaunchWithState)[];
  request: readonly (keyof LaunchWithState["request"])[];
  followUp: readonly (keyof FollowUp)[];
  firstInput: readonly (keyof FirstInput)[];
};

function withoutFields<T extends object>(
  value: T,
  fields: readonly (keyof T)[],
): T {
  const leftOut: readonly PropertyKey[] = fields;
  return Object.fromEntries(
    Object.entries(value).filter(([key]) => !leftOut.includes(key)),
  ) as T;
}

function missingFields<T extends object, K extends keyof T>(
  listing: T,
  value: T | undefined,
  fields: readonly K[],
): { [Field in K]?: T[Field] } {
  const picked: { [Field in K]?: T[Field] } = {};
  if (value === undefined) return picked;
  for (const field of fields) {
    if (listing[field] === undefined && value[field] !== undefined)
      picked[field] = value[field];
  }
  return picked;
}

export function sessionListing(record: LaunchWithState): LaunchWithState {
  const done = record.doneAt !== undefined;
  let request = done
    ? withoutFields(record.request, historyOnlyFields.request)
    : record.request;
  if (request.workflow === "ad-hoc" && request.followUp !== undefined) {
    request = {
      ...request,
      followUp: withoutFields(request.followUp, historyOnlyFields.followUp),
    };
  } else if (!done) return record;
  const completion = record.completion;
  return {
    ...(done ? withoutFields(record, historyOnlyFields.record) : record),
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
          firstInput: withoutFields(
            record.firstInput,
            historyOnlyFields.firstInput,
          ),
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

// A retained session as the history read gives it in full, kept current by
// the overview's later `listing` of it: the listing's facts stand, and the
// history supplies only the detail the listing leaves out.
export function withRetainedDetail(
  listing: LaunchWithState,
  full: LaunchWithState | undefined,
): LaunchWithState {
  if (full === undefined || listing.doneAt === undefined) return listing;
  const deferred = deferredCompletion(listing);
  const request = {
    ...listing.request,
    ...missingFields(listing.request, full.request, historyOnlyFields.request),
  };
  if (
    request.workflow === "ad-hoc" &&
    request.followUp !== undefined &&
    full.request.workflow === "ad-hoc"
  )
    request.followUp = {
      ...request.followUp,
      ...missingFields(
        request.followUp,
        full.request.followUp,
        historyOnlyFields.followUp,
      ),
    };
  return {
    ...listing,
    ...(deferred !== undefined &&
      deferred.receipt === full.completion?.receipt && {
        completion: { ...deferred, message: full.completion.message },
      }),
    ...missingFields(listing, full, historyOnlyFields.record),
    request,
    ...(listing.firstInput === undefined
      ? {}
      : {
          firstInput: {
            ...listing.firstInput,
            ...missingFields(
              listing.firstInput,
              full.firstInput,
              historyOnlyFields.firstInput,
            ),
          },
        }),
  };
}
