// The Vite plugin hooks (../../server/localBoundaryPlugin.ts) through which the
// local authenticated read boundary (../../server/authenticatedRead.ts) ends its
// owned `gh` subprocesses on shutdown, called directly rather than through a
// Vite server, so that the
// hook is the only possible cause. End-to-end subprocess lifecycle is covered
// in ./authenticated-read-subprocess-lifecycle.spec.ts.

import { expect, test } from "../../test-support/support/pageTest.ts";
import {
  processAlive,
  readPid,
} from "../../test-support/support/processGroup.ts";
import { waitUntil } from "../../test-support/support/waitUntil.ts";
import {
  abandonedRequest,
  rawRequest,
} from "../../test-support/support/rawHttp.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { stalledAllocation } from "../../test-support/support/sharedAllocationReads.ts";
import { readUrl } from "../../test-support/support/sharedReads.ts";

test.describe("authenticated read boundary: closeServer/closePreviewServer hook wiring", () => {
  // This is the specific defect a coordinator review found: this project's
  // installed Vite (8.3.0) does not treat `configureServer`'s/
  // `configurePreviewServer`'s return value as a close hook (that return
  // value is a startup "post hook", called once at startup, never at
  // close). The plugin must instead register its cleanup via the
  // dedicated `closeServer`/`closePreviewServer` plugin hooks. The tests
  // above cannot isolate that fact on their own, because Vite's own graceful
  // `server.close()` also destroys any still-open request socket, which
  // independently triggers this boundary's already-proven
  // `req.on("close")` cancellation path. So this test calls the plugin's
  // `configureServer` and `closeServer` hook functions directly, wired to a
  // plain `http.Server` this test owns -- never Vite's own dev/preview
  // server, and this test's own client connection is never destroyed -- so
  // that calling only `closeServer()` is the sole possible cause of the
  // subprocess ending.
  test("closeServer, called alone with no client disconnect and no Vite httpServer.close(), ends the held gh subprocess", async () => {
    const boundary = await startInProcessAuthenticatedRead({
      ghTransport: "cli",
    });
    const { gh, github } = boundary;
    const { query, release } = await stalledAllocation({
      baseURL: boundary.origin,
      origin: boundary.origin,
      github,
    }).catch(async (error: unknown) => {
      await boundary.close();
      throw error;
    });
    try {
      const before = github.calls.length;
      abandonedRequest({
        url: readUrl(boundary.origin, query),
        headers: { Origin: boundary.origin },
      });
      const becameAlive = await waitUntil(
        () => processAlive(readPid(gh.pidPath)),
        { timeoutMs: 5_000 },
      );
      expect(becameAlive).toBe(true);

      // The isolation: this plain `http.Server` is never closed, and this
      // test's own client connection is never destroyed. Only the plugin's
      // `closeServer` hook function is invoked.
      await boundary.closeBoundary();

      const died = await waitUntil(() => !processAlive(readPid(gh.pidPath)), {
        timeoutMs: 5_000,
      });
      expect(died).toBe(true);
      // The killed `gh` can still deliver its question after the process is
      // gone. Let that delivery land, then the closing answer must not ask.
      await waitUntil(() => github.calls.length > before, { timeoutMs: 1_000 });
      const calls = github.calls.length;
      const later = await rawRequest({
        url: readUrl(boundary.origin, query),
        headers: { Origin: boundary.origin },
      });
      expect(later.status).toBe(503);
      expect(JSON.parse(later.body)).toEqual({
        error: "This dashboard is closing.",
      });
      expect(github.calls).toHaveLength(calls);
    } finally {
      await boundary.close().finally(release);
    }
  });
});
