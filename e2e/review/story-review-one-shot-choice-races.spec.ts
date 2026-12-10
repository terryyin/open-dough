// Older actual review/file responses cannot answer a later retained choice.
import {
  test,
  expect,
  storedReviewChoices,
} from "../../dashboard/test-support/support/storedReviewChoices.ts";
import { openCapturedReview } from "../../dashboard/test-support/support/oneShotReview.ts";
import { holdNextReviewResponse } from "../../dashboard/test-support/support/holdReviewResponse.ts";
import {
  storyReviewEndpoint,
  storyReviewFileEndpoint,
} from "../../dashboard/src/storyReviewContract.ts";

test("delayed run and file responses leave the later run selected through narrow layout and the file toggle", async ({
  page,
  dashboard,
  origin,
}) => {
  const { first, second, third } = await storedReviewChoices(
    dashboard,
    origin,
    ["first", "second", "third"],
  );
  const secondLanding = second.record.landing;
  if (secondLanding === undefined) throw new Error("Missing captured landing");
  const review = await openCapturedReview(page, origin);
  const { files, diffs } = review;
  await review.comparison.expectChosen("Whole story");
  await files.expectOnlyChangedFile(`Added ${third.name}.txt`);
  await review.landedRun.choose(first.key);
  await files.choose("Added first.txt");
  await diffs.expectLines("added", ["+first.txt"]);

  const heldRun = await holdNextReviewResponse(
    page,
    dashboard.origin,
    storyReviewEndpoint,
    (query) => query.get("run") === second.key,
  );
  try {
    await review.landedRun.choose(second.key);
    expect(await (await heldRun.ready).json()).toMatchObject({
      selectedRun: second.key,
      tree: secondLanding.revision,
    });
    await review.landedRun.choose(first.key);
    await files.choose("Added first.txt");
    await diffs.expectLines("added", ["+first.txt"]);
    heldRun.release();
    await heldRun.delivery;
    await review.landedRun.expectChosen(first.key);
    await diffs.expectLines("added", ["+first.txt"]);
  } finally {
    heldRun.release();
    await heldRun.delivery;
  }
  const heldFile = await holdNextReviewResponse(
    page,
    dashboard.origin,
    storyReviewFileEndpoint,
    (query) => query.get("path") === "second.txt",
  );
  try {
    await review.landedRun.choose(second.key);
    await files.choose("Added second.txt");
    expect(await (await heldFile.ready).json()).toMatchObject({
      kind: "diff",
      printed: expect.stringContaining("+second.txt"),
    });
    await review.landedRun.choose(first.key);
    await files.choose("Added first.txt");
    await diffs.expectLines("added", ["+first.txt"]);
    heldFile.release();
    await heldFile.delivery;
    await review.landedRun.expectChosen(first.key);
    await diffs.expectLines("added", ["+first.txt"]);
  } finally {
    heldFile.release();
    await heldFile.delivery;
  }
  await page.setViewportSize({ width: 420, height: 900 });
  await review.landedRun.expectChosen(first.key);
  // Narrow, Files starts as a closed drawer over the reader.
  await review.setFilesShown(true);
  await review.hideFiles();
  await review.setFilesShown(true);
  await files.expectOnlyChangedFile("Added first.txt");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(420);
  await review.hideFiles();
  await review.landedRun.expectChosen(first.key);
  await diffs.expectLines("added", ["+first.txt"]);
});
