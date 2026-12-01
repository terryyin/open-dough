import { returnToBoard } from "../../dashboard/test-support/reviewChangesPage.ts";
import { shortSha } from "../../dashboard/src/baseCiWording.ts";
import {
  ciProofReading,
  artifactId,
  expectProofRows,
  proofCalls,
  proofOf,
  type ProofRow,
} from "../../dashboard/test-support/intentCiProofPage.ts";
import {
  ciStatusReading,
  expectCiAnswer,
  chooseCiStatus,
  runUrl,
} from "../../dashboard/test-support/intentCiStatusPage.ts";
// The CI proof of a running result in Intent's CI status tab
// (../../dashboard/src/IntentCiProof.tsx): a running story branch shows its completed ancestor's run's proof,
// naming that ancestor's revision and run, not the running commit's; and a
// summary already read for that run attempt is remembered, so showing the
// tab again judges again but never asks GitHub for the proof again.
// A Summary names that same story-branch and
// ancestor evidence (../../dashboard/src/IntentScopeProof.tsx). Why no proof can be shown:
// ./intent-ci-proof-reasons.spec.ts.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";

import { intentLocationName } from "../../dashboard/test-support/intentPerspectivePage.ts";
import {
  browseStoryFiles,
  goToStoryHome,
} from "../../dashboard/test-support/intentModePage.ts";
import {
  scopeFigures,
  summaryRegion,
} from "../../dashboard/test-support/intentScopeProofPage.ts";
import {
  evidenceLabels,
  expectAttemptAt,
  expectAttemptLinked,
  expectLeadingEvidenceLabels,
  expectLabelInFull,
} from "../../dashboard/test-support/ciEvidenceLabelsPage.ts";

import { running } from "../../dashboard/test-support/intentCiStoryBoard.ts";
import {
  mainRun,
  publishStoryCi,
  repository,
  reviewCiStatusAfterToggling,
} from "../../dashboard/test-support/intentCiStoryRecords.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  proofSummaryForEntries,
  runArtifactsAnswer,
  summaryZipAnswer,
} from "../../dashboard/test-support/support/ciProofArtifacts.ts";
import { intentSettingsText } from "../../dashboard/test-support/support/intentSettingsFile.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";

const checksRow: ProofRow = ["tests", "5 passed test files", "No timings"];

