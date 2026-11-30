import { realpathSync, renameSync } from "node:fs";
import { beforeAll, expect, test, vi } from "vitest";
import {
  commitStoryFile,
  publishBranch,
  takenStoryReader,
} from "../support/takenStoryReader.ts";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import type { ReviewSyncDeadline } from "../../server/reviewRepository.ts";
import { knownSource } from "../../server/sessionAdmission.ts";
import { storyReview } from "../../server/storyReview.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import {
  reviewOriginHangs,
  shortSyncDeadline,
  timedOutSync,
} from "../support/hangingOrigin.ts";
import { prepareRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { takenBranchContributionHistory } from "../../test-support/support/takenBranchContributionHistory.ts";

beforeAll(() => prepareRepository(takenBranchContributionHistory()));

async function publishedStory() {
  const reader = await takenStoryReader();
  const head = commitStoryFile(reader.writer, "src/a.ts", "first\n");
  publishBranch(reader.writer);
  const open = (syncDeadline?: ReviewSyncDeadline) =>
    storyReview(
      { read: { subject: reader.subject, taken: true } },
      reader.signal,
      { refresh: new ProjectRefresh(), syncDeadline },
    );
  // When the shared origin check last confirmed the trunk.
  const confirmedAt = async () =>
    (
      await boardConfirmation(
        reader.reviewRepository(),
        knownSource(reader.subject.source).ref,
      )
    )?.confirmedAt;
  const moveOrigin = () => {
    renameSync(reader.origin, `${reader.origin}-moved`);
  };
  const restoreOrigin = () => {
    renameSync(`${reader.origin}-moved`, reader.origin);
  };
  return { ...reader, head, open, confirmedAt, moveOrigin, restoreOrigin };
}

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
  const later = commitStoryFile(story.writer, "src/a.ts", "second\n");
  publishBranch(story.writer);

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
