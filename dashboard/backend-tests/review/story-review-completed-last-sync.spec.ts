// A Done review's last sync: an offline reopen answers it with the failed
// sync named, a file read stays within it, and without one the review is
// unavailable.
import { beforeAll, expect, test } from "vitest";
import { prepareRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { ordinaryTrunkModeCompletedHistory } from "../../test-support/support/completedStoryHistory.ts";
import { advanceCompletedTrunk } from "../../test-support/support/completedStoryVisibleActions.ts";
import {
  diffContaining,
  doneReviewCase as doneStory,
} from "./doneStoryReview.ts";

// The history's template is built before the cases that copy it.
beforeAll(() => prepareRepository(ordinaryTrunkModeCompletedHistory()));

test("a synced Done review reopens offline from its last sync, naming the failed sync, and reads its file diff", async () => {
  const story = await doneStory(ordinaryTrunkModeCompletedHistory());
  const synced = await story.published();
  story.takeOriginAway();

  const reopened = await story.published();

  expect(reopened).toMatchObject({
    completion: story.completion,
    syncFailure: { lastSyncedAt: expect.any(String) as unknown },
  });
  expect(reopened.files).toEqual(synced.files);
  expect(await story.readFile(reopened)).toMatchObject(
    diffContaining("+delivered on another machine"),
  );
});

test("an opened Done review refuses a completion beyond its last sync without an origin request", async () => {
  const story = await doneStory(ordinaryTrunkModeCompletedHistory());
  const requests = story.recordOriginRequests();
  const review = await story.published();
  expect(requests.fetches()).toBe(1);
  const beyond = advanceCompletedTrunk(story.origin);
  requests.startHere();

  await expect(
    story.readFile(review, "[literal]*.txt", beyond),
  ).rejects.toMatchObject({ status: 409 });
  expect(requests.since()).toEqual([]);
});

test("a Done review never synced and opened offline is unavailable and names the failed sync", async () => {
  const story = await doneStory(ordinaryTrunkModeCompletedHistory());
  story.takeOriginAway();

  const review = await story.open();

  expect(review).toMatchObject({
    kind: "unavailable",
    explanation: expect.stringMatching(
      /^The review could not sync from origin/,
    ) as unknown,
  });
});
