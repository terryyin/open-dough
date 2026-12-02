import { doneWallTimeHistory } from "../../dashboard/test-support/priorBuildReferencePage.ts";
import { comparisonReading } from "../../dashboard/test-support/intentCiComparisonPage.ts";
import { waitForHistoricalReview } from "../../dashboard/test-support/support/completedReviewRequests.ts";
import { shortSha } from "../../dashboard/src/baseCiWording.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { queuedReadyRepository } from "../../Distribution/tests/support/queued-repository.mjs";
import type { RepositoryBuilder } from "../../Distribution/tests/support/repositoryTestData.mjs";
import {
  serveSkippedPlanningLanding,
  unbuiltStoryLandingRepository,
} from "../../dashboard/test-support/support/storyCiComparisonSkippedLandingFixture.ts";
import {
  codeLandedBeforeCompletionRepository,
  serveCodeLandedBeforeCompletion,
} from "../../dashboard/test-support/support/storyCiComparisonEarlierLanding.ts";
import { serveEarlierLandingWithLandedOutcome } from "../../dashboard/test-support/support/storyCiComparisonLandedOutcome.ts";
import { laterProof } from "../../dashboard/test-support/support/storyCiComparisonCancelledLanding.ts";
import { planningBeforeClaim } from "../../dashboard/test-support/support/storyCiComparisonBaseline.ts";
import { wall } from "../../dashboard/test-support/support/storyCiComparisonFixture.ts";
import { selectDoneStoryForCiComparison } from "../../dashboard/test-support/support/selectDoneStoryForCiComparison.ts";
import { keepDoneWallProvenanceHistory } from "../../dashboard/test-support/support/doneWallProvenanceHistory.ts";

// Six preceding revisions supply enough history for five prior builds.
const priorBuildHistory = [1, 2, 3, 4, 5, 6].reduce<RepositoryBuilder<string>>(
  (history, index) =>
    history.withRevision(`prior build ${index}`, {
      files: { [`prior-${index}.txt`]: `prior ${index}\n` },
    }),
  queuedReadyRepository(),
);

// The equivalent build is on the trunk parent of the landing. The later
// build follows it, so the parent is itself among those earlier revisions.
const priorRevisionNames = {
  equivalent: [
    "prior build 4",
    "prior build 5",
    "prior build 6",
    "ci workflow",
    "built baseline",
    "claim",
  ],
  later: [...planningBeforeClaim.slice(1), "shared", "claim", "interleaving"],
};

for (const selection of ["equivalent", "later"] as const) {
  const measurement = test.extend({
    originRepository:
      selection === "equivalent"
        ? unbuiltStoryLandingRepository("planning", priorBuildHistory)
        : codeLandedBeforeCompletionRepository(priorBuildHistory),
  });
  measurement(
    `a Done ${selection} measurement keeps the represented landing distinct from completion and its selected build`,
    async ({ page, dashboard, origin }) => {
      const setup =
        selection === "equivalent"
          ? await serveSkippedPlanningLanding(page, origin)
          : await serveCodeLandedBeforeCompletion(page, origin);
      const endpoint = setup.landingMerge;
      expect(endpoint).not.toBe(setup.completion);
      const measured =
        selection === "equivalent" ? setup.trunkSide : setup.completion;
      const runId = selection === "equivalent" ? 201 : 304;
      if (selection === "later") {
        serveEarlierLandingWithLandedOutcome(setup, "cancelled", {
          [measured]: [
            wall(measured, 304, "2026-11-05T14:30:00Z", "2026-11-05T14:34:00Z"),
          ],
        });
        setup.serveProofs(laterProof(304, measured));
      }
      await keepDoneWallProvenanceHistory(
        dashboard.home,
        origin,
        setup,
        priorRevisionNames[selection].map((name) => origin.revision(name)),
        {
          revision: measured,
          runId,
          selection,
          ms: selection === "equivalent" ? 300000 : 240000,
          startedAt:
            selection === "equivalent"
              ? "2026-11-05T13:30:00Z"
              : "2026-11-05T14:30:00Z",
        },
      );
      const representedRequests: string[] = [];
      page.on("request", (request) => {
        const url = new URL(request.url());
        if (
          url.pathname === "/__authenticated-read" &&
          url.searchParams.get("intent") === "ci-history" &&
          !url.searchParams.has("scope")
        )
          representedRequests.push(url.searchParams.get("revision") ?? "");
      });
      const published = waitForHistoricalReview(page);
      const { panel } = await selectDoneStoryForCiComparison(page);
      expect(await published).toMatchObject({
        kind: "published",
        completion: setup.completion,
        landingRevision: endpoint,
      });
      const history = doneWallTimeHistory(panel);
      const standIn =
        selection === "equivalent"
          ? "Reused equivalent first-parent build"
          : "Later trunk build, includes later changes";
      const timing = selection === "equivalent" ? "5 min" : "4 min";
      await expect(history.selected).toHaveText(
        `Selected landing ${shortSha(endpoint)} · ${timing} · ${standIn}`,
      );
      await expect(history.average).toHaveText(
        "Prior-build average · 1 min 40 s · 5 prior builds used",
      );
      expect(representedRequests).toContain(endpoint);
      expect(representedRequests).not.toContain(setup.completion);
      await expect(history.chart.selected).toHaveCount(1);
      await expect(history.chart.readout).toHaveText(
        `Nov 5 · Selected landing · ${timing}`,
      );
      if (selection === "equivalent") {
        await expect(history.change).toHaveText(
          "vs. prior average · +3 min 20 s (+200%)",
        );
        await expect(comparisonReading(panel).identities.nth(2)).toContainText(
          "equivalent build",
        );
      } else {
        await expect(history.change).toHaveText(
          "vs. prior average · +2 min 20 s (+140%)",
        );
        await expect(comparisonReading(panel).identities.nth(2)).toContainText(
          `Cancelled at ${shortSha(endpoint)}`,
        );
      }
    },
  );
}
