import { attemptLink } from "../../dashboard/test-support/ciEvidenceLabelsPage.ts";
// Project Intent's CI time without runner waits history in CI status
// (../../dashboard/src/IntentCiHistory.tsx) while a landing's CI is pending, on a real
// bare origin (../../dashboard/test-support/support/startOrigin.ts) whose dashboard collects the
// landings this machine's launch records name and checks pending ones again
// at a test's pace: a landing recorded while its CI runs is a pending gap
// after the last point, which CI status reads again with each trunk reading
// and never on time alone, and which becomes a point once its CI completes
// and the trunk reading refreshes (SEED-285#see-landed-ci-wall-time-history
// example 2). The measured point and the empty history are in
// ../../dashboard/frontend-tests/intent/intent-ci-wall-time-history.spec.ts;
// collecting a landing the publication reports is covered in
// ../../dashboard/backend-tests/intent/landed-ci-history-collection.spec.ts.

import { authenticatedReadEndpoint } from "../../dashboard/src/authenticatedReadRules.ts";
import { shortSha } from "../../dashboard/src/baseCiWording.ts";
import { historyGlance } from "../../dashboard/src/ciHistoryGlanceCapability.ts";
import { historyEvidence } from "../../dashboard/src/projectCiHistory.ts";
import { passTimeUntilChecked } from "../../dashboard/test-support/autoRefreshJourney.ts";
import { pausePageClockAt } from "../../dashboard/test-support/dashboardTest.ts";
import {
  buildEvidenceRows,
  buildHistoryReading,
  showBuildHistoryEvidence,
  dayWords,
  historyOf,
  openProjectCiStatus,
  publishTrunk,
} from "../../dashboard/test-support/intentCiHistoryPage.ts";
import { checkCiAgain } from "../../dashboard/test-support/intentCiStatusPage.ts";
import { untilPageReadsAnswered } from "../../dashboard/test-support/pageRequestNotes.ts";
import { expectNoSidewaysScrollIn } from "../../dashboard/test-support/pageLayout.ts";
import type { CiRunAnswer } from "../../dashboard/test-support/support/baseCiActions.ts";
import {
  landedCiHistory,
  recheckingLandedCi,
  storyLandingRecord,
} from "../../dashboard/test-support/support/landedCiHistory.ts";
import {
  landedTrunk,
  landedTrunkRepository,
  passedBetween,
  trunkRun,
} from "../../dashboard/test-support/support/landedCiTrunk.ts";
import { keepLaunchRecords } from "../../dashboard/test-support/support/launchStore.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { originMain } from "../../dashboard/test-support/support/originBacklog.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import type { Page } from "@playwright/test";

// The request counts for trunk judgment, compact history and evidence.
function intentCiReads(page: Page) {
  const reads = { judgment: 0, chart: 0, evidence: 0, legacy: 0 };
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname !== authenticatedReadEndpoint) return;
    const intent = url.searchParams.get("intent");
    if (intent === "ci-status" && url.searchParams.get("kept") !== "1")
      reads.judgment += 1;
    if (intent !== "ci-history") return;
    const history = url.searchParams.get(historyGlance.name);
    if (history === historyGlance.value) reads.chart += 1;
    else if (history === historyEvidence.value) reads.evidence += 1;
    else reads.legacy += 1;
  });
  return reads;
}

// Moves Open Dough's trunk on by a commit no recorded landing names.
async function advanceTrunk(origin: StartOrigin): Promise<void> {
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
      "Advance the trunk",
    )
  ).trim();
  await origin.originGit("update-ref", "refs/heads/main", next, main);
}

