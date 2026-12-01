// Revision-check answers from the local authenticated read boundary
// (`../server/authenticatedRead.ts`): a `since` fetch checks the shown pin,
// and a stream opened with `at` observes the project's current revision and
// verified story branches across successive snapshots.

import { z } from "zod";
import type { StoryBranchHeads } from "./authenticatedBranchRead.ts";
import {
  authenticatedGet,
  commitSha,
  transientReadRecovery,
  unexpectedAnswer,
} from "./authenticatedGet.ts";
import {
  authenticatedReadEndpoint,
  longestDirectedWaitSeconds,
  readingRefOf,
  revisionStreamAtParameter,
} from "./authenticatedReadRules.ts";
import {
  machineSessionsRevisionEvent,
  machineSessionsRevisionFrom,
} from "./machineSessionsRevision.ts";
import type { PublishedSource } from "./publishedSource.ts";
import { ReadProblem } from "./readProblem.ts";
import { noteLimit, standingLimit } from "./readingLimit.ts";

const branchHeads = z.array(
  z.object({ branch: z.string().min(1), head: commitSha.nullable() }),
);

const okCheck = z.object({
  revision: commitSha,
  changed: z.boolean(),
  askedAt: z.iso.datetime().optional(),
  confirmedAt: z.iso.datetime().optional(),
  branches: branchHeads.optional(),
});

const okSample = okCheck.extend({ observedBranches: branchHeads.optional() });

const streamErrorAnswer = z.object({
  error: z.string().min(1),
  retryAfterSeconds: z
    .number()
    .int()
    .min(0)
    .max(longestDirectedWaitSeconds)
    .optional(),
  recovery: transientReadRecovery,
});

// Whether the source's ref still names the revision shown, or which commit it
// names now. While it does, the check also says which head each watched story
// branch names now, undefined when it is no longer published; it names none
// when the boundary could not list branch heads this time. The reply carries
// the time and revision of the verified observation.
export type RevisionConfirmation = {
  readonly askedAt: string;
  readonly confirmedAt: string;
};

export type RevisionCheck = (
  | {
      readonly changed: false;
      readonly heads: StoryBranchHeads;
    }
  | { readonly changed: true; readonly revision: string }
) & { readonly confirmation?: RevisionConfirmation };

export type RevisionSample = {
  readonly revision: string;
  readonly heads: StoryBranchHeads;
  readonly confirmation?: RevisionConfirmation;
};

function headsOf(
  branches: z.infer<typeof branchHeads> | undefined,
): StoryBranchHeads {
  return new Map(
    (branches ?? []).map(({ branch, head }) => [branch, head ?? undefined]),
  );
}

function confirmationAtPin(
  { revision, changed, askedAt, confirmedAt }: z.infer<typeof okCheck>,
  pin: string,
): { readonly confirmation?: RevisionConfirmation } | undefined {
  if (changed !== (revision !== pin)) return undefined;
  if (askedAt === undefined && confirmedAt === undefined) return {};
  if (askedAt === undefined || confirmedAt === undefined) return undefined;
  return { confirmation: { askedAt, confirmedAt } };
}

function watchedBranchesQuery(watched: readonly string[]): string {
  return watched
    .map((branch) => `&watch=${encodeURIComponent(branch)}`)
    .join("");
}

// Interprets one revision-check answer from a `since` fetch.
export function revisionCheckFromAnswer(
  body: unknown,
  shown: string,
  watched: readonly string[],
  reading: string,
): RevisionCheck {
  const parsed = okCheck.safeParse(body);
  // Undefined when the boundary could not list branch heads for this check.
  const branches = parsed.data?.branches;
  const metadata = parsed.success
    ? confirmationAtPin(parsed.data, shown)
    : undefined;
  if (
    !parsed.success ||
    metadata === undefined ||
    (branches !== undefined &&
      (branches.length !== watched.length ||
        branches.some(({ branch }, at) => branch !== watched[at])))
  ) {
    throw new ReadProblem(
      `The local authenticated read answered in a shape this dashboard does not understand while checking ${reading}.`,
    );
  }
  return parsed.data.changed
    ? { changed: true, revision: parsed.data.revision, ...metadata }
    : {
        changed: false,
        ...metadata,
        heads: headsOf(branches),
      };
}

