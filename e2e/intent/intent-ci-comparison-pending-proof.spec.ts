import { comparisonReading } from "../../dashboard/test-support/intentCiComparisonPage.ts";
// The real Check again control reaches the production read/memory after an
// unanswered equivalent proof, replacing Branch fallback with Landed.
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { shortSha } from "../../dashboard/src/baseCiWording.ts";
import { noConnection } from "../../dashboard/test-support/originAnswers.ts";
import { parseRequest } from "../../dashboard/test-support/support/ghRequest.ts";
import {
  serveSkippedPlanningLanding,
  unbuiltStoryLandingRepository,
} from "../../dashboard/test-support/support/storyCiComparisonSkippedLandingFixture.ts";
import { selectDoneStoryForCiComparison } from "../../dashboard/test-support/support/selectDoneStoryForCiComparison.ts";
import { checkComparisonAgain } from "../../dashboard/test-support/support/storyCiComparisonRetry.ts";

test.use({ originRepository: unbuiltStoryLandingRepository("planning") });

test("Check again recovers an unanswered equivalent proof from Branch fallback to Landed with the same source, then reuses the final answer", async ({
  page,
  origin,
}) => {
  const setup = await serveSkippedPlanningLanding(page, origin);
  let answered = false;
  let requests = 0;
  let proofListings = 0;
  setup.interceptActions((argv) => {
    requests += 1;
    const request = parseRequest(argv);
    if (request.kind !== "actions-run-artifacts" || request.runId !== 201)
      return undefined;
    proofListings += 1;
    return answered ? undefined : noConnection;
  });
  const { panel } = await selectDoneStoryForCiComparison(page);
  const landed = comparisonReading(panel).identities.nth(2);
  await expect(comparisonReading(panel).activeComparison).toHaveText(
    "Baseline compared with Branch",
  );
  await expect(landed).toContainText("could not be read");
  await expect(comparisonReading(panel).wallTimes.nth(2)).toHaveText("—");
  expect(proofListings).toBe(1);

  answered = true;
  await checkComparisonAgain(page, panel);
  await expect(comparisonReading(panel).activeComparison).toHaveText(
    "Baseline compared with Landed",
  );
  await expect(landed).toContainText(shortSha(setup.trunkSide));
  await expect(landed).toContainText("equivalent build");
  await expect(landed).not.toContainText(shortSha(setup.olderBaseline));
  await expect(comparisonReading(panel).wallTimes.nth(2)).toHaveText("5 min");
  await expect(comparisonReading(panel).entryTable).toBeVisible();
  expect(proofListings).toBe(2);
  const finalRequests = requests;
  await checkComparisonAgain(page, panel);
  await expect(comparisonReading(panel).activeComparison).toHaveText(
    "Baseline compared with Landed",
  );
  expect(requests).toBe(finalRequests);
});
