// A never-confirmed project's shared check is bounded by Git's progress, not
// the Board's read deadline: it runs while its fetch reports progress and
// ends after the inactivity window without it.
import { beforeAll, expect, onTestFinished, test, vi } from "vitest";
import { prepareRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import {
  reviewRepositoryPath,
  reviewSyncBounds,
} from "../../server/reviewRepository.ts";
import { SharedVerifiedOriginTrunk } from "../../server/sharedVerifiedOriginTrunk.ts";
import { ordinaryTrunkModeCompletedHistory } from "../../test-support/support/completedStoryHistory.ts";
import {
  gatedGit,
  inactivityClock,
  waitForGit,
} from "../support/gatedGitFetch.ts";
import {
  heldUploadPack,
  releaseWhenFinished,
} from "../support/heldUploadPack.ts";
import { timedOutSync } from "../support/hangingOrigin.ts";
import { sharedRefresh } from "./sharedBoardRefreshCase.ts";
import {
  freshPin,
  observedTrunk,
  opened,
  published,
} from "./verifiedOriginTrunkCase.ts";

beforeAll(() => prepareRepository(ordinaryTrunkModeCompletedHistory()));

const receive = (count: number) =>
  `Receiving objects:  ${String(count * 10)}% (${String(count)}/10)`;

// A cold project whose origin counts upload-packs and whose fetch is gated.
async function coldCheck(inactivityMs: number) {
  const backlog = "Published membership.\n";
  const { repository, source, pinned } = await opened(published(backlog));
  const { calls } = heldUploadPack(
    repository.fixture,
    reviewRepositoryPath(source),
    repository.origin,
    { heldFrom: Number.MAX_SAFE_INTEGER },
  );
  const fetch = gatedGit(repository.fixture);
  // The Board's read deadline has already passed: only progress keeps the
  // cold check alive.
  const checks = new SharedVerifiedOriginTrunk({
    reuseMs: () => 0,
    deadline: () => AbortSignal.abort(),
    inactivityMs,
  });
  onTestFinished(() => checks.close());
  return { repository, source, pinned, backlog, calls, fetch, checks };
}

test("a cold transfer that keeps reporting progress outlives the Board's wait and confirms for a later demand that joins it", async () => {
  const inactivityMs = 2_000;
  const { repository, source, pinned, backlog, calls, fetch, checks } =
    await coldCheck(inactivityMs);
  const rearms = inactivityClock(inactivityMs);
  const boardWaitMs = 100;
  const stepMs = inactivityMs / 2;
  const counts = [1, 2, 3];

  const board = checks.demand(source, pinned, new AbortController().signal, {
    waitMs: boardWaitMs,
  });
  await waitForGit(fetch.pids).toHaveLength(1);
  vi.advanceTimersByTime(boardWaitMs);
  await expect(board).resolves.toEqual({ kind: "unanswered" });

  for (const [index, count] of counts.entries()) {
    vi.advanceTimersByTime(stepMs);
    fetch.send(receive(count));
    await waitForGit(rearms).toBe(index + 2);
  }
  expect(boardWaitMs + stepMs * counts.length).toBeGreaterThan(inactivityMs);
  const later = checks.demand(source, freshPin(), new AbortController().signal);
  fetch.send("fetch");

  await expect(later).resolves.toEqual(
    observedTrunk(repository.trunkSha, backlog),
  );
  expect(calls()).toBe(2);
});

test("a cold transfer that reports no progress fails at the inactivity window", async () => {
  const inactivityMs = 1_000;
  const { source, pinned, fetch, checks } = await coldCheck(inactivityMs);
  inactivityClock(inactivityMs);

  const stalled = checks.demand(source, pinned, new AbortController().signal);
  await waitForGit(fetch.pids).toHaveLength(1);
  vi.advanceTimersByTime(inactivityMs);

  await expect(stalled).rejects.toMatchObject({
    reason: { kind: "timed-out" },
  });
});

test("a cold Done open whose shared check stalls names the never-synced window", async () => {
  const { openReview, pack } = await sharedRefresh(
    ordinaryTrunkModeCompletedHistory(),
    {},
    { inactivityMs: 300 },
  );
  releaseWhenFinished(pack.releaseFifo, []);

  const review = await openReview();

  expect(review).toMatchObject({ kind: "unavailable" });
  if (review.kind !== "unavailable") throw new Error("Shown");
  expect(review.explanation).toContain(
    timedOutSync(reviewSyncBounds.neverSyncedMs),
  );
});