// A stream `data` event that carries today's failure or limited shape, or a
// success answer. Limited answers update the page's rate-limit record.
function revisionSampleFromStreamData(
  data: string,
  openedAt: string,
  reading: string,
): RevisionSample {
  let body: unknown;
  try {
    body = JSON.parse(data) as unknown;
  } catch {
    throw unexpectedAnswer(reading);
  }
  const failed = streamErrorAnswer.safeParse(body);
  if (failed.success) {
    const { error, retryAfterSeconds, recovery } = failed.data;
    if (retryAfterSeconds !== undefined) {
      noteLimit(retryAfterSeconds);
    }
    const resumesAt =
      retryAfterSeconds === undefined ? undefined : standingLimit();
    throw new ReadProblem(
      error,
      resumesAt === undefined ? undefined : { reading, resumesAt },
      recovery,
    );
  }
  const parsed = okSample.safeParse(body);
  if (!parsed.success) throw unexpectedAnswer(reading);
  const metadata = confirmationAtPin(parsed.data, openedAt);
  if (metadata === undefined) throw unexpectedAnswer(reading);
  const { revision, observedBranches } = parsed.data;
  return { revision, heads: headsOf(observedBranches), ...metadata };
}

// The EventSource URL for one source, opened with the current Board pin.
function revisionStreamUrl(source: PublishedSource, shown: string): string {
  return `${authenticatedReadEndpoint}?source=${encodeURIComponent(source.id)}&${revisionStreamAtParameter}=${encodeURIComponent(shown)}`;
}

// Typed handlers for one revision-stream subscription: decoded checks and
// stream-shaped failures, or transport loss while the EventSource is held.
export type RevisionStreamHandlers = {
  readonly onSample: (sample: RevisionSample) => void;
  readonly onFailure: (error: unknown) => void;
  readonly onLost: () => void;
  readonly onSessionsRevision?: (revision: string) => void;
};

export type RevisionStreamSubscription = {
  readonly close: () => void;
};

// Opens the browser EventSource for one source's revision stream and delivers
// decoded samples or stream failures. Transport loss is
// reported through `onLost`; the caller closes so the browser does not retry
// sooner than the page's pace (`./revisionStreamSchedule.ts`).
export function subscribePublishedRevision(
  source: PublishedSource,
  shown: string,
  handlers: RevisionStreamHandlers,
): RevisionStreamSubscription {
  const reading = readingRefOf(source);
  const stream = new EventSource(revisionStreamUrl(source, shown));
  const noteSessionsRevision = (event: Event) => {
    const data: unknown =
      event instanceof MessageEvent ? event.data : undefined;
    if (typeof data !== "string") return;
    const revision = machineSessionsRevisionFrom(data);
    if (revision !== undefined) handlers.onSessionsRevision?.(revision);
  };
  stream.addEventListener(machineSessionsRevisionEvent, noteSessionsRevision);
  stream.onmessage = (event) => {
    const data: unknown = event.data;
    if (typeof data !== "string") {
      return;
    }
    try {
      handlers.onSample(revisionSampleFromStreamData(data, shown, reading));
    } catch (error: unknown) {
      handlers.onFailure(error);
    }
  };
  stream.onerror = () => {
    handlers.onLost();
  };
  return {
    close: () => {
      stream.removeEventListener(
        machineSessionsRevisionEvent,
        noteSessionsRevision,
      );
      stream.onmessage = null;
      stream.onerror = null;
      stream.close();
    },
  };
}

// Checks the source's ref, and the heads of `watched`: story branches Taken
// entries' profiles record at the revision shown, which the local boundary
// confirms from that revision's records before answering.
export async function checkPublishedRevision(
  source: PublishedSource,
  shown: string,
  watched: readonly string[],
  signal: AbortSignal,
): Promise<RevisionCheck> {
  const reading = readingRefOf(source);
  const body = await authenticatedGet(
    `source=${encodeURIComponent(source.id)}&since=${encodeURIComponent(shown)}${watchedBranchesQuery(watched)}`,
    reading,
    signal,
  );
  return revisionCheckFromAnswer(body, shown, watched, reading);
}
