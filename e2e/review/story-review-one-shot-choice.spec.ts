// Every retained run is a keyboard choice.
import {
  test,
  expect,
  storedReviewChoices,
} from "../../dashboard/test-support/support/storedReviewChoices.ts";
import { openCapturedReview } from "../../dashboard/test-support/support/oneShotReview.ts";

test("keyboard choices show each retained captured or legacy run from their recorded landing comparisons", async ({
  page,
  dashboard,
  origin,
}) => {
  const choices = await storedReviewChoices(dashboard, origin, [
    "first",
    "second",
  ]);
  const review = await openCapturedReview(page, origin);
  const { answer } = review;
  expect(answer.kind).toBe("landed");
  expect(answer.runs?.map((run) => run.key)).toEqual([
    choices.second.key,
    choices.first.key,
    choices.legacy.key,
  ]);
  const { files, landedRun, diffs } = review;
  await review.comparison.expectChosen("Whole story");
  await files.expectOnlyChangedFile(`Added ${choices.second.name}.txt`);
  for (const run of [choices.second, choices.first]) {
    await review.landedRun.choose(run.key, "keyboard");
    await review.landedRun.expectChosen(run.key);

    await files.expectOnlyChangedFile(`Added ${run.name}.txt`);
    await files.choose(`Added ${run.name}.txt`);
    await diffs.expectLines("added", [`+${run.name}.txt`]);
    const landing = run.record.landing;
    if (landing === undefined) throw new Error("Missing captured landing");
    await landedRun.expectShown(
      landing.base,
      landing.revision,
      "Refinement launched",
      "origin/main",
    );
    await landedRun.expectLaunchedAt(run.record.launchedAt);
  }
  await review.landedRun.choose(choices.legacy.key, "keyboard");
  await review.landedRun.expectChosen(choices.legacy.key);
  await review.expectText("no captured landing comparison");
  await review.expectText("cannot be reconstructed from today's trunk");
  await landedRun.expectLaunchedAt(choices.legacy.launchedAt);
  await files.expectNoBrowser();
  await diffs.expectAbsent();
  await review.backToBoard();
});
