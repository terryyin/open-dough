// Intent's CI comparison at the mounted authenticated read with the execution
// checkout gone: the default Done Actions comparison and a selected range
// read their endpoints and first parents in Review at the verified trunk,
// joining the Board's check, and Actions supplies the exact runs and attempts
// (SEED-435#read-published-ci-inputs-from-local-git slice 6).
import { expect, test } from "../../test-support/support/preparationPage.ts";
import { publishComparedStoryBranch } from "../../test-support/support/storyCiComparisonDoneFixture.ts";
import { serveObservedComparisonAttempts } from "../../test-support/support/storyCiObservedJobs.ts";
import {
  homeReviewRepository,
  renameExecutionCheckout,
} from "../../test-support/support/reviewRepositoryFixture.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";
import { heldUploadPack } from "../support/heldUploadPack.ts";

test("a Done Actions comparison and a selected range read Review at the verified trunk with the execution checkout gone", async ({
  page,
  origin,
  dashboard,
}) => {
  const setup = await publishComparedStoryBranch(page, origin);
  serveObservedComparisonAttempts(setup, "rerun");
  const moved = renameExecutionCheckout(origin);
  // Counts origin's upload-packs, holding none.
  const pack = heldUploadPack(
    origin.machine,
    homeReviewRepository(dashboard.home),
    origin.origin,
    { heldFrom: Number.MAX_SAFE_INTEGER },
  );
  const read = async (query: string) => {
    const answer = await readAt(dashboard, query);
    expect(answer.status, answer.body).toBe(200);
    return JSON.parse(answer.body) as unknown;
  };
  const identity = encodeURIComponent(setup.identity);

  await test.step("the default comparison names each exact endpoint", async () => {
    const [, compared] = await Promise.all([
      read("&fresh=1"),
      read(`&intent=ci-comparison&identity=${identity}`),
    ]);
    // The Board's fresh check and the comparison share one advertisement
    // and one transfer into Review; the absent checkout fetches nothing.
    expect(pack.calls()).toBe(2);
    expect(compared).toMatchObject({
      kind: "comparison",
      phase: "done",
      mode: "story-branch",
      completion: setup.completion,
      branch: {
        kind: "build",
        revision: setup.branchSide,
        selection: "exact",
        runId: 102,
      },
      landed: {
        kind: "build",
        revision: setup.landingMerge ?? setup.completion,
        selection: "exact",
        runId: 103,
        runAttempt: 2,
      },
    });
  });

  await test.step("a selected range uses its exact ends", async () => {
    expect(
      await read(
        `&intent=ci-comparison&identity=${identity}&start=${setup.baseline}&end=${setup.branchSide}`,
      ),
    ).toMatchObject({
      kind: "selection",
      phase: "done",
      range: { start: setup.baseline, end: setup.branchSide },
      selection: { kind: "build", revision: setup.branchSide, runId: 102 },
    });
  });
  moved.restore();
});
