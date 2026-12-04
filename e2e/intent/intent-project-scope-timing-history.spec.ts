import {
  chooseTimingUnit,
  scopeHistory,
  scopeHistoryReading,
  scopeHistoryChart,
} from "../../dashboard/test-support/intentScopeHistoryPage.ts";
import { expectStackedInOrder } from "../../dashboard/test-support/partArrangement.ts";
// Real collector → Project Intent, without selecting a story. Independent
// scope totals include a measured descendant absent from the visible tree.
import { shortSha } from "../../dashboard/src/baseCiWording.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  openUntilRead,
  untilPageReadsAnswered,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { expectNoSidewaysScrollIn } from "../../dashboard/test-support/pageLayout.ts";
import {
  fileReadingTab,
  proofRegion,
  purposeRegion,
} from "../../dashboard/test-support/intentPerspectivePage.ts";
import {
  childName,
  scopeTable,
} from "../../dashboard/test-support/intentScopeProofPage.ts";
import { openSummary } from "../../dashboard/test-support/intentSummaryCiProofFixtures.ts";
import {
  chooseIntentFile,
  expectNoIntentFile,
} from "../../dashboard/test-support/support/intentStoryPage.ts";
import {
  declaredSummaryComparisonCapturesIn,
  declaredSummaryComparisonHistory,
} from "../../dashboard/test-support/support/intentSummaryStoryComparisonRepository.ts";
import { serveSummaryComparisonStory } from "../../dashboard/test-support/support/intentSummaryStoryComparisonServing.ts";
import {
  recheckingLandedCi,
  restartAsLandedCiReader,
} from "../../dashboard/test-support/support/landedCiHistory.ts";
import {
  recordScopeHistoryLandings,
  retainedProofs,
  serveCollectedScopeFileRuns,
} from "../../dashboard/test-support/support/scopeHistoryCollection.ts";
import {
  collectedScopeHistory,
  expectUnreadableHistoryAnswer,
  withBrokenCollectedHistory,
} from "../../dashboard/test-support/support/collectedScopeHistory.ts";
import { git } from "../../dashboard/test-support/support/storyReviewWorktree.ts";
import { originMain } from "../../dashboard/test-support/support/originBacklog.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";

test.use({
  originRepository: declaredSummaryComparisonHistory(),
  serverMode: "boundary",
  extraEnv: recheckingLandedCi,
});

