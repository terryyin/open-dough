// Review adapts a story read or a named session of that story.
import type { PublishedSource } from "../src/publishedSource.ts";
import type {
  PublishedSessionFileRead,
  ReviewedFileRead,
} from "../src/reviewedFileRead.ts";
import { isReviewedPublishedSessionSubject } from "../src/reviewedWorkSubject.ts";
import type {
  PublishedSessionReviewRead,
  StoryReviewRead,
} from "../src/storyReviewRead.ts";
import type { ReviewSyncFailure } from "../src/storyReviewContract.ts";
import type { PublishedSessionSource } from "./publishedSessionReview.ts";
import {
  openedPublishedSessionSource,
  publishedSessionSourceAt,
} from "./publishedSessionSource.ts";
import { ReviewSyncDeadline, ReviewSyncFailed } from "./reviewRepository.ts";
import { knownSource } from "./sessionAdmission.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import {
  confirmedTrunkRead,
  lastConfirmedTrunk,
  type ReviewTrunkReader,
} from "./storyReviewConfirmedTrunk.ts";
import { admissionBound } from "./storyReviewHistoricalFileAdmission.ts";

interface PublishedSessionInput<R> {
  readonly read: R;
  readonly published: PublishedSessionSource;
  readonly now: Date;
}

export type StoryReviewInput =
  | { readonly read: StoryReviewRead }
  | PublishedSessionInput<PublishedSessionReviewRead>
  | {
      readonly read: PublishedSessionReviewRead;
      readonly syncFailed: ReviewSyncFailure;
    };

export type ReviewedFileInput =
  | { readonly read: ReviewedFileRead }
  | PublishedSessionInput<PublishedSessionFileRead>;

export const openSyncDeadline = (read: StoryReviewRead) =>
  isReviewedPublishedSessionSubject(read.subject)
    ? ReviewSyncDeadline.forSession()
    : new ReviewSyncDeadline();

// A file read admits against the last confirmed trunk, with no remote request.
export async function reviewedFileInput(
  read: ReviewedFileRead,
  signal: AbortSignal,
): Promise<ReviewedFileInput> {
  const { subject } = read;
  if (!isReviewedPublishedSessionSubject(subject)) return { read };
  return {
    read: { ...read, subject },
    published: await publishedSessionSourceAt(
      knownSource(subject.source),
      lastConfirmedTrunk,
      admissionBound(signal),
    ),
    now: new Date(),
  };
}

// A session open asks the project's shared check through `refresh`.
export async function reviewInput(
  read: StoryReviewRead,
  signal: AbortSignal,
  refresh: ProjectRefresh,
  syncDeadline = openSyncDeadline(read),
): Promise<StoryReviewInput> {
  const { subject } = read;
  if (!isReviewedPublishedSessionSubject(subject)) return { read };
  const source = knownSource(subject.source);
  const now = new Date();
  try {
    return {
      read: { ...read, subject },
      published: await publishedSource(
        source,
        subject.published,
        signal,
        confirmedTrunkRead(refresh, syncDeadline),
      ),
      now,
    };
  } catch (error) {
    if (!(error instanceof ReviewSyncFailed)) throw error;
    return { read: { ...read, subject }, syncFailed: error.failure };
  }
}

function publishedSource(
  source: PublishedSource,
  session: string,
  request: AbortSignal,
  trunk: ReviewTrunkReader,
) {
  return openedPublishedSessionSource(source, session, {
    admission: () => admissionBound(request),
    request,
    trunk,
  });
}
