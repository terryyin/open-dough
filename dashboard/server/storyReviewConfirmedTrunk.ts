// The published trunk a Done, landing, session or Taken Review reads: the
// Board's confirmed origin trunk from the project refresh
// (`./projectRefresh.ts`), whose check fetched it into this project's Review
// repository. An open joins or asks for that check within what remains of
// its wait; a named read asks no remote. A failed check answers the last
// recorded confirmation with the failure as a notice; before any shared
// confirmation, the last Review sync answers locally with the failure as its
// notice, and an open with no earlier sync reports the failure.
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
  lastSyncedTarget,
  type PublishedTarget,
} from "./storyPublishedEndpoints.ts";
import {
  lastSync as lastReviewSync,
  originDidNotAnswer,
  reviewRepositoryPath,
  ReviewSyncFailed,
  type ReviewSyncDeadline,
  withSyncFailure,
} from "./reviewRepository.ts";

export type ReviewTrunk = PublishedTarget & {
  readonly syncFailure?: ReviewSyncFailure;
};

// The published trunk in this project's Review repository for each choice.
// Before any confirmation, the last Review sync answers locally with any
// failure as its notice; with no earlier sync, a failure is the answer.
const trunkIn = (
  source: PublishedSource,
  repository: string,
  signal: AbortSignal,
): TrunkChoice<ReviewTrunk> => ({
  verified: (trunk) => ({ repository, published: trunk.revision }),
  recorded: (recorded, syncFailure) => ({
    repository,
    published: recorded.revision,
    ...withSyncFailure(syncFailure),
  }),
  lastSync: async (syncFailure) => {
    if (syncFailure !== undefined && syncFailure.lastSyncedAt === undefined)
      throw new ReviewSyncFailed(syncFailure);
    return {
      ...(await lastSyncedTarget(source, repository, signal)),
      ...withSyncFailure(syncFailure),
    };
  },
});

// A named completion (a file or follow-up read) reads without a remote
// request. Its facts and files come from the completion the request names;
// the confirmed trunk only admits it as published, and a later confirmation
// still contains a completion an earlier one did unless origin rewrote it.
// Before any recorded confirmation, the last Review sync admits it.
export async function lastConfirmedTrunk(
  source: PublishedSource,
  signal: AbortSignal,
): Promise<ReviewTrunk> {
  const repository = reviewRepositoryPath(source);
  return chosenTrunk(source, undefined, trunkIn(source, repository, signal));
}

// A failed check words its notice as the Review sync does: Git's own
// sentence, a timeout, or the trunk or story branch origin could not verify.
// A refusal names Git's first complaint, before its generic remote trailer.
const refusalLine = (failure: GitFailure) =>
  failure.stderr.split("\n").find((line) => /^(fatal|error):/.test(line)) ??
  gitProblem(failure);
const unverifiedRef = (ref: string) => `origin's ${ref} could not be verified`;
export const unverified = (source: PublishedSource) =>
  unverifiedRef(source.ref);

type VerifiedTrunk = Extract<ConfirmedOriginTrunk, { kind: "verified" }>;

// What an open asks of the shared check beyond its wait: exact branches, or
// an answer begun after it asked.
export type TrunkDemand = Pick<OriginTrunkDemand, "required" | "fresh">;

// An open's demand on the shared check within what remains of its wait: the
// verified result; on failure, the last recorded confirmation with the
// failure as its notice; before any confirmation, only the failure.
async function demandedTrunk(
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
    if (demanded.kind !== "observed")
      return { problem: originDidNotAnswer(deadline.seconds) };
    const { trunk } = demanded.value;
    const failed =
      trunk.kind === "verified"
        ? demand.required?.find((branch) => trunk.unconfirmed?.includes(branch))
        : trunk.kind === "rejected"
          ? trunk.branch
          : undefined;
    if (failed !== undefined) return { problem: unverifiedRef(failed) };
    if (trunk.kind === "verified") return { trunk };
    return { problem: unverified(source) };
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

// What an open brings to the shared check.
export type ReviewOpening = {
  readonly signal: AbortSignal;
  readonly refresh: ProjectRefresh;
  readonly syncDeadline: ReviewSyncDeadline;
  readonly demand?: TrunkDemand;
};

// What a Review makes of each trunk it may be given.
export type TrunkChoice<T> = {
  readonly verified: (trunk: VerifiedTrunk) => T;
  readonly recorded: (
    recorded: BoardConfirmation,
    syncFailure?: ReviewSyncFailure,
  ) => T;
  readonly lastSync: (syncFailure?: ReviewSyncFailure) => Promise<T>;
};

// Every Review's choice of trunk: the verified check, the last recorded
// confirmation with any failure as its notice, or, before any shared
// confirmation, the last Review sync with the failure. An open asks the
// shared check; a named read (no `opening`) reads the last recorded
// confirmation.
export async function chosenTrunk<T>(
  source: PublishedSource,
  opening: ReviewOpening | undefined,
  choice: TrunkChoice<T>,
): Promise<T> {
  if (opening === undefined) {
    const recorded = await boardConfirmation(
      reviewRepositoryPath(source),
      source.ref,
    );
    return recorded === undefined
      ? choice.lastSync()
      : choice.recorded(recorded);
  }
  const { signal, refresh, syncDeadline, demand } = opening;
  const demanded = await demandedTrunk(
    source,
    signal,
    refresh,
    syncDeadline,
    demand,
  );
  if ("trunk" in demanded) return choice.verified(demanded.trunk);
  if ("recorded" in demanded)
    return choice.recorded(demanded.recorded, demanded.syncFailure);
  // An initial sync this open just verified answers without a notice.
  if (syncDeadline.covers(source)) return choice.lastSync();
  const { lastSyncedAt } = await lastReviewSync(reviewRepositoryPath(source));
  return choice.lastSync({ problem: demanded.problem, lastSyncedAt });
}

export async function openedConfirmedTrunk(
  source: PublishedSource,
  signal: AbortSignal,
  refresh: ProjectRefresh,
  syncDeadline: ReviewSyncDeadline,
  demand: TrunkDemand = {},
): Promise<ReviewTrunk> {
  return chosenTrunk(
    source,
    { signal, refresh, syncDeadline, demand },
    trunkIn(source, reviewRepositoryPath(source), signal),
  );
}

// How a Done, landing or session review reaches the published trunk it
// admits against: an open asks the shared check, a named read the last
// confirmation. A launch admission asks for a fresh answer.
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
