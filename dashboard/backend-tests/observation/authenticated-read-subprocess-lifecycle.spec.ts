// The authenticated read boundary owns pinned REST subprocesses. This proves
// they end on server shutdown. Disconnect and the read's own bound:
// ./authenticated-read-owned-lifetime.spec.ts and
// ./authenticated-read-owned-bound.spec.ts. Shared branch listing ownership is
// covered in the dedicated listing boundary specs.

import { expect, test } from "../../test-support/support/pageTest.ts";
import {
  processAlive,
  processRunning,
} from "../../test-support/support/processGroup.ts";
import { stalledAllocation } from "../../test-support/support/sharedAllocationReads.ts";
import { readUrl } from "../../test-support/support/sharedReads.ts";
import {
  developmentBoundary,
  startDashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import { waitUntil } from "../../test-support/support/waitUntil.ts";
import { abandonedRequest } from "../../test-support/support/rawHttp.ts";

test.describe("authenticated read boundary: subprocess ownership across server shutdown", () => {
  // Left outstanding on purpose: each test's client never disconnects it.
  // Only `server.close()` acts. An earlier read case also destroyed
  // the connection after close, which confounded the result with the
  // request-disconnect path. The next describe isolates plugin-hook wiring;
  // these prove no owned subprocess survives a real shutdown.
  test("ends a held pinned read when the server itself closes", async () => {
    const server = await startDashboardServer({
      ...developmentBoundary,
      liveServer: "separate process",
      ghTransport: "cli",
    });
    const { query, release } = await stalledAllocation(server);
    try {
      abandonedRequest({
        url: readUrl(server.baseURL, query),
        headers: { Origin: server.origin },
      });
      const becameAlive = await waitUntil(() => processAlive(server.ghPid()), {
        timeoutMs: 5_000,
      });
      expect(becameAlive).toBe(true);
      const ghPid = server.ghPid();
      await server.close();
      // Already over once `close()` resolves: the harness removes the
      // directory this `gh` writes into, so it must not outlive the close.
      expect(processRunning(ghPid)).toBe(false);
    } finally {
      await release();
    }
  });
});