test("a running story branch shows its completed ancestor's run's proof, and showing the tab again for that run attempt downloads nothing again", async ({
  page,
  afterGitHubStops,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const ci = await publishStoryCi(page, afterGitHubStops, {
    ".planning/open-dough.json": intentSettingsText(
      makeMe.intentSettings
        .withLocations(
          makeMe.anIntentLocation
            .at("tests")
            .ofKind("shell", ["*.sh"])
            .please(),
        )
        .please(),
    ),
    "tests/a.sh": "#!/usr/bin/env bash\n",
  });
  const { login, signup, started } = ci.revisions;
  const ancestor = makeMe.aCiProofCollectorRun
    .with({ repository, runId: 12, attempt: 2, revision: signup })
    .please();
  ci.runs.main = [
    makeMe.aCiRun
      .with({
        headSha: login,
        conclusion: "success",
        url: mainRun,
        databaseId: 11,
      })
      .please(),
    makeMe.aCiRun
      .with({
        headSha: signup,
        conclusion: "success",
        url: mainRun,
        databaseId: 12,
        attempt: 2,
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
  const summary = proofSummaryForEntries(ancestor, [
    makeMe.aCiProofEntry.at("tests").counting(5, "file").please(),
  ]);
  ci.published.serveCi((call) => {
    const { kind } = call.request;
    if (kind === "actions-run-artifacts")
      return runArtifactsAnswer(ancestor, artifactId);
    if (kind === "actions-artifact-zip") return summaryZipAnswer(summary);
    return ci.answer(call);
  });
  const calls = ci.published.requests;
  await openUntilRead(page, "/?project=open-dough&perspective=intent");
  // The trunk's homepage shows its own run 11 and reads that run's proof;
  // its read settles before the story's proof calls are counted.
  const trunkProof = proofOf(await chooseCiStatus(parts(page).intent));
  await expectAttemptAt(trunkProof, "Run 11 · attempt 1", shortSha(login));
  await expect(ciProofReading(trunkProof).unavailable).toBeVisible();
  const before = proofCalls(calls).length;
  const panel = await reviewCiStatusAfterToggling(page, running.title);
  const proof = proofOf(panel);

  await test.step("Proof names the ancestor's revision and run, not the running commit", async () => {
    await expectCiAnswer(
      panel,
      `Running at ${shortSha(started)} (Start the story)`,
    );
    await expectLeadingEvidenceLabels(evidenceLabels(proof), [
      "Run 12 · attempt 2",
      `Revision ${shortSha(signup)}`,
      "Completed ancestor",
    ]);
    await expectLabelInFull(
      proof,
      "Completed ancestor",
      "The completed ancestor of the running result",
    );
    await expectAttemptLinked(proof, "Run 12 · attempt 2", mainRun);
    // A screen reader in browse mode hears each label from its content.
    // Quote the revision code: Playwright's aria YAML quotes hex-like
    // values in CI while leaving them bare locally; both forms match a
    // double-quoted expected string.
    await expect(evidenceLabels(proof)).toMatchAriaSnapshot(`
      - list "CI evidence":
        - listitem:
          - link "Run 12 · attempt 2"
        - listitem:
          - text: Revision
          - code: "${shortSha(signup)}"
        - listitem: Completed ancestor , The completed ancestor of the running result
        - listitem: CI wall time not recorded , This attempt's CI read has no start and completion times.
    `);
    await expectProofRows(proof, [checksRow]);
    await expect(proof).not.toContainText(shortSha(started));
    expect(proofCalls(calls).slice(before)).toEqual([
      "artifacts of run 12: ci-proof-summary-attempt-2",
      `zip ${String(artifactId)}`,
    ]);
  });

  await test.step("a Summary names that story branch's ancestor evidence and its counts", async () => {
    const intent = parts(page).intent;
    await browseStoryFiles(intent);
    await intentLocationName(intent, "tests").click();
    const summary = summaryRegion(intent);
    await expectLeadingEvidenceLabels(evidenceLabels(summary), [
      "Run 12 · attempt 2",
      `Revision ${shortSha(signup)}`,
      `Branch ${running.branch}`,
      "Completed ancestor",
    ]);
    await expectLabelInFull(
      summary,
      `Branch ${running.branch}`,
      `The story branch of ${running.title}`,
    );
    await expect(
      scopeFigures(summary, "tests").getByRole("definition"),
    ).toHaveText([...checksRow.slice(1), "1 of 1 part present"]);
    expect(proofCalls(calls).slice(before)).toHaveLength(2);
  });

  await test.step("When I go back to Story Home", () =>
    goToStoryHome(parts(page).intent));

  await test.step("shown again, the tab judges again and shows the remembered proof without asking GitHub for it", async () => {
    const judgedBefore = calls.filter(
      ({ request }) => request.kind === "actions-runs",
    ).length;
    const proofBefore = proofCalls(calls).length;
    await returnToBoard(page);
    await page.goBack();
    // Kept answer shows the proof at once; wait for the fresh judgment so
    // the re-read's actions-runs are counted before asserting.
    await expectProofRows(proof, [checksRow]);
    await expectAttemptAt(proof, "Run 12 · attempt 2", shortSha(signup));
    await expect(ciStatusReading(panel).checking).toHaveCount(0);
    await expect(ciStatusReading(panel).freshness).toContainText("Checked at");
    expect(
      calls.filter(({ request }) => request.kind === "actions-runs").length,
    ).toBeGreaterThan(judgedBefore);
    expect(proofCalls(calls).length).toBe(proofBefore);
  });
});
