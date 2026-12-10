// An actual installed launch and capture.
import type { DashboardServer } from "./dashboardServer.ts";
import type { StartOrigin } from "./startOrigin.ts";
import type { FakeCodex } from "./fakeCodex.ts";
import {
  startReviewRun,
  captureReviewRun,
  retireReviewRun,
} from "./oneShotReview.ts";
import { commit } from "./launchLanding.ts";
import { recordOperation } from "./completionRecovery.ts";

export async function capturedChoice(
  dashboard: DashboardServer,
  origin: StartOrigin,
  native: FakeCodex,
  name: string,
) {
  const nativeSession = native;
  nativeSession.threadId = `review-${name}`;
  const run = await startReviewRun(dashboard);
  commit(run.established.workspace, `${name}.txt`);
  const receipt = captureReviewRun(run, origin);
  retireReviewRun(run, origin, receipt.revision);
  await recordOperation(dashboard, "setRecordDoneAt", [
    "open-dough",
    run.record.session,
    new Date().toISOString(),
  ]);
  return { ...run, receipt, key: receipt.reference, name };
}
