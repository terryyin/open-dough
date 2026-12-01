// Intent's CI history at the mounted authenticated read for a named landing,
// with the execution checkout gone and origin offline: the dispatch offers
// Review, whose Git orders an earlier non-landing build before the landing
// and a future build after it although every timestamp ties; browsing makes
// no origin transfer and no GitHub call
// (SEED-435#read-published-ci-inputs-from-local-git slice 8).
import { expect, test } from "../../test-support/support/preparationPage.ts";
import {
  homeReviewRepository,
  renameExecutionCheckout,
  takeOriginOffline,
} from "../../test-support/support/reviewRepositoryFixture.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";
import { heldUploadPack } from "../support/heldUploadPack.ts";
import {
  futureExcluded,
  keptTiedHistory,
} from "../support/tiedRetainedHistory.ts";

test("a named landing's retained history is ordered in Review with the checkout absent and origin offline", async ({
  origin,
  dashboard,
}) => {
  const trunk = await keptTiedHistory(origin, dashboard.home);
  // Counts origin's upload-packs, holding none.
  const pack = heldUploadPack(
    origin.machine,
    homeReviewRepository(dashboard.home),
    origin.origin,
    { heldFrom: Number.MAX_SAFE_INTEGER },
  );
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
