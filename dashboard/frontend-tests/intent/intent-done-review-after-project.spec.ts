import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { heldRead } from "./intent-ci-status-fixtures.ts";
import {
  firstCompletion,
  locationsOf,
  openDoneReading,
  projectRevision,
} from "./intent-done-reading-fixture.ts";
import { intentStoryCompare } from "./intent-story-compare-page.ts";

const path = "dashboard/tests/boundary/done.spec.ts";

test("a Done story's review opened after Project Intent reads only the story's completion", async () => {
  const locations: string[] = [];
  const projectLocations = heldRead<ReturnType<typeof locationsOf>>();
  const done = await openDoneReading({
    atProjectIntent: true,
    review: () =>
      Promise.resolve(
        makeMe.aStoryReview.published(firstCompletion).adding(path, 1).please(),
      ),
    readLocations: (...[, revision]) => {
      locations.push(revision);
      return revision === projectRevision
        ? projectLocations.ask()
        : Promise.resolve(locationsOf("dashboard/tests", path));
    },
    readFile: () =>
      Promise.reject(new Error("The Done review must not read published text")),
  });
  await expect.poll(projectLocations.asked).toBe(true);

  await done.reviewStoryA();

  await expect
    .element(intentStoryCompare().file(`Added ${path}`))
    .toBeVisible();
  expect(locations).toEqual([projectRevision, firstCompletion]);
});
