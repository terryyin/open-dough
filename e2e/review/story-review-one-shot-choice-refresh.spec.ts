// Retained integration: real stored records -> Refresh -> immutable diff display.
import {
  test,
  storedReviewChoices,
} from "../../dashboard/test-support/support/storedReviewChoices.ts";
import { openCapturedReview } from "../../dashboard/test-support/support/oneShotReview.ts";
import { recordOperation } from "../../dashboard/test-support/support/completionRecovery.ts";

test("Refresh replaces an expired choice with the remaining captured run and falls back to the evidence gap when that run is deleted", async ({
  page,
  dashboard,
  origin,
}) => {
  const { second, third } = await storedReviewChoices(dashboard, origin, [
    "second",
    "third",
  ]);
  const review = await openCapturedReview(page, origin);
  await review.landedRun.choose(third.key);
  await review.files.choose("Added third.txt");
  await review.diffs.expectLines("added", ["+third.txt"]);
  await recordOperation(dashboard, "setRecordDoneAt", [
    "open-dough",
    third.record.session,
    "2000-01-01T00:00:00.000Z",
  ]);
  await review.refresh();
  await review.expectRead();
  await review.landedRun.expectChosen(second.key);
  await review.landedRun.expectRunCount(2);
  await review.files.choose("Added second.txt");
  await review.diffs.expectLines("added", ["+second.txt"]);
  await recordOperation(dashboard, "deleteRecord", [
    "open-dough",
    second.record.session,
  ]);
  await review.refresh();
  await review.expectRead();
  await review.landedRun.expectRunCount(1);
  await review.expectText("no captured landing comparison");
  await review.files.expectNoBrowser();
  await review.diffs.expectAbsent();
});
