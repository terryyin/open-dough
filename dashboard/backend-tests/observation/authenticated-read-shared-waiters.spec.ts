// A read shared at the local authenticated read boundary
// (../../server/ghRead.ts) belongs to the requests waiting on it: one leaving
// leaves it running for the other, the last one leaving ends its `gh`
// process, and closing the server ends it for every request. Tested
// directly against real HTTP and the synthetic `gh`, with the requests made
// to coincide on a held answer as ./authenticated-read-shared-requests.spec.ts makes
// them (../../test-support/support/sharedReads.ts). A single request's disconnect, bound, and
// shutdown: ./authenticated-read-subprocess-lifecycle.spec.ts.

import { expect, test } from "../../test-support/support/pageTest.ts";
import {
  developmentBoundary,
  startDashboardServer,
  type DashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import { waitUntil } from "../../test-support/support/waitUntil.ts";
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
  readAt,
  readUrl,
  refusedMarker,
  servedHolding,
} from "../../test-support/support/sharedReads.ts";

test.describe.configure({ mode: "serial" });

const ghAlive = (server: DashboardServer, alive: boolean) =>
  waitUntil(() => processAlive(server.ghPid()) === alive, {
    timeoutMs: 5_000,
  });
// Once the held call reached GitHub, its `gh` runs until it is answered.
const heldCallReached = async (server: DashboardServer, before: number) => {
  await expect
    .poll(() => server.github.calls.length - before, { timeout: 5_000 })
    .toBeGreaterThanOrEqual(1);
  expect(processAlive(server.ghPid())).toBe(true);
};

test.describe("authenticated read boundary: a shared read belongs to its waiters (development environment)", () => {
  let server: DashboardServer;
  let fixture: Awaited<ReturnType<typeof sharedAllocationsPublished>>;

  test.beforeEach(async () => {
    fixture = await sharedAllocationsPublished();
    server = await startDashboardServer({
      ...developmentBoundary,
      ghTransport: "cli",
    });
  });

  test.afterEach(async () => {
    try {
      await server.close();
    } finally {
      await fixture.cleanup();
    }
  });

  const leaving = (query: string) =>
    abandonedRequest({
      url: `${server.baseURL}/__authenticated-read?source=open-dough${query}`,
      headers: { Origin: server.origin },
    });

  test("a read continues while one of its two requests leaves, and its other request is answered", async () => {
    const { shared, published } = fixture;
    const holding = await servedHolding(
      server,
      shared.matches,
      undefined,
      published,
    );
    const left = leaving(shared.query);
    const staying = readAt(server, shared.query);
    await refusedMarker(server);
    await heldCallReached(server, holding.before);
    left.cutAfter(0);
    await refusedMarker(server);
    expect(processAlive(server.ghPid())).toBe(true);
    holding.release();
    expect(JSON.parse((await staying).body)).toEqual(shared.answer);
    expect(allocationRequestsSince(server, holding.before)).toEqual([
      shared.asked,
    ]);
  });

  test("a read ends once its last request leaves, and a later request asks again", async () => {
    const { shared, published } = fixture;
    const holding = await servedHolding(
      server,
      shared.matches,
      undefined,
      published,
    );
    const first = leaving(shared.query);
    const last = leaving(shared.query);
    await refusedMarker(server);
    await heldCallReached(server, holding.before);
    first.cutAfter(0);
    await refusedMarker(server);
    expect(processAlive(server.ghPid())).toBe(true);
    last.cutAfter(0);
    expect(await ghAlive(server, false)).toBe(true);
    expect(server.ghExitedBy()).toBe("SIGTERM");
    expect(allocationRequestsSince(server, holding.before)).toEqual([
      shared.asked,
    ]);

    holding.release();
    const retried = await readAt(server, shared.query);
    expect(retried.status).toBe(200);
    expect(JSON.parse(retried.body)).toEqual(shared.answer);
    expect(allocationRequestsSince(server, holding.before)).toEqual([
      shared.asked,
      shared.asked,
    ]);
  });
});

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
