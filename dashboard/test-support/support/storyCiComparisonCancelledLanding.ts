import { comparisonReading } from "../intentCiComparisonPage.ts";
// Cancelled Story Branch landings on Intent's CI timing comparison (SEED-254):
// later trunk builds' proofs, runs listings asked per later revision, and
// Landed's identity, figures and unused reason.

import { type Locator, type Page } from "@playwright/test";
import { githubFor } from "../dashboardTest.ts";
import {
  mixedEntrySummary,
  proofRun,
  type ComparisonProofServe,
} from "./storyCiComparisonFixture.ts";

// A usable proof summary for a later trunk build's run at `revision`.
export function laterProof(
  runId: number,
  revision: string,
): Record<number, ComparisonProofServe> {
  return {
    [runId]: {
      kind: "summary",
      artifactId: runId * 10,
      summary: mixedEntrySummary(proofRun(runId, revision), "landed"),
    },
  };
}

// Runs listings asked per revision (`head_sha=`).
export function runListingsAt(
  page: Page,
  revisions: readonly string[],
): number[] {
  const calls = githubFor(page).calls;
  return revisions.map(
    (revision) =>
      calls.filter(
        ({ request }) =>
          request.kind === "actions-runs" && request.headSha === revision,
      ).length,
  );
}

export function landedOf(panel: Locator) {
  return {
    identity: comparisonReading(panel).identities.nth(2),
    wall: comparisonReading(panel).wallTimes.nth(2),
  };
}
