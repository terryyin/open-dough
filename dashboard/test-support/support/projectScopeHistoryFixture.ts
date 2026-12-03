// Project and Done scope history read from what a machine keeps: Story A
// delivered through a story branch on the summary comparison's trunk, kept by
// the worker (./keptPublishedStory.ts), the history of the builds and
// landings a case names (makeMe.aLandedCiHistory), and the provider's live
// answers for its runs, read by a dashboard that collects nothing
// (./landedCiReader.ts). Collection of those builds stays with
// ../../../e2e/intent/intent-project-scope-timing-history.spec.ts.
import type { Page } from "@playwright/test";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { passTimeUntilChecked } from "../autoRefreshJourney.ts";
import { pausePageClockAt } from "../dashboardTest.ts";
import { untilPageReadsAnswered } from "../pageRequestNotes.ts";
import type { DashboardServer } from "./dashboardServer.ts";
import type { GhCall } from "./fakeGitHub.ts";
import { declaredSummaryComparisonCapturesIn } from "./intentSummaryStoryComparisonRepository.ts";
import { serveSummaryComparisonStory } from "./intentSummaryStoryComparisonServing.ts";
import { startingFromKeptSummaryComparisonStory } from "./keptPublishedStory.ts";
import { keepLandedCiHistory } from "./landedCiHistory.ts";
import { startLandedCiReader } from "./landedCiReader.ts";
import { commonGitDir } from "./launchLanding.ts";
import { browseStoryFiles } from "./intentStoryPage.ts";
import { test as preparationTest } from "./preparationPage.ts";
import { openDoneStoryIntent } from "./scopeHistoryCollectedPage.ts";
import { serveKeptScopeProofs } from "./scopeHistoryCollection.ts";
import {
  keptScopeFileProof,
  type ScopeFileTiming,
} from "./scopeHistoryProofs.ts";
import { originMain } from "./originBacklog.ts";
import type { StartOrigin } from "./startOrigin.ts";
import { git } from "./storyReviewWorktree.ts";

// The page's dashboard is the reader itself: no collecting dashboard runs on
// the machine before it or beside it; its preview inputs are worker
// preparation (./serverInputWorkerFixtures.ts).
export const test = preparationTest
  .extend(startingFromKeptSummaryComparisonStory)
  .extend({
    dashboard: async ({ dashboardPreviewReady, github, origin }, use) => {
      await Promise.resolve(dashboardPreviewReady);
      const reader = await startLandedCiReader({ github }, origin, "preview");
      await use(reader);
      await reader.close();
    },
  });

type Point = "baseline" | "branchSide" | "completion" | "latest";

// The machine keeps each landing's build of `runs` measured with its proof;
// the provider answers every run of `runs` live. Opens the Done story's
// Changes.
export async function readKeptProjectHistory(
  page: Page,
  dashboard: DashboardServer,
  origin: StartOrigin,
  facts: {
    readonly landings: readonly {
      readonly point: Point;
      readonly at: string;
      readonly receipt: string;
    }[];
    readonly runs: readonly (readonly [
      point: Point,
      runId: number,
      at: string,
      files: readonly ScopeFileTiming[],
    ])[];
  },
) {
  const captures = declaredSummaryComparisonCapturesIn(origin);
  const { endpoints } = captures;
  const latest = captures.latest.revision;
  const revisions = { ...endpoints, latest };
  // Its runs' proofs are the summaries served next.
  const setup = await serveSummaryComparisonStory(page, origin, endpoints, {});
  // Each run's proof as the machine keeps it; producing it stays with
  // collection.
  const runs = facts.runs.map(([point, runId, startedAt, files]) => {
    const revision = revisions[point];
    const proof = keptScopeFileProof({ revision, runId }, files);
    return { point, runId, startedAt, revision, proof };
  });
  serveKeptScopeProofs(
    setup,
    runs.map(({ runId, startedAt, revision, proof }) => [
      revision,
      runId,
      startedAt,
      proof,
    ]),
  );
  // Only these measured revisions are on trunk. The branch build is served
  // for comparison alongside them.
  const history = makeMe.aLandedCiHistory.inTrunkOrder([
    revisions.baseline,
    revisions.completion,
    revisions.latest,
  ]);
  for (const { point, at, receipt } of facts.landings) {
    const run = runs.find((candidate) => candidate.point === point);
    if (run === undefined) throw new Error(`No run builds ${point}`);
    const { runId, startedAt, revision, proof } = run;
    history
      .measuredLanding({
        receipt,
        revision,
        identity: setup.identity,
        repository: commonGitDir(origin.project),
        receivedAt: at,
        runId,
        startedAt,
        completedAt: new Date(Date.parse(startedAt) + 60_000).toISOString(),
      })
      .proofFor(`run/${String(runId)}/1`, proof);
  }
  await keepLandedCiHistory(dashboard.home, history.please());
  await pausePageClockAt(page, new Date());
  await page.setViewportSize({ width: 1280, height: 700 });
  // The Done comparison's reads go on while the case reads Changes; a
  // case waits for the page's reads before it counts acquisitions.
  const { intent } = await openDoneStoryIntent(page, dashboard.origin);
  await browseStoryFiles(intent);
  return { setup, latest, intent };
}

export async function advanceTrunkWithoutCollectedBuild(
  page: Page,
  origin: StartOrigin,
) {
  const main = await originMain(origin);
  const next = (
    await origin.originGit(
      "-c",
      "user.name=Trunk Mover",
      "-c",
      "user.email=trunk@example.invalid",
      "commit-tree",
      `${main}^{tree}`,
      "-p",
      main,
      "-m",
      "New observed trunk head",
    )
  ).trim();
  await origin.originGit("update-ref", "refs/heads/main", next, main);
  git(origin.project, "fetch", "--quiet", "origin", "main");
  await passTimeUntilChecked(page);
  await untilPageReadsAnswered(page);
  return next;
}

export const historyBuildAcquisitions = (
  calls: readonly GhCall[],
  artifactIds: readonly number[],
) =>
  calls.filter(
    ({ request }) =>
      request.kind === "actions-artifact-zip" &&
      artifactIds.includes(request.artifactId),
  ).length;
