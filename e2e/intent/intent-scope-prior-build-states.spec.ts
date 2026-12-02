// Normal local readers of canonical raw proof expose the selection signature
// separately from measured completeness; never supply a finished average.
// Retained history feeds the real authenticated read of the Done story the
// worker keeps (../../dashboard/test-support/support/projectScopeHistoryFixture.ts).
import { shortSha } from "../../dashboard/src/baseCiWording.ts";
import {
  fileReadingTab,
  proofRegion,
} from "../../dashboard/test-support/intentPerspectivePage.ts";
import { openSummary } from "../../dashboard/test-support/intentSummaryCiProofFixtures.ts";
import {
  chooseTimingUnit,
  expectScopeReadout,
  scopeHistory,
  scopeHistoryChart,
} from "../../dashboard/test-support/intentScopeHistoryPage.ts";
import { childName } from "../../dashboard/test-support/intentScopeProofPage.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { summaryComparisonChanges } from "../../dashboard/test-support/support/intentSummaryStoryComparisonFixture.ts";
import {
  declaredSummaryComparisonEndpointsIn,
  declaredSummaryComparisonPriors,
} from "../../dashboard/test-support/support/intentSummaryStoryComparisonRepository.ts";
import { serveSummaryComparisonStory } from "../../dashboard/test-support/support/intentSummaryStoryComparisonServing.ts";
import {
  chooseIntentFile,
  storyTitle,
} from "../../dashboard/test-support/support/intentStoryPage.ts";
import { keepLandedCiHistory } from "../../dashboard/test-support/support/landedCiHistory.ts";
import { expect } from "../../dashboard/test-support/support/preparationPage.ts";
import { test } from "../../dashboard/test-support/support/projectScopeHistoryFixture.ts";
import { openCollectedHistoryStory } from "../../dashboard/test-support/support/scopeHistoryCollectedPage.ts";
import { scopePriorReferenceHistory } from "../../dashboard/test-support/support/scopePriorReferenceHistory.ts";
import { openSummaryComparison } from "../../dashboard/test-support/support/selectDoneStoryForSummaryComparison.ts";

test("partial selected timing beside a zero prior average and missing terminal identity retain honest scope references and separate historical segments", async ({
  page,
  dashboard,
  origin,
  github,
}) => {
  const setup = await serveSummaryComparisonStory(
    page,
    origin,
    declaredSummaryComparisonEndpointsIn(origin),
  );
  const priors = declaredSummaryComparisonPriors(origin);
  const partial = makeMe.aCiProof
    .forRun({ revision: setup.completion, runId: 103 })
    .entries([
      makeMe.aCiProofEntry
        .at("dashboard/tests")
        .holding(
          makeMe.aCiProofEvidence
            .inUnit("case")
            .brokenDown({
              path: "dashboard/tests/folder/a.spec.ts",
              passed: 1,
              durationMs: 1200,
            })
            .missingPart(2)
            .please(),
        )
        .please(),
    ])
    .please();
  await keepLandedCiHistory(
    dashboard.home,
    scopePriorReferenceHistory(origin, setup, [0, 0, 0, 0, 0], {
      priorRevisions: priors.slice(-5),
      selectedProof: partial,
    }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  const { intent } = await openCollectedHistoryStory(page, dashboard.origin);
  const ciCalls = () =>
    github.calls.filter(({ request }) => request.kind.startsWith("actions-"));
  const before = ciCalls().length;
  const summary = await openSummaryComparison(intent, "dashboard/tests");
  const history = scopeHistory(summary);
  const landing = `Selected landing ${shortSha(setup.completion)}`;
  // A partial selected timing: its status beside the usable average, no change.
  await expectScopeReadout(history, {
    selected: `${landing} · No timing · Partial: part 2 of 2 missing`,
    average: "Prior-build average · 0 ms · 5 prior builds used",
  });
  await expect(scopeHistoryChart(history, "test cases").average).toHaveCount(1);
  // No terminal signature: keep both declared units and a different owner's
  // complete reading, without choosing either as a combined reference.
  await keepLandedCiHistory(
    dashboard.home,
    scopePriorReferenceHistory(origin, setup, [100, 100, 100, 100, 100, 100], {
      priorRevisions: priors,
      selectedProof: makeMe.aCiProof.unavailableBecause("expired").please(),
      priorIdentities: {
        5: { entry: "dashboard/tests/folder", units: ["file"] },
      },
    }),
  );
  await chooseIntentFile(intent, summaryComparisonChanges.modified);
  await openSummary(intent, "dashboard/tests");
  await childName(summary, "folder/").first().click();
  const unidentified =
    "Prior-build average · Scope identity unavailable · 0 prior builds used";
  await expectScopeReadout(history, {
    selected: `${landing} · No timing · Expired CI proof summary`,
    average: unidentified,
  });
  const cases = scopeHistoryChart(history, "test cases");
  await expect(cases.average).toHaveCount(0);
  await expect(cases.readout).toContainText("Expired CI proof summary");
  await chooseTimingUnit(history, "Test files", "pointer");
  await expect(scopeHistoryChart(history, "test files").measured).toHaveCount(
    6,
  );
  await expect(history).toContainText(unidentified);
  await chooseIntentFile(intent, summaryComparisonChanges.modified);
  await fileReadingTab(intent, "Proof").click();
  await expect(proofRegion(intent)).toContainText(unidentified);
  await expect(storyTitle(intent)).toHaveText("Story A");
  expect(ciCalls()).toHaveLength(before);
});
