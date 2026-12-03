import { comparisonReading } from "../../dashboard/test-support/intentCiComparisonPage.ts";
// A Done adapter planning-only landing without its own attempt reports the
// missing run; its first parent's attempt supplies no substitute timing.
// Parameterized discover-build comparison journeys stay in
// ./intent-ci-comparison-adapter.spec.ts.
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { shortSha } from "../../dashboard/src/baseCiWording.ts";
import { adapterProject } from "../../dashboard/test-support/intentCiAdapterProofProject.ts";
import { expectNoRunOrAttemptIds } from "../../dashboard/test-support/support/expectCiComparisonSourceCue.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { selectDoneStoryForCiComparison } from "../../dashboard/test-support/support/selectDoneStoryForCiComparison.ts";
import {
  unbuiltStoryLanding,
  unbuiltStoryLandingRepository,
} from "../../dashboard/test-support/support/storyCiComparisonSkippedLandingFixture.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";

const repository = "terryyin/open-dough";

test.use({ originRepository: unbuiltStoryLandingRepository() });

test("a Done adapter planning-only landing without its own attempt shows the missing run without substitute timing", async ({
  page,
  origin,
  dashboard,
  github,
}) => {
  const setup = unbuiltStoryLanding(origin);
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: setup.verifiedTrunk,
    repository,
    follows: true,
    realHistory: true,
  });
  const adapter = adapterProject(dashboard.home);
  const startedAt = "2026-11-05T13:30:00Z";
  const baselineAttempt = makeMe.aCiAdapterAttempt
    .passed({
      sha: setup.olderBaseline,
      runId: "baseline",
      attemptId: "a-base",
      branch: "main",
      startedAt: "2026-11-05T12:00:00Z",
      completedAt: "2026-11-05T12:03:00Z",
    })
    .please();
  const equivalentAttempt = makeMe.aCiAdapterAttempt
    .passed({
      sha: setup.trunkSide,
      runId: "equivalent",
      attemptId: "a-eq",
      branch: "main",
      startedAt,
      completedAt: "2026-11-05T13:35:00Z",
    })
    .please();
  const branchAttempt = makeMe.aCiAdapterAttempt
    .passed({
      sha: setup.branchSide,
      runId: "branch",
      attemptId: "a-branch",
      branch: setup.branch,
      startedAt: "2026-11-05T13:00:00Z",
      completedAt: "2026-11-05T13:03:20Z",
    })
    .please();
  adapter.answer({
    discover: {
      main: [baselineAttempt, equivalentAttempt],
      [setup.branch]: [branchAttempt],
    },
    proof: { unavailable: "no summary retained for this attempt" },
  });

  const { panel } = await selectDoneStoryForCiComparison(page);
  const landedIdentity = comparisonReading(panel).identities.nth(2);
  await expect(landedIdentity).toContainText(
    `No build at ${shortSha(setup.landingMerge)}: CI has no run for this revision.`,
  );
  await expect(landedIdentity).not.toContainText("equivalent build");
  await expect(landedIdentity).not.toContainText(shortSha(setup.trunkSide));
  await expectNoRunOrAttemptIds(landedIdentity);
  await expect(comparisonReading(panel).wallTimes.nth(2)).toHaveText("—");
  await expect(comparisonReading(panel).activeComparison).toHaveText(
    "Baseline compared with Branch",
  );
  expect(
    github.calls.filter(({ request }) => request.kind.startsWith("actions-")),
  ).toEqual([]);
});