test.describe("checking pending landings again", () => {
  test.use({
    extraEnv: recheckingLandedCi,
    originRepository: landedTrunkRepository([
      { title: "ci", kind: "ci-workflow" },
      { title: "first", kind: "code" },
      { title: "second", kind: "code" },
    ]),
  });

  test("a landing recorded while its CI runs is a pending gap after the last point, read again with each trunk reading and never on time alone, that becomes a point once its CI completes and the trunk reading refreshes", async ({
    page,
    dashboard,
    origin,
  }) => {
    await pausePageClockAt(page, new Date());
    // Two landings on trunk from ad hoc sessions, a minute apart: the
    // first's build took 6 min 5 s; the second landed while its CI runs.
    const { landing } = landedTrunk(origin, ["first", "second"]);
    const first = landing("first");
    const second = landing("second");
    const firstRun = trunkRun(
      first.revision,
      41,
      passedBetween("2026-11-05T10:00:00Z", "2026-11-05T10:06:05Z"),
    );
    let runs: readonly CiRunAnswer[] = [
      firstRun,
      trunkRun(second.revision, 42, {
        status: "in_progress",
        createdAt: "2026-11-05T10:30:00Z",
      }),
    ];
    await publishTrunk(page, origin, () => runs);
    // The dashboard has recorded both landings; its next check collects
    // them.
    keepLaunchRecords(dashboard.home, [
      storyLandingRecord(first, "ad hoc"),
      storyLandingRecord(second, "ad hoc"),
    ]);
    await expect
      .poll(() => landedCiHistory(dashboard))
      .toMatchObject({
        body: {
          entries: [
            { kind: "point", revision: first.revision },
            { kind: "gap", waitsFor: "build", revision: second.revision },
          ],
        },
      });

    const reads = intentCiReads(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const panel = await openProjectCiStatus(page);
    const history = historyOf(panel);
    const heading = buildHistoryReading(history).heading;
    const builds = buildHistoryReading(history).evidence;
    const firstPoint = `Nov 5 · 6 min 5 s · exact revision ${shortSha(first.revision)} · Run 41 · attempt 1`;
    // The day the dashboard recorded it, on the reader's clock.
    const pendingGap = `${dayWords(second.at)} · Pending · CI queued or running · landed revision ${shortSha(second.revision)} · Run 42 · attempt 1`;

    await test.step("Then CI status draws the measured build before any evidence request", async () => {
      await expect(heading).toHaveText(
        "CI time without runner waits history 1 measured build · Nov 5",
      );
      await expect(buildHistoryReading(history).chart).toBeVisible();
      expect(reads).toEqual({ judgment: 1, chart: 1, evidence: 0, legacy: 0 });
    });

    await test.step("When I open Builds and evidence", () =>
      showBuildHistoryEvidence(history));

    await test.step("Then the pending gap follows the measured build and links to its run", async () => {
      await expect(buildEvidenceRows(builds)).toHaveText([
        firstPoint,
        pendingGap,
      ]);
      await expect(attemptLink(builds, "Run 42 · attempt 1")).toHaveAttribute(
        "href",
        "https://ci.invalid/runs/42",
      );
      await expectNoSidewaysScrollIn(page, history);
    });

    await test.step("And opening the list reads the displayed evidence once", async () => {
      await untilPageReadsAnswered(page);
      expect(reads).toEqual({ judgment: 1, chart: 1, evidence: 1, legacy: 0 });
    });

    // Its CI completes in 7 min 10 s, and collection measures it.
    runs = [
      firstRun,
      trunkRun(
        second.revision,
        42,
        passedBetween("2026-11-05T10:30:00Z", "2026-11-05T10:37:10Z"),
      ),
    ];
    await expect
      .poll(() => landedCiHistory(dashboard))
      .toMatchObject({
        body: {
          entries: [
            { kind: "point", revision: first.revision },
            { kind: "point", revision: second.revision },
          ],
        },
      });

    await test.step("When a revision check finds the trunk unchanged", async () => {
      await passTimeUntilChecked(page);
      await untilPageReadsAnswered(page);
    });

    await test.step("Then the chart and evidence keep the same reads and the pending gap", async () => {
      expect(reads).toEqual({ judgment: 1, chart: 1, evidence: 1, legacy: 0 });
      await expect(buildEvidenceRows(builds)).toHaveText([
        firstPoint,
        pendingGap,
      ]);
    });

    await test.step("When the trunk moves and the revision check refreshes it", async () => {
      await advanceTrunk(origin);
      await passTimeUntilChecked(page);
      await untilPageReadsAnswered(page);
    });

    await test.step("Then the chart and evidence show the completed build from one updated read each", async () => {
      await expect(buildEvidenceRows(builds)).toHaveText([
        firstPoint,
        `Nov 5 · 7 min 10 s · exact revision ${shortSha(second.revision)} · Run 42 · attempt 1`,
      ]);
      await expect(heading).toHaveText(
        "CI time without runner waits history 2 measured builds · Nov 5",
      );
      expect(reads).toEqual({ judgment: 2, chart: 2, evidence: 2, legacy: 0 });
    });

    await test.step("When I check CI again", () => checkCiAgain(panel));

    await test.step("Then the refreshed judgment and chart reuse the current evidence", async () => {
      await untilPageReadsAnswered(page);
      await expect(
        panel.getByRole("button", { name: "Check again", exact: true }),
      ).toBeEnabled();
      expect(reads).toEqual({ judgment: 3, chart: 3, evidence: 2, legacy: 0 });
    });
  });
});
