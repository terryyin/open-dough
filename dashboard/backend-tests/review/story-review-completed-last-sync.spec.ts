// A Done review's last sync: an offline reopen still reads its file diff, and
// a file read stays within it. The reopen's notice and the never-synced
// refusal live in ./story-review-shared-board-trunk.spec.ts.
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

test("a synced Done review reopened offline reads its file diff", async () => {
  const story = await doneStory(ordinaryTrunkModeCompletedHistory());
  await story.published();
  story.takeOriginAway();

  const reopened = await story.published();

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
