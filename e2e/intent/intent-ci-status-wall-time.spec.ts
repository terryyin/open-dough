import { reviewCurrentScope } from "../../dashboard/test-support/reviewChangesPage.ts";
import { shortSha } from "../../dashboard/src/baseCiWording.ts";
import {
  ciStatusReading,
  expectCiAnswer,
  chooseCiStatus,
  judged,
  publishProject,
  runUrl,
  trunkCi,
} from "../../dashboard/test-support/intentCiStatusPage.ts";
// CI wall time of the attempt Intent's homepage shows
// (../../dashboard/src/IntentCiProof.tsx, ../../dashboard/src/ciProofTimeWords.ts): a listed Actions run
// 10:00→10:03 shows CI wall time 3 min with the attempt; a running result
// shows its completed ancestor's wall time; a ciAdapter attempt without
// startedAt/completedAt shows CI wall time not recorded (SEED-239 examples
// 2 and 7).

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  evidenceLabel,
  evidenceLabels,
  expectEvidenceLabels,
  expectInFull,
  expectLeadingEvidenceLabels,
  labelWords,
} from "../../dashboard/test-support/ciEvidenceLabelsPage.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  adapterProject,
  openAdapterProof,
  passed,
  testsSummary,
  uuid,
} from "../../dashboard/test-support/intentCiAdapterProofProject.ts";
import { measureHistoryTitleWords } from "../../dashboard/src/ciHistoryMeasureCapability.ts";
import {
  buildHistoryReading,
  historyOf,
} from "../../dashboard/test-support/intentCiHistoryPage.ts";
import { proofOf } from "../../dashboard/test-support/intentCiProofPage.ts";

import { openDough } from "../../dashboard/test-support/intentCodeBrowseFixtures.ts";
import { running } from "../../dashboard/test-support/intentCiStoryBoard.ts";
import {
  mainRun,
  publishStoryCi,
  reviewCiStatusAfterToggling,
} from "../../dashboard/test-support/intentCiStoryRecords.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";

const wallTime = "CI wall time 3 min";
const notRecorded = "CI wall time not recorded";

test("a listed run from 10:00 to 10:03 shows CI wall time 3 min with the attempt", async ({
  afterGitHubStops,
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const published = await publishProject(page, openDough, afterGitHubStops);
  published.serveCi(
    trunkCi(() => [
      makeMe.aCiRun
        .with({
          headSha: judged,
          conclusion: "success",
          url: runUrl,
          databaseId: 41,
          startedAt: "2026-11-05T10:00:00Z",
          completedAt: "2026-11-05T10:03:00Z",
        })
        .please(),
    ]),
  );
  await openUntilRead(page);
  await reviewCurrentScope(page);
  const { intent } = parts(page);
  const panel = await chooseCiStatus(intent);
  const proof = proofOf(panel);
  await expectCiAnswer(panel, `Passed at ${shortSha(judged)} (Add login)`);
  await expectEvidenceLabels(evidenceLabels(proof), [
    "Run 41 · attempt 1",
    `Revision ${shortSha(judged)}`,
    wallTime,
  ]);
});

test("a running result shows its completed ancestor's CI wall time", async ({
  page,
  afterGitHubStops,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const ci = await publishStoryCi(page, afterGitHubStops);
  const { login, signup, started } = ci.revisions;
  ci.runs.main = [
    makeMe.aCiRun
      .with({
        headSha: login,
        conclusion: "success",
        url: mainRun,
        databaseId: 11,
        startedAt: "2026-11-05T09:00:00Z",
        completedAt: "2026-11-05T09:05:00Z",
      })
      .please(),
    makeMe.aCiRun
      .with({
        headSha: signup,
        conclusion: "success",
        url: mainRun,
        databaseId: 12,
        attempt: 2,
        startedAt: "2026-11-05T10:00:00Z",
        completedAt: "2026-11-05T10:03:00Z",
      })
      .please(),
  ];
  ci.runs[running.branch] = [
    makeMe.aCiRun
      .with({
        headSha: started,
        status: "in_progress",
        url: runUrl,
        databaseId: 13,
      })
      .please(),
  ];
  await openUntilRead(page, "/?project=open-dough&perspective=intent");
  await chooseCiStatus(parts(page).intent);
  const panel = await reviewCiStatusAfterToggling(page, running.title);
  const proof = proofOf(panel);
  await expectCiAnswer(
    panel,
    `Running at ${shortSha(started)} (Start the story)`,
  );
  await expectEvidenceLabels(evidenceLabels(proof), [
    "Run 12 · attempt 2",
    `Revision ${shortSha(signup)}`,
    "Completed ancestor",
    wallTime,
  ]);
});

test("a ciAdapter attempt without start and completion shows CI wall time not recorded", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  const {
    revisions: { login },
  } = await publishStoryCi(page, afterGitHubStops);
  const adapter = adapterProject(dashboard.home);
  adapter.answer({
    discover: { main: [passed(uuid, uuid, login, "main")] },
    proof: testsSummary(uuid, login),
  });
  const { panel, proof } = await openAdapterProof(page);
  await expect(ciStatusReading(panel).state).toContainText("Passed");
  await expectLeadingEvidenceLabels(evidenceLabels(proof), [`Attempt ${uuid}`]);
  const wall = evidenceLabel(proof, notRecorded);
  await expect(labelWords(wall)).toHaveText(notRecorded);
  await expectInFull(
    wall,
    "This attempt's CI read has no start and completion times.",
  );
  const history = historyOf(panel);
  await expect(buildHistoryReading(history).heading).toHaveText(
    measureHistoryTitleWords,
  );
  await expect(history).toContainText(
    "No dashboard-recorded landings have been measured yet.",
  );
  expect(adapter.jobsRequests()).toEqual([]);
});
