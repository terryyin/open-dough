// A Done review's file reads answer from the comparison its open derived at
// the same confirmed trunk; a reopen at a later confirmed trunk derives anew.
import path from "node:path";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { prepareRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { ordinaryTrunkModeCompletedHistory } from "../../test-support/support/completedStoryHistory.ts";
import { advanceCompletedTrunk } from "../../test-support/support/completedStoryVisibleActions.ts";
import {
  diffContaining,
  doneReviewCase as doneStory,
} from "./doneStoryReview.ts";
import { gitTrace2Starts } from "../support/gitTrace2Starts.ts";

beforeAll(() => prepareRepository(ordinaryTrunkModeCompletedHistory()));
afterEach(() => {
  vi.unstubAllEnvs();
});

// Each derivation of the comparison reads the completion's done record once.
function traceDoneRecordReads(machine: string) {
  const trace = path.join(machine, "review-git-trace.json");
  vi.stubEnv("GIT_TRACE2_EVENT", trace);
  return async () =>
    (await gitTrace2Starts(trace)).filter(
      ([command, object]) =>
        command === "show" && object?.includes(":.planning/done/") === true,
    ).length;
}

test("file reads at the opened trunk reuse its comparison, and a reopen at a later trunk derives anew", async () => {
  const story = await doneStory(ordinaryTrunkModeCompletedHistory());
  const doneRecordReads = traceDoneRecordReads(story.origin.machine);
  const opened = await story.published();
  expect(await doneRecordReads()).toBe(1);

  expect(await story.readFile(opened)).toMatchObject(
    diffContaining("+delivered on another machine"),
  );
  expect(await story.readFile(opened)).toMatchObject(
    diffContaining("+delivered on another machine"),
  );
  expect(await doneRecordReads()).toBe(1);

  advanceCompletedTrunk(story.origin);
  const reopened = await story.published();

  expect(await doneRecordReads()).toBe(2);
  expect(reopened).toMatchObject({ completion: story.completion });
  expect(await story.readFile(reopened)).toMatchObject(
    diffContaining("+delivered on another machine"),
  );
  expect(await doneRecordReads()).toBe(2);
});
