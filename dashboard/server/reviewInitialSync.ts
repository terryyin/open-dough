// The Dashboard owns one initial sync for each configured published target.
// A request begins or reads an attempt, then leaves without owning its Git:
// the attempt starts or joins the server's shared check, and its `ready`
// revision is the Board confirmation that check recorded.
import type { PublishedSource } from "../src/publishedSource.ts";
import type { ReviewInitialSyncStatus } from "../src/reviewInitialSync.ts";
import { boardConfirmation } from "./boardConfirmation.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import {
  originDidNotAnswer,
  reviewRepositoryPath,
  reviewSyncBounds,
} from "./reviewRepository.ts";
import {
  reviewSyncProblem,
  unconfirmedTrunkProblem,
  unverifiedRef,
} from "./reviewSyncProblem.ts";

export type ReviewInitialSyncRequest = {
  readonly source: PublishedSource;
  readonly operation: "status" | "start" | "retry";
};

// The attempt waits on the check itself, which its own progress window or
// the server's close ends; a finite wait keeps Node's timer from firing at
// once.
const attemptWaitMs = 2 ** 31 - 1;

const initialSyncSeconds = reviewSyncBounds.neverSyncedMs / 1000;

export class ReviewInitialSync {
  private readonly shutdown = new AbortController();
  private readonly attempts = new Set<Promise<void>>();
  private readonly statuses = new Map<string, ReviewInitialSyncStatus>();
  private readonly refresh: ProjectRefresh;

  constructor(refresh: ProjectRefresh) {
    this.refresh = refresh;
  }

  // A recorded Board confirmation makes the open warm, even if an earlier
  // initial attempt failed. Only the exact initial sync revision can resume.
  async forReview(
    source: PublishedSource,
    request: AbortSignal,
    resume: true | string,
  ) {
    const read = { source, operation: "status" } as const;
    const before = this.answer(read, request);
    const current = (
      await boardConfirmation(reviewRepositoryPath(source), source.ref)
    )?.revision;
    const status = this.answer(read, request);
    if (current === undefined) {
      if (status.kind === "ready" && status === before)
        this.statuses.delete(keyOf(source));
      return "pending";
    }
    return status.kind === "ready" &&
      current === status.revision &&
      current === resume
      ? "verified"
      : "warm";
  }

  answer(
    { source, operation }: ReviewInitialSyncRequest,
    request: AbortSignal,
  ): ReviewInitialSyncStatus {
    request.throwIfAborted();
    this.shutdown.signal.throwIfAborted();
    const key = keyOf(source);
    const status = this.statuses.get(key);
    if (operation === "status") return status ?? { kind: "idle" };
    if (
      status !== undefined &&
      !(operation === "retry" && status.kind === "failed")
    )
      return status;

    const running = { kind: "running" } as const;
    this.statuses.set(key, running);
    const attempt = this.attempt(source, operation === "retry").then(
      (settled) => {
        if (!this.shutdown.signal.aborted) this.statuses.set(key, settled);
      },
    );
    this.attempts.add(attempt);
    void attempt.finally(() => this.attempts.delete(attempt));
    return running;
  }

  async close(): Promise<void> {
    this.shutdown.abort();
    await Promise.all(this.attempts);
    this.statuses.clear();
  }

  // A start joins or reuses the shared check; a retry asks a check begun
  // after it. A failure is worded as a Review open words it.
  private async attempt(
    source: PublishedSource,
    fresh: boolean,
  ): Promise<ReviewInitialSyncStatus> {
    const failed = (problem: string) => ({ kind: "failed", problem }) as const;
    try {
      const demanded = await this.refresh.trunks.demand(
        source,
        this.refresh.pinned,
        this.shutdown.signal,
        { fresh, waitMs: attemptWaitMs },
      );
      if (demanded.kind !== "observed")
        return failed(originDidNotAnswer(initialSyncSeconds));
      const { trunk } = demanded.value;
      if (trunk.kind !== "verified")
        return failed(unconfirmedTrunkProblem(source.ref, trunk));
      const confirmed = await boardConfirmation(
        reviewRepositoryPath(source),
        source.ref,
      );
      return confirmed === undefined
        ? failed(unverifiedRef(source.ref))
        : { kind: "ready", revision: confirmed.revision };
    } catch (error) {
      return failed(reviewSyncProblem(source.ref, error, initialSyncSeconds));
    }
  }
}

const keyOf = (source: PublishedSource) =>
  JSON.stringify([source.id, reviewRepositoryPath(source), source.ref]);
