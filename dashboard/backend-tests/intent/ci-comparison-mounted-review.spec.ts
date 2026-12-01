// Intent's CI comparison at the mounted authenticated read with the execution
// checkout gone: the default Done Actions comparison and a selected range
// read their endpoints and first parents in Review at the verified trunk,
// joining the Board's check, and Actions supplies the exact runs and attempts
// (SEED-435#read-published-ci-inputs-from-local-git slice 6).
import { beforeEach, expect, test } from "vitest";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { publishCommittedOrigin } from "../../test-support/committedOrigin.ts";
import {
  developmentBoundary,
  startDashboardServer,
  type DashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import {
  homeReviewRepository,
  renameExecutionCheckout,
} from "../../test-support/support/reviewRepositoryFixture.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";
import { completeComparedStoryHistory } from "../../test-support/support/storyCiComparisonDoneFixture.ts";
import { defaultMixedProofs } from "../../test-support/support/storyCiComparisonEntryProofs.ts";
import {
  serveActionsFor,
  type StoryCiComparisonSetup,
} from "../../test-support/support/storyCiComparisonFixture.ts";
import { serveObservedComparisonAttempts } from "../../test-support/support/storyCiObservedJobs.ts";
import {
  queuedIdentity,
  startOrigin,
} from "../../test-support/support/startOrigin.ts";
import { git } from "../../test-support/support/storyReviewWorktree.ts";
import { heldUploadPack } from "../support/heldUploadPack.ts";

// The mounted server over the declared Done history, its Actions serving
// the first attempts and the landed rerun, the execution checkout moved
// away, and Review counting origin's upload-packs unheld.
let dashboard: DashboardServer;
let setup: StoryCiComparisonSetup;
let pack: ReturnType<typeof heldUploadPack>;

beforeEach(async ({ onTestFinished }) => {
  const origin = await startOrigin(queuedReadyRepository().please());
  onTestFinished(() => {
    origin.cleanup();
  });
  dashboard = await startDashboardServer({
    ...developmentBoundary,
    machine: origin.machine,
    projectFolders: ["open-dough"],
  });
  onTestFinished(() => dashboard.close());
  const history = await completeComparedStoryHistory(origin);
  const committed = await publishCommittedOrigin(dashboard.github, {
    repoDir: origin.origin,
    revision: git(origin.origin, "rev-parse", "main"),
    repository: "terryyin/open-dough",
    follows: true,
    realHistory: true,
  });
  setup = {
    identity: queuedIdentity,
    ...history,
    ...serveActionsFor(committed, {}, defaultMixedProofs(history)),
  };
  serveObservedComparisonAttempts(setup, "rerun");
  const moved = renameExecutionCheckout(origin);
  onTestFinished(() => {
    moved.restore();
  });
  pack = heldUploadPack(
    origin.machine,
    homeReviewRepository(dashboard.home),
    origin.origin,
    { heldFrom: Number.MAX_SAFE_INTEGER },
  );
});

const read = async (query: string) => {
  const answer = await readAt(dashboard, query);
  expect(answer.status, answer.body).toBe(200);
  return JSON.parse(answer.body) as unknown;
};

test("a Done Actions comparison and a selected range read Review at the verified trunk with the execution checkout gone", async () => {
  const identity = encodeURIComponent(setup.identity);

  // The default comparison names each exact endpoint.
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

  // A selected range uses its exact ends.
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
