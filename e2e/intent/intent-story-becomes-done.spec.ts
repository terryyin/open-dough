// A selected Taken story's published comparison gives way to its permanent
// completion when the project advances, even with an unreadable old capture.
import { returnToBoard } from "../../dashboard/test-support/reviewChangesPage.ts";
import path from "node:path";
import {
  storyReviewEndpoint,
  storyReviewSchema,
} from "../../dashboard/src/storyReviewContract.ts";
import { waitForHistoricalReview } from "../../dashboard/test-support/support/completedReviewRequests.ts";
import {
  pausePageClock,
  passTimeUntilChecked,
} from "../../dashboard/test-support/autoRefreshJourney.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { expandIntentGroup } from "../../dashboard/test-support/intentPerspectivePage.ts";
import { keepUnusableCompletedCapture } from "../../dashboard/test-support/support/completedStoryVisibleActions.ts";
import {
  intentLocationsRepository,
  intentTrunkCompletionOntoTip,
} from "../../dashboard/test-support/support/intentCompletedHistory.ts";
import {
  browseStoryFiles,
  intentDiff,
  storySummary,
  storyHeaderReading,
} from "../../dashboard/test-support/support/intentStoryPage.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";

const modified = "Modified dashboard/tests/a.spec.ts";

const originRepository = intentTrunkCompletionOntoTip(
  {
    implementation: {
      files: {
        "dashboard/tests/a.spec.ts":
          "published completion after active selection\n",
      },
    },
  },
  intentLocationsRepository(),
).please();

test.use({ originRepository });

test("a selected Taken story moves from published trunk to its published completion despite an unreadable legacy capture", async ({
  page,
  dashboard,
  origin,
}) => {
  await pausePageClock(page);
  const { claim, completion } =
    await test.step("Given Story A's claim and its eventual completion", () => ({
      claim: origin.revision("claim"),
      completion: origin.revision("completion"),
    }));
  keepUnusableCompletedCapture(dashboard, origin, {
    workspace: path.join(origin.machine, "retired-becomes-done"),
    completion,
    baseline: origin.revision("interleaving"),
  });
  // Show the actual earlier claim first, then advance that same publication
  // to its actual completed result without navigating or reselecting.
  await origin.originGit("update-ref", "refs/heads/main", claim, completion);
  const published = await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: claim,
    repository: "terryyin/open-dough",
    realHistory: true,
  });
  await page.goto("/?perspective=intent");
  await returnToBoard(page);
  const { taken, intent } = parts(page);
  await taken
    .getByRole("article", { name: "Story A", exact: true })
    .getByRole("heading", { name: "Story A", exact: true })
    .click();
  const first = page.waitForResponse(
    (response) => new URL(response.url()).pathname === storyReviewEndpoint,
  );
  await page.goBack();
  const active = storyReviewSchema.parse(await (await first).json());
  expect(active).toMatchObject({
    kind: "published-taken",
    mode: "trunk",
    head: claim,
  });
  await expect(storySummary(intent)).toContainText("Published trunk");
  const explicitRuns: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === storyReviewEndpoint && url.searchParams.has("run"))
      explicitRuns.push(url.searchParams.get("run") ?? "");
  });
  const completed = waitForHistoricalReview(page);
  await origin.originGit("update-ref", "refs/heads/main", completion, claim);
  published.advanceTo(completion);
  await passTimeUntilChecked(page);
  expect(await completed).toMatchObject({
    kind: "published",
    completion,
  });
  await expect(intent).toHaveAttribute("data-selected-story", "SEED-A#a");
  await expect(storyHeaderReading(intent).done).toHaveText("Done");
  await expect(storySummary(intent)).toHaveAttribute("data-state", "compared");
  await browseStoryFiles(intent);
  await expandIntentGroup(intent, "dashboard/tests");
  expect(await intentDiff(intent, modified)).toContain(
    "published completion after active selection",
  );
  expect(explicitRuns).toEqual([]);
});
