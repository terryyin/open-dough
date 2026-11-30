// Candidates recover at the same Git pin after local object damage and a
// subsequent transport interruption.
// Synthetic rate-limit / malformed UI cases live in
// dashboard/frontend-tests/intent/intent-candidates-read-recovery.spec.ts.

import {
  expect,
  githubFor,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import {
  openDoughCandidatesRecord,
  testOptimizationCandidatesPath,
} from "../../dashboard/test-support/intentCandidatesFixtures.ts";
import { openDough } from "../../dashboard/test-support/intentCodeBrowseFixtures.ts";
import {
  advanceRecoveryClock,
  candidatesRequest,
  countCandidatesReads,
  openCandidatesProject,
  opened,
  publishedCandidates,
  readFailure,
  readRetry,
} from "../../dashboard/test-support/intentReadRecoveryPage.ts";
import {
  damageReviewObject,
  looseReviewObjects,
} from "./intentReviewObject.ts";

test.use({ extraEnv: looseReviewObjects });

test("candidates recover at the same revision after a damaged local blob and a further unreachable boundary", async ({
  page,
  dashboard,
}) => {
  await pausePageClockAt(page, opened);
  const published = publishedCandidates();
  const revision = serveCommitted(
    page,
    openDough.repository,
    published,
    published,
  );
  const project = await openCandidatesProject(page, revision);
  const reads = countCandidatesReads(page);
  const github = githubFor(page);
  const damaged = damageReviewObject(
    dashboard.home,
    openDough.repository,
    revision,
    testOptimizationCandidatesPath,
  );
  try {
    const failing = page.waitForResponse(candidatesRequest);
    const record = await project.openCandidates();
    const problem = readFailure(record);
    await expect(problem).toContainText("could not be read at this revision");
    await expect(readRetry(problem)).toBeVisible();
    const failure = await failing;
    expect(failure.status()).toBe(200);
    expect(await failure.json()).toEqual({
      revision,
      candidates: null,
      candidatesProblem: "unreadable",
      recovery: "transient",
    });

    damaged.restore();
    await page.route(
      candidatesRequest,
      (route) => route.abort("connectionreset"),
      { times: 1 },
    );
    await advanceRecoveryClock(page, 14_999);
    expect(reads()).toBe(1);
    await advanceRecoveryClock(page, 251);
    expect(reads()).toBe(2);
    await expect(problem).toBeVisible();

    await advanceRecoveryClock(page, 29_000);
    expect(reads()).toBe(2);
    const recovering = page.waitForResponse(candidatesRequest);
    await advanceRecoveryClock(page, 1_250);
    expect(reads()).toBe(3);
    const recovered = await recovering;
    expect(recovered.status()).toBe(200);
    expect(await recovered.json()).toEqual({
      revision,
      candidates: openDoughCandidatesRecord,
    });
    await expect(problem).toHaveCount(0);
    await expect(
      record.getByRole("region", { name: "Pending candidates" }),
    ).toContainText("launch-records-poll-waits");
    await expect(
      record.getByRole("region", { name: "Accepted necessary costs" }),
    ).toContainText("story-review-completed-journey-landed-runs-tail");
    expect(
      github.calls.filter(
        ({ request }) =>
          request.kind === "content" &&
          request.path === testOptimizationCandidatesPath,
      ),
    ).toEqual([]);
  } finally {
    damaged.restore();
  }
});
