import { realpathSync, rmSync } from "node:fs";
import path from "node:path";
import { beforeAll, expect, onTestFinished, test, vi } from "vitest";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import {
  heldUploadPack,
  releaseWhenFinished,
} from "../support/heldUploadPack.ts";
import {
  reviewOriginHangs,
  shortSyncDeadline,
  timedOutSync,
} from "../support/hangingOrigin.ts";
import { prepareRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { takenBranchContributionHistory } from "../../test-support/support/takenBranchContributionHistory.ts";
import { git } from "../../test-support/support/storyReviewWorktree.ts";
import { publishedStory } from "./takenStoryReviewCase.ts";

beforeAll(() => prepareRepository(takenBranchContributionHistory()));

test("a synced Taken review reopens offline from its last sync with a notice naming the problem and the sync time", async () => {
  const story = await publishedStory();
  const synced = await story.open();
  if (synced.kind !== "published-taken") throw new Error("No first sync");
  const lastSyncedAt = await story.confirmedAt();
  expect(lastSyncedAt).toBeDefined();
  story.moveOrigin();

  const reopened = await story.open();

  expect(reopened).toMatchObject({
    kind: "published-taken",
    head: synced.head,
    syncFailure: { lastSyncedAt },
  });
  if (reopened.kind !== "published-taken") throw new Error("Not shown");
  expect(reopened.syncFailure?.problem).not.toBe("");
  await expect(story.confirmedAt()).resolves.toBe(lastSyncedAt);
});

test("a never synced Taken review opened offline is unavailable and names the failed sync", async () => {
  const story = await publishedStory();
  story.moveOrigin();

  const review = await story.open();

  expect(review.kind).toBe("unavailable");
  if (review.kind !== "unavailable") throw new Error("Shown");
  expect(review.explanation).toMatch(/^The review could not sync from origin/);
  expect(review.explanation).not.toMatch(/not published on origin/);
});

test("a sync after origin returns advances the comparison, records the time and clears the failure", async () => {
  const story = await publishedStory();
  await story.open();
  story.moveOrigin();
  await story.open();
  const failedAt = await story.confirmedAt();
  story.restoreOrigin();
  const later = story.advance("second\n");

  const refreshed = await story.open();

  expect(refreshed).toMatchObject({ kind: "published-taken", head: later });
  expect(refreshed).not.toHaveProperty("syncFailure");
  expect(await story.confirmedAt()).not.toBe(failedAt);
});

const deadlineMs = 500;

async function syncedStoryWithHangingOrigin() {
  const story = await publishedStory();
  await story.open();
  const lastSyncedAt = await story.confirmedAt();
  await reviewOriginHangs(story.reviewRepository());
  return { ...story, lastSyncedAt };
}

test("a synced Taken review reopened while origin hangs shows its last sync, naming the timeout", async () => {
  const story = await syncedStoryWithHangingOrigin();

  const review = await story.open(shortSyncDeadline(deadlineMs));

  expect(review).toMatchObject({
    kind: "published-taken",
    head: story.head,
    syncFailure: {
      lastSyncedAt: story.lastSyncedAt,
      problem: timedOutSync(deadlineMs),
    },
  });
});

test("a Taken reopen whose trunk check used up the deadline starts no branch check", async () => {
  const story = await syncedStoryWithHangingOrigin();
  const directory = realpathSync(story.reviewRepository());
  const recording = stubRemoteRequestRecording(story.home);
  const trunkProbe = [{ command: "ls-remote", directory }];
  const elapsed = new AbortController();
  const deadline = shortSyncDeadline(deadlineMs);
  vi.spyOn(deadline, "of").mockResolvedValue({
    signal: elapsed.signal,
    seconds: deadlineMs / 1000,
  });

  const reopened = story.open(deadline);
  try {
    // Expire the deadline only after Git has started the trunk probe.
    await expect
      .poll(recording.requests, { timeout: 3_000 })
      .toEqual(trunkProbe);
  } finally {
    elapsed.abort();
    await reopened;
  }

  // The branch demand shares the trunk check's spent deadline, so it never
  // reaches origin; a fresh deadline would have asked again.
  expect(recording.requests()).toEqual(trunkProbe);
});

test("a never synced Taken review opened while origin hangs is unavailable and names the timed-out sync", async () => {
  const story = await publishedStory();
  await reviewOriginHangs(story.reviewRepository());

  const review = await story.open(shortSyncDeadline(deadlineMs));

  expect(review).toMatchObject({
    kind: "unavailable",
    explanation: expect.stringMatching(
      /^The review could not sync from origin/,
    ) as unknown,
  });
  if (review.kind !== "unavailable") throw new Error("Shown");
  expect(review.explanation).toContain(timedOutSync(deadlineMs));
});

// A Taken story whose last Review sync, kept apart from the shared check's
// record, is all that remains of any confirmation.
async function lastReviewSyncOnly() {
  const story = await publishedStory();
  await story.open();
  const review = story.reviewRepository();
  git(
    review,
    "fetch",
    "--quiet",
    "origin",
    "+refs/heads/*:refs/remotes/origin/*",
  );
  rmSync(path.join(review, "open-dough-board-confirmation.json"));
  return story;
}

test("before any confirmation, a Taken open whose check times out answers the last Review sync locally after one origin call", async () => {
  const story = await lastReviewSyncOnly();
  const pack = heldUploadPack(
    story.fixture,
    story.reviewRepository(),
    story.origin,
    { heldFrom: 0 },
  );

  // Long enough that the open reaches origin before its deadline.
  const heldMs = 2_000;

  const refresh = new ProjectRefresh();
  const opening = story.open(shortSyncDeadline(heldMs), refresh);
  releaseWhenFinished(pack.releaseFifo, [opening]);
  onTestFinished(() => refresh.close());

  expect(await opening).toMatchObject({
    kind: "published-taken",
    head: story.head,
    syncFailure: { problem: timedOutSync(heldMs) },
  });
  expect(pack.calls()).toBe(1);
});

test("an offline Taken open with no shared confirmation opens and reads a file from the last Review sync", async () => {
  const story = await lastReviewSyncOnly();
  story.moveOrigin();

  const opened = await story.open();

  expect(opened).toMatchObject({ kind: "published-taken", head: story.head });
  await expect(story.readFile(opened)).resolves.toMatchObject({
    kind: "diff",
    printed: expect.stringContaining("+first") as unknown,
  });
});
