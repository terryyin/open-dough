// Done review opens the published completion. Active stories and accepted
// landings have their own admitted reads.
// The handler admits a typed read against the kept records and answers under
// the caller's signal; the response adapter bounds that signal.
import type { ServerResponse } from "node:http";
import { isSessionId } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import type { PublishedSource } from "../src/publishedSource.ts";
import {
  storyReviewWaitMs,
  type StoryReview,
} from "../src/storyReviewContract.ts";
import { reviewRunChoice, reviewRunKey } from "../src/storyReviewLandedRun.ts";
import type { AgentLaunchAnswer } from "./agentLaunchResponse.ts";
import { withResponseSignal } from "./responseSignal.ts";
import { RefusedRequest } from "./localOrigin.ts";
import type { ReviewInitialSync } from "./reviewInitialSync.ts";
import { knownSource } from "./sessionAdmission.ts";
import {
  openSyncDeadline,
  reviewInput,
  type StoryReviewInput,
} from "./storyReviewInput.ts";
import { ReviewSyncDeadline } from "./reviewRepository.ts";
import {
  confirmedTrunkRead,
  type ReviewTrunkReader,
} from "./storyReviewConfirmedTrunk.ts";
import type { AdmittedStoryReview } from "./storyReviewRequest.ts";
import {
  keptStoryReview,
  type KeptStoryReview,
} from "./storyReviewRecordAdmission.ts";
import { landedStoryReview } from "./storyReviewLanded.ts";
import {
  publishedSessionReview,
  unsyncedSessionReview,
} from "./publishedSessionReview.ts";
import { recoveredSessionReview } from "./publishedSessionHistoricalReview.ts";
import { combinedSessionsReview } from "./publishedSessionsCombined.ts";
import { publishedTakenReview } from "./storyReviewPublishedTaken.ts";
import { publishedStoryReview } from "./storyReviewPublished.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { recordedLandingReview } from "./storyReviewPublishedLanding.ts";

export async function storyReviewResponse(
  { read }: AdmittedStoryReview,
  res: ServerResponse,
  initialSync: ReviewInitialSync | undefined,
  refresh: ProjectRefresh,
): Promise<AgentLaunchAnswer> {
  const body = await withResponseSignal(
    res,
    async (signal) => {
      const syncDeadline = openSyncDeadline(read);
      return storyReview(
        await reviewInput(read, signal, refresh, syncDeadline),
        signal,
        {
          refresh,
          syncDeadline,
          initialSync,
        },
      );
    },
    storyReviewWaitMs,
  );
  return { status: 200, body };
}

// The server's project refresh, and the open's shared deadline and initial
// sync when its caller has them.
export type StoryReviewContext = {
  readonly refresh: ProjectRefresh;
  readonly syncDeadline?: ReviewSyncDeadline | undefined;
  readonly initialSync?: ReviewInitialSync | undefined;
};

// Answer a review for a story or one of its published sessions. A session
// uses the fetched project source, or names the sync that failed.
// Refusals carry their status in `RefusedRequest`. Every sync of the open
// shares its deadline, so the answer keeps within the response bound.
export async function storyReview(
  input: StoryReviewInput,
  signal: AbortSignal,
  {
    refresh,
    syncDeadline = new ReviewSyncDeadline(),
    initialSync,
  }: StoryReviewContext,
): Promise<StoryReview> {
  const reader = confirmedTrunkRead(refresh, syncDeadline);
  if ("syncFailed" in input) return unsyncedSessionReview(input.syncFailed);
  if ("recovered" in input.read)
    return recoveredSessionReview(input.read, signal);
  if ("published" in input) {
    const { identity, published, together } = input.read.subject;
    return together === undefined
      ? publishedSessionReview(
          input.published,
          identity,
          published,
          input.read.run,
          input.now,
          signal,
        )
      : combinedSessionsReview(
          input.published,
          identity,
          [published, ...together],
          input.now,
          signal,
        );
  }
  const { read } = input;
  const needsInitialSync = async (source: PublishedSource) => {
    if (initialSync === undefined || read.initialSync === undefined)
      return false;
    return initialSync.requiredForReview(source, signal);
  };
  const pending = { kind: "initial-sync-required" } as const;
  if ("subject" in input.read && input.read.taken === true) {
    if (
      input.read.completed === true ||
      input.read.run !== undefined ||
      input.read.reference !== undefined
    )
      throw new RefusedRequest(400, "The Taken review request is malformed.");
    const { source, identity } = input.read.subject;
    const project = knownSource(source);
    if (await needsInitialSync(project)) return pending;
    return publishedTakenReview(project, identity, signal, {
      syncDeadline,
      refresh,
    });
  }
  if ("subject" in input.read) {
    const { subject, run, reference } = input.read;
    const named = run ?? reference;
    if (named !== undefined) {
      const project = knownSource(subject.source);
      if (isSessionId(named) && (await needsInitialSync(project)))
        return pending;
      const recorded = await recordedLandingReview(
        project,
        subject.identity,
        named,
        signal,
        reader,
      );
      if (recorded !== undefined) return recorded;
    }
  }
  const request = await keptStoryReview(input.read);
  if ("completed" in request && (await needsInitialSync(request.completed)))
    return pending;
  if (
    "run" in request &&
    request.run.record.landing?.remote === "origin" &&
    request.run.record.landing.target === `refs/heads/${request.source.ref}` &&
    (await needsInitialSync(request.source))
  )
    return pending;
  const review = await answered(request, signal, reader);
  const kept = request.runs.map(reviewRunChoice);
  // A Done open's published review already lists its recorded landings.
  const recorded = review.runs ?? [];
  const runs = [
    ...recorded,
    ...kept.filter(
      (run) =>
        !recorded.some(
          (published) =>
            published.key === run.key ||
            (published.comparison?.base === run.comparison?.base &&
              published.comparison?.revision === run.comparison?.revision),
        ),
    ),
  ];
  return { ...review, ...(runs.length === 0 ? {} : { runs }) };
}

async function answered(
  request: KeptStoryReview,
  signal: AbortSignal,
  reader: ReviewTrunkReader,
): Promise<StoryReview> {
  if ("completed" in request)
    return (
      (await publishedStoryReview(request.completed, request.identity, signal, {
        trunk: reader,
      })) ?? {
        kind: "unavailable",
        explanation:
          "No published completion record is available for this story, so its historical changes cannot be identified.",
      }
    );
  if ("explanation" in request)
    return {
      kind: "unavailable",
      explanation: request.explanation,
    };
  return {
    ...(await landedStoryReview(request.run, signal, request.source, reader)),
    selectedRun: reviewRunKey(request.run.record),
  };
}

export {
  storyReviewFileResponse,
  storyReviewFileTextResponse,
} from "./storyReviewFileResponse.ts";