test("Project Intent reads dated entry, nested folder and file history through its observed uncollected trunk head", async ({
  page,
  dashboard,
  origin,
  github,
}) => {
  const { endpoints, baseline, completion, latest } =
    declaredSummaryComparisonCapturesIn(origin);
  const setup = await serveSummaryComparisonStory(page, origin, endpoints);
  const trunkBuilds = [baseline, completion, latest];
  await recordScopeHistoryLandings(
    dashboard,
    origin,
    setup.identity,
    trunkBuilds.map((range, index) => ({
      ...range,
      at: `2026-11-0${String(index + 5)}T10:10:00.000Z`,
      workflow: "execution" as const,
      receipt: `31000000-0000-4000-8000-00000000000${String(index + 1)}`,
      title: `Collected project build ${String(index + 1)}`,
    })),
  );
  serveCollectedScopeFileRuns(
    setup,
    trunkBuilds.map(
      ({ revision }, index) =>
        [
          revision,
          101 + index,
          `2026-11-0${String(index + 5)}T10:00:00Z`,
          [
            [
              "folder/nested/c.spec.ts",
              [8000, 11000, 9000][index] ?? 0,
              [80, 110, 90][index],
            ],
            ["folder/ghost.spec.ts", 1000, 10],
            ["root.spec.ts", 2000, 20],
          ],
        ] as const,
    ),
  );
  for (const runId of [101, 102, 103]) {
    await expect
      .poll(
        () => retainedProofs(dashboard.home)[`run/${String(runId)}/1`]?.kind,
      )
      .toBe("summary");
  }
  // Publish a head without a recorded landing or measurement. It stays the
  // endpoint even though the live CI judgment can show an older measured build.
  const main = await originMain(origin);
  const endpoint = (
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
      "Uncollected project head",
    )
  ).trim();
  await origin.originGit("update-ref", "refs/heads/main", endpoint, main);
  git(origin.project, "fetch", "--quiet", "origin", "main");
  const reader = await restartAsLandedCiReader(dashboard, origin, "preview");
  try {
    const collected = await collectedScopeHistory(
      reader.origin,
      "dashboard/tests",
      endpoint,
      new Date().toISOString(),
    );
    expect(collected.body).toMatchObject({
      selectedRevision: endpoint,
      availability: "uncollected",
      entries: [
        { kind: "point" },
        { kind: "point" },
        { kind: "point" },
        { kind: "gap" },
      ],
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await openUntilRead(
      page,
      `${reader.origin}/?project=open-dough&perspective=intent`,
    );
    const { intent } = parts(page);
    await expect(
      intent.getByRole("heading", { name: "No story selected", exact: true }),
    ).toBeVisible();
    await expect(intent).not.toHaveAttribute("data-selected-story");
    const summary = await openSummary(intent, "dashboard/tests");
    await untilPageReadsAnswered(page);
    const historicalAcquisitions = () =>
      github.calls.filter(
        ({ request }) => request.kind === "actions-artifact-zip",
      ).length;
    const before = historicalAcquisitions();
    const history = scopeHistory(intent);
    const shown = scopeHistoryReading(history);
    const endpointChart = (unit: string) =>
      scopeHistoryChart(history, unit, "observed trunk endpoint");
    // Three measured trunk builds, then the uncollected endpoint's gap.
    const expectBuilds = async (unit: string, timings: readonly string[]) => {
      const chart = endpointChart(unit);
      await expect(chart.marks).toHaveCount(4);
      for (const [index, timing] of timings.entries())
        await expect(
          chart.mark(`Nov ${String(index + 5)} · ${timing}`),
        ).toHaveCount(1);
      await expect(chart.readout).toContainText(
        "Endpoint · No timing · Observed trunk endpoint was not collected",
      );
    };
    // History reads above the Summary's child table.
    const expectAboveTable = (path: string) =>
      expectStackedInOrder([history, scopeTable(summary, path)]);
    await expect(shown.selected).toContainText(
      `Observed trunk endpoint ${shortSha(endpoint)}`,
    );
    await expect(shown.endpointTime).toHaveAttribute("datetime", /T.*Z$/);
    await expect(shown.status).toHaveText(
      "Observed trunk endpoint not collected",
    );
    await expectBuilds("test cases", ["11.0 s", "14.0 s", "12.0 s"]);
    await expectAboveTable("dashboard/tests");
    await chooseTimingUnit(history, "Test files", "keyboard");
    await expectBuilds("test files", ["110 ms", "140 ms", "120 ms"]);
    await childName(summary, "folder/").first().click();
    await expectBuilds("test cases", ["9.0 s", "12.0 s", "10.0 s"]);
    await expectAboveTable("dashboard/tests/folder");
    await childName(summary, "nested/").first().click();
    await expectBuilds("test cases", ["8.0 s", "11.0 s", "9.0 s"]);
    await expectNoIntentFile(intent, "dashboard/tests/folder/ghost.spec.ts");
    await childName(summary, "c.spec.ts").first().click();
    await expect(purposeRegion(intent)).toBeVisible();
    await fileReadingTab(intent, "Proof").click();
    const file = proofRegion(intent);
    await expectBuilds("test cases", ["8.0 s", "11.0 s", "9.0 s"]);
    await chooseTimingUnit(history, "Test file", "keyboard");
    await expectBuilds("test files", ["80 ms", "110 ms", "90 ms"]);
    await fileReadingTab(intent, "Purpose").click();
    await expect(purposeRegion(intent)).toBeVisible();
    await fileReadingTab(intent, "Proof").click();
    await expectBuilds("test files", ["80 ms", "110 ms", "90 ms"]);
    await expectNoSidewaysScrollIn(page, history);
    // Real store corruption fails the HTTP read; navigation keeps file Proof.
    await withBrokenCollectedHistory(dashboard.home, async (restore) => {
      const failed = await collectedScopeHistory(
        reader.origin,
        "dashboard/tests",
        endpoint,
        new Date().toISOString(),
      );
      expectUnreadableHistoryAnswer(failed);
      await chooseIntentFile(intent, "dashboard/tests/root.spec.ts");
      await expect(shown.failure).toContainText(
        "The collected CI history could not be read.",
      );
      await expect(shown.failure).not.toContainText("gh auth");
      await expect(file).toContainText("dashboard/tests/root.spec.ts");
      restore();
      await shown.retry.click();
      await expect(shown.failure).toHaveCount(0);
      await expect(endpointChart("test cases").marks).toHaveCount(4);
    });
    expect(historicalAcquisitions()).toBe(before);
  } finally {
    await reader.close();
  }
});
