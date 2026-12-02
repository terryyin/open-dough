import { ciStatusReading } from "../../dashboard/test-support/intentCiStatusPage.ts";
import { comparisonReading } from "../../dashboard/test-support/intentCiComparisonPage.ts";
// Taken-story provisional CI timing comparison
// (../../dashboard/src/IntentCiComparison.tsx, ../../dashboard/server/intentCiComparisonRead.ts): a
// Taken Story Branch story keeps its live CI status and adds a provisional
// comparison against the pre-story baseline with Landed not yet landed; a
// new branch head re-reads. A Taken Trunk Mode story shows its provisional
// trunk result beside Branch N/A. Done-story journeys stay in
// ./intent-ci-comparison.spec.ts.

import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { shortSha } from "../../dashboard/src/baseCiWording.ts";
import { notLandedYetWords } from "../../dashboard/src/storyCiComparisonWording.ts";
import { wall } from "../../dashboard/test-support/support/storyCiComparisonFixture.ts";
import { listedAttemptJobPages } from "../../dashboard/test-support/support/storyCiComparisonRequests.ts";
import { observedRerunJobs } from "../../dashboard/test-support/support/storyCiObservedJobs.ts";
import {
  serveTakenComparedBranch,
  takenComparedBranchOrigin,
} from "../../dashboard/test-support/support/storyCiComparisonTakenFixture.ts";
import { selectTakenStoryForCiComparison } from "../../dashboard/test-support/support/selectTakenStoryForCiComparison.ts";
import { passTimeUntilChecked } from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  githubFor,
  pausePageClockAt,
} from "../../dashboard/test-support/dashboardTest.ts";
import { startWorkspacePath } from "../../dashboard/test-support/support/startOriginWorkspace.ts";
import { git } from "../../dashboard/test-support/support/storyReviewWorktree.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { storyTitle } from "../../dashboard/test-support/support/intentStoryPage.ts";

test.use({ originRepository: takenComparedBranchOrigin });

test("a Taken Story Branch story keeps live CI status and shows a provisional comparison; a new branch head re-reads", async ({
  page,
  origin,
}) => {
  await pausePageClockAt(page, new Date());
  const setup = await serveTakenComparedBranch(page, origin);
  const { status, panel } = await selectTakenStoryForCiComparison(page);

  await expect(
    status.getByRole("heading", {
      name: `CI status of ${setup.branch}`,
      exact: true,
    }),
  ).toBeVisible();
  await expect(status.locator(".intent-ci-story")).toHaveText("Story branch.");
  await expect(status).not.toContainText(setup.title);
  await expect(storyTitle(parts(page).intent)).toHaveText(setup.title);
  await expect(ciStatusReading(status).state).toContainText(
    shortSha(setup.branchTip),
  );

  await expect(panel.getByRole("heading")).toHaveText([
    /^Baseline compared with /,
    "CI entry timing comparison",
  ]);
  await expect(comparisonReading(panel).activeComparison).toHaveText(
    "Baseline compared with Branch",
  );
  await expect(comparisonReading(panel).fallbackReason).toHaveText(
    `Landed is not used: ${notLandedYetWords}`,
  );
  await expect(comparisonReading(panel).identities.nth(0)).toContainText(
    shortSha(setup.baseline),
  );
  await expect(comparisonReading(panel).identities.nth(1)).toContainText(
    shortSha(setup.branchTip),
  );
  await expect(comparisonReading(panel).identities.nth(1)).toContainText(
    "provisional",
  );
  await expect(comparisonReading(panel).identities.nth(2)).toHaveText(
    notLandedYetWords,
  );
  await expect(comparisonReading(panel).wallTimes).toHaveText([
    "4 min 59 s",
    "13 min 27 s",
    "—",
  ]);
  await expect(comparisonReading(panel).timesWithoutWaits).toHaveText([
    "4 min 55 s",
    "4 min 47 s",
    "—",
  ]);
  // The provisional comparison's summary shows one signed change each.
  await expect(comparisonReading(panel).overallTiming).toHaveText("−8 s");
  await expect(comparisonReading(panel).overallWallTime).toHaveText(
    "+8 min 28 s",
  );
  expect(listedAttemptJobPages(githubFor(page).calls)).toEqual([
    "101/1/1",
    "102/1/1",
  ]);

  await test.step("a new branch head reads only the newly shown attempt's jobs", async () => {
    const workspace = startWorkspacePath(origin.project, setup.branch);
    makeMe
      .theWorkspace(workspace)
      .writeAt("src/story.ts", "taken story work\nnext tip\n")
      .commitAll("advance the story branch")
      .please();
    git(
      workspace,
      "push",
      "--quiet",
      "origin",
      `HEAD:refs/heads/${setup.branch}`,
    );
    const nextTip = git(workspace, "rev-parse", "HEAD");
    setup.serveRuns({
      ...setup.initialRuns,
      [nextTip]: [
        {
          ...wall(nextTip, 103, "2026-11-06T10:05:19Z", "2026-11-06T10:10:38Z"),
          attempt: 2,
        },
      ],
    });
    setup.serveJobs({ "103/2": observedRerunJobs });
    await passTimeUntilChecked(page);
    await expect(comparisonReading(panel).identities.nth(1)).toContainText(
      shortSha(nextTip),
    );
    await expect(comparisonReading(panel).identities.nth(1)).toContainText(
      "provisional",
    );
    await expect(comparisonReading(panel).wallTimes.nth(1)).toHaveText(
      "5 min 19 s",
    );
    await expect(comparisonReading(panel).timesWithoutWaits).toHaveText([
      "4 min 55 s",
      "5 min 12 s",
      "—",
    ]);
    expect(listedAttemptJobPages(githubFor(page).calls)).toEqual([
      "101/1/1",
      "102/1/1",
      "103/2/1",
    ]);
    await expect(ciStatusReading(status).state).toContainText(
      shortSha(nextTip),
    );
  });
});
