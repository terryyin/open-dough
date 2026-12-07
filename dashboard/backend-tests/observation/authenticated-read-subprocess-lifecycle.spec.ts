// The launched private boundary process holds pinned REST reads that the
// machine's request owner runs: on its own shutdown signal it exits, and the
// owner then ends the read's subprocess. The in-process
// close hook, shared and queued reads, and the closing refusal:
// ./authenticated-read-owned-close.spec.ts. Disconnect and the read's own
// bound: ./authenticated-read-owned-lifetime.spec.ts and
// ./authenticated-read-owned-bound.spec.ts.

import { expect, onTestFinished, test } from "vitest";
import {
  developmentBoundary,
  startDashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import {
  processAlive,
  processRunning,
  signal,
} from "../../test-support/support/processGroup.ts";
import { abandonedRequest } from "../../test-support/support/rawHttp.ts";
import { stalledAllocation } from "../../test-support/support/sharedAllocationReads.ts";
import { readUrl } from "../../test-support/support/sharedReads.ts";

// A launched boundary and real CLI child under load can outlast Vitest's 5s
// default.
const launchedBoundaryCaseMs = 30_000;

test(
  "ends a held pinned read when the launched boundary exits on its own shutdown signal",
  async () => {
    const server = await startDashboardServer({
      ...developmentBoundary,
      liveServer: "separate process",
      ghTransport: "cli",
    });
    onTestFinished(() => server.close());
    const { query, release } = await stalledAllocation(server);
    onTestFinished(release);
    // Left open: this client never disconnects, so only the signal acts.
    abandonedRequest({
      url: readUrl(server.baseURL, query),
      headers: { Origin: server.origin },
    });
    await expect
      .poll(() => processAlive(server.ghPid()), { timeout: 5_000 })
      .toBe(true);
    const boundaryPid = server.pid;
    const ghPid = server.ghPid();

    signal(boundaryPid, "SIGTERM");

    // Observed before the fixture's close, which could sweep the child itself.
    await expect
      .poll(() => processRunning(boundaryPid), { timeout: 10_000 })
      .toBe(false);
    // `gh` runs in the machine's detached request owner, which ends the call
    // once it sees the exited boundary's connection close: after that exit,
    // and long before the read's own 30 s bound would end it.
    await expect
      .poll(() => processRunning(ghPid), { timeout: 5_000 })
      .toBe(false);
  },
  launchedBoundaryCaseMs,
);
