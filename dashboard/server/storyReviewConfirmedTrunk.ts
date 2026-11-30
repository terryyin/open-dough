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
import {
  boardConfirmation,
  type BoardConfirmation,
} from "./boardConfirmation.ts";
import { GhFailure } from "./ghFailure.ts";
import { GitFailure, gitProblem } from "./gitRunner.ts";
import type { ConfirmedOriginTrunk } from "./originTrunkConfirmation.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import type { OriginTrunkDemand } from "./sharedVerifiedOriginTrunk.ts";
import {
  fetchedTarget,
  type PublishedTarget,
} from "./storyPublishedEndpoints.ts";
import {
  originDidNotAnswer,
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

// A failed check words its notice as the Review sync does: Git's own
// sentence, a timeout, or a trunk origin could not verify. A refusal names
// Git's first complaint, before its generic remote trailer.
const refusalLine = (failure: GitFailure) =>
  failure.stderr.split("\n").find((line) => /^(fatal|error):/.test(line)) ??
  gitProblem(failure);
export const unverified = (source: PublishedSource) =>
  `origin's ${source.ref} could not be verified`;

type VerifiedTrunk = Extract<ConfirmedOriginTrunk, { kind: "verified" }>;

// What an open asks of the shared check beyond its wait: exact branches, or
// an answer begun after it asked.
export type TrunkDemand = Pick<OriginTrunkDemand, "required" | "fresh">;

// An open's demand on the shared check within what remains of its wait: the
// verified result; on failure, the last recorded confirmation with the
// failure as its notice; before any confirmation, only the failure.
export async function demandedTrunk(
  source: PublishedSource,
  signal: AbortSignal,
  refresh: ProjectRefresh,
  syncDeadline: ReviewSyncDeadline,
  demand: TrunkDemand = {},
): Promise<
  | { readonly trunk: VerifiedTrunk }
  | {
      readonly recorded: BoardConfirmation;
      readonly syncFailure: ReviewSyncFailure;
    }
  | { readonly problem: string }
> {
  const demanded = await checked(source, signal, refresh, syncDeadline, demand);
  if ("trunk" in demanded) return demanded;
  const recorded = await boardConfirmation(
    reviewRepositoryPath(source),
    source.ref,
  );
  if (recorded === undefined) return demanded;
  const lastSyncedAt = recorded.confirmedAt;
  return { recorded, syncFailure: { problem: demanded.problem, lastSyncedAt } };
}

// The shared check's verified result, or its failure worded as the Review
// sync words it.
async function checked(
  source: PublishedSource,
  signal: AbortSignal,
  refresh: ProjectRefresh,
  syncDeadline: ReviewSyncDeadline,
  demand: TrunkDemand,
): Promise<{ readonly trunk: VerifiedTrunk } | { readonly problem: string }> {
  const deadline = await syncDeadline.of(source);
  try {
    const demanded = await refresh.trunks.demand(
      source,
      refresh.pinned,
      AbortSignal.any([signal, deadline.signal]),
      { ...demand, waitMs: syncDeadline.remaining(storyReviewWaitMs) },
    );
    if (signal.aborted) throw signal.reason;
    if (
      demanded.kind === "observed" &&
      demanded.value.trunk.kind === "verified"
    )
      return { trunk: demanded.value.trunk };
    return {
      problem:
        demanded.kind === "observed"
          ? unverified(source)
          : originDidNotAnswer(deadline.seconds),
    };
  } catch (error) {
    if (signal.aborted) throw error;
    return {
      problem: !(error instanceof GhFailure)
        ? gitProblem(error)
        : error.reason.kind === "timed-out"
          ? originDidNotAnswer(deadline.seconds)
          : error.cause instanceof GitFailure
            ? refusalLine(error.cause)
            : unverified(source),
    };
  }
}

export async function openedConfirmedTrunk(
  source: PublishedSource,
  signal: AbortSignal,
  refresh: ProjectRefresh,
  syncDeadline: ReviewSyncDeadline,
  demand: TrunkDemand = {},
): Promise<ReviewTrunk> {
  const repository = reviewRepositoryPath(source);
  const demanded = await demandedTrunk(
    source,
    signal,
    refresh,
    syncDeadline,
    demand,
  );
  if ("trunk" in demanded)
    return { repository, published: demanded.trunk.revision };
  if ("recorded" in demanded)
    return {
      repository,
      published: demanded.recorded.revision,
      syncFailure: demanded.syncFailure,
    };
  const legacy = await reviewRepositoryRead(syncDeadline)(source, signal);
  return { ...legacy, ...fetchedTarget(source, legacy.repository) };
}

// How a Done or landing review reaches the published trunk it admits against:
// an open asks the shared check, a named read the last confirmation. A
// launch admission asks for a fresh answer.
export type ReviewTrunkReader = (
  source: PublishedSource,
  signal: AbortSignal,
) => Promise<ReviewTrunk>;

export const confirmedTrunkRead =
  (
    refresh: ProjectRefresh,
    syncDeadline: ReviewSyncDeadline,
    demand: TrunkDemand = {},
  ): ReviewTrunkReader =>
  (source, signal) =>
    openedConfirmedTrunk(source, signal, refresh, syncDeadline, demand);
