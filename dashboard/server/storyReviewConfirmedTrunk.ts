// The published trunk a Done Review reads: the Board's confirmed origin trunk
// from the project refresh (`./projectRefresh.ts`), whose check fetched it
// into this project's Review repository. An open joins or asks for that
// check within what remains of its wait. A failed check answers the last
// recorded confirmation with the failure as a notice; before any shared
// confirmation, the legacy Review sync keeps an earlier sync readable.
import type { PublishedSource } from "../src/publishedSource.ts";
import {
  storyReviewWaitMs,
  type ReviewSyncFailure,
} from "../src/storyReviewContract.ts";
import { boardConfirmation } from "./boardConfirmation.ts";
import { gitProblem } from "./gitRunner.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import {
  fetchedTarget,
  type PublishedTarget,
} from "./storyPublishedEndpoints.ts";
import {
  reviewRepositoryPath,
  reviewRepositoryRead,
  type ReviewSyncDeadline,
} from "./reviewRepository.ts";

export type ReviewTrunk = PublishedTarget & {
  readonly syncFailure?: ReviewSyncFailure;
};

// A named completion (a file or follow-up read) reads without a remote
// request. Its facts and files come from the completion the request names;
// the confirmed trunk only admits it as published, and a later confirmation
// still contains a completion an earlier one did unless origin rewrote it.
// Before any recorded confirmation, the legacy sync's fetched target admits it.
export async function lastConfirmedTrunk(
  source: PublishedSource,
): Promise<ReviewTrunk> {
  const repository = reviewRepositoryPath(source);
  const recorded = await boardConfirmation(repository, source.ref);
  return recorded === undefined
    ? fetchedTarget(source, repository)
    : { repository, published: recorded.revision };
}

export async function openedConfirmedTrunk(
  source: PublishedSource,
  signal: AbortSignal,
  refresh: ProjectRefresh,
  syncDeadline: ReviewSyncDeadline,
): Promise<ReviewTrunk> {
  const repository = reviewRepositoryPath(source);
  const deadline = await syncDeadline.of(source);
  let problem: string;
  try {
    const demanded = await refresh.trunks.demand(
      source,
      refresh.pinned,
      AbortSignal.any([signal, deadline.signal]),
      { waitMs: syncDeadline.remaining(storyReviewWaitMs) },
    );
    if (signal.aborted) throw signal.reason;
    if (
      demanded.kind === "observed" &&
      demanded.value.trunk.kind === "verified"
    )
      return { repository, published: demanded.value.trunk.revision };
    problem =
      demanded.kind === "observed"
        ? `origin's ${source.ref} could not be verified (${demanded.value.trunk.kind})`
        : `origin did not answer within ${deadline.seconds} seconds`;
  } catch (error) {
    if (signal.aborted) throw error;
    problem = gitProblem(error);
  }
  const recorded = await boardConfirmation(repository, source.ref);
  if (recorded !== undefined)
    return {
      repository,
      published: recorded.revision,
      syncFailure: { problem, lastSyncedAt: recorded.confirmedAt },
    };
  const legacy = await reviewRepositoryRead(syncDeadline)(source, signal);
  return { ...legacy, ...fetchedTarget(source, legacy.repository) };
}
