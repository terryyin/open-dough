// Intent's CI history at the mounted authenticated read for a named landing,
// with the execution checkout gone and origin offline: the dispatch offers
// Review, whose Git orders an earlier non-landing build before the landing
// and a future build after it although every timestamp ties; browsing makes
// no origin transfer and no GitHub call
// (SEED-435#read-published-ci-inputs-from-local-git slice 8).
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
  takeOriginOffline,
} from "../../test-support/support/reviewRepositoryFixture.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import { git } from "../../test-support/support/storyReviewWorktree.ts";
import { heldUploadPack } from "../support/heldUploadPack.ts";
import {
  futureExcluded,
  keptTiedHistory,
} from "../support/tiedRetainedHistory.ts";

// The mounted server over the kept tied history published on origin's
// trunk, with Review counting origin's upload-packs unheld.
let origin: StartOrigin;
let dashboard: DashboardServer;
let trunk: Awaited<ReturnType<typeof keptTiedHistory>>;
let pack: ReturnType<typeof heldUploadPack>;

beforeEach(async ({ onTestFinished }) => {
  origin = await startOrigin(queuedReadyRepository().please());
  onTestFinished(() => {
    origin.cleanup();
  });
  dashboard = await startDashboardServer({
    ...developmentBoundary,
    machine: origin.machine,
    projectFolders: ["open-dough"],
  });
  onTestFinished(() => dashboard.close());
  trunk = await keptTiedHistory(origin, dashboard.home);
  await publishCommittedOrigin(dashboard.github, {
    repoDir: origin.origin,
    revision: git(origin.origin, "rev-parse", "main"),
    repository: "terryyin/open-dough",
    follows: true,
    realHistory: true,
  });
  pack = heldUploadPack(
    origin.machine,
    homeReviewRepository(dashboard.home),
    origin.origin,
    { heldFrom: Number.MAX_SAFE_INTEGER },
  );
});

test("a named landing's retained history is ordered in Review with the checkout absent and origin offline", async () => {
  // The Board's check brings the published trunk into Review.
  expect((await readAt(dashboard, "&fresh=1")).status).toBe(200);
  const moved = renameExecutionCheckout(origin);
  const offline = takeOriginOffline(origin);
  try {
    const transfers = pack.calls();
    const asked = dashboard.github.calls.length;
    const selected = trunk.revision("selected");
    const answer = await readAt(
      dashboard,
      `&intent=ci-history&revision=${selected}&through=${encodeURIComponent(
        new Date().toISOString(),
      )}`,
    );
    expect(answer.status, answer.body).toBe(200);
    expect(JSON.parse(answer.body)).toMatchObject({
      selectedRevision: selected,
      reference: futureExcluded(selected).answer.reference,
    });
    expect(pack.calls()).toBe(transfers);
    expect(dashboard.github.calls.length).toBe(asked);
  } finally {
    offline.restore();
    moved.restore();
  }
});
