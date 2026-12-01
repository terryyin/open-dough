// Closing the server ends a read shared at the local authenticated read
// boundary (../../server/ghRead.ts) for every request waiting on it. Tested
// directly against real HTTP and the synthetic `gh`, with the requests made
// to coincide on a held answer (../../test-support/support/sharedReads.ts).
// Departure and the read's own bound:
// ./authenticated-read-owned-lifetime.spec.ts and
// ./authenticated-read-owned-bound.spec.ts. A single request's shutdown:
// ./authenticated-read-subprocess-lifecycle.spec.ts.

import { expect, test } from "../../test-support/support/pageTest.ts";
import {
  developmentBoundary,
  startDashboardServer,
  type DashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import {
  processAlive,
  processRunning,
} from "../../test-support/support/processGroup.ts";
import { abandonedRequest } from "../../test-support/support/rawHttp.ts";
import {
  allocationRequestsSince,
  sharedAllocationsPublished,
} from "../../test-support/support/sharedAllocationReads.ts";
import {
  readUrl,
  refusedMarker,
  servedHolding,
} from "../../test-support/support/sharedReads.ts";

// Once the held call reached GitHub, its `gh` runs until it is answered.
const heldCallReached = async (server: DashboardServer, before: number) => {
  await expect
    .poll(() => server.github.calls.length - before, { timeout: 5_000 })
    .toBeGreaterThanOrEqual(1);
  expect(processAlive(server.ghPid())).toBe(true);
};

test("closing the server ends a read two requests wait on", async () => {
  const { published, shared, cleanup } = await sharedAllocationsPublished();
  const server = await startDashboardServer({
    ...developmentBoundary,
    ghTransport: "cli",
  });
  try {
    const held = await servedHolding(
      server,
      shared.matches,
      undefined,
      published,
    );
    const before = server.ghCalls().length;
    const url = readUrl(server.baseURL, shared.query);
    abandonedRequest({ url, headers: { Origin: server.origin } });
    abandonedRequest({ url, headers: { Origin: server.origin } });
    await refusedMarker(server);
    await heldCallReached(server, held.before);
    const ghPid = server.ghPid();
    await server.close();
    expect(server.ghCalls()).toHaveLength(before + 1);
    expect(allocationRequestsSince(server, held.before)).toEqual([
      shared.asked,
    ]);
    expect(processRunning(ghPid)).toBe(false);
  } finally {
    await server.close();
    await cleanup();
  }
});
