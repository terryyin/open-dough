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
  askedSince,
  stalledCommitTime,
  readAt,
  readUrl,
  refusedMarker,
  servedHolding,
  sharedSeedPath,
  commitTimeRead,
  isSharedCommitTime,
  sharedSeedCommittedAt,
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

  test.beforeEach(async () => {
    server = await startDashboardServer({
      ...developmentBoundary,
      ghTransport: "cli",
    });
  });

  test.afterEach(async () => {
    await server.close();
  });

  const leaving = (query: string) =>
    abandonedRequest({
      url: `${server.baseURL}/__authenticated-read?source=open-dough${query}`,
      headers: { Origin: server.origin },
    });

  test("a read continues while one of its two requests leaves, and its other request is answered", async () => {
    const holding = await servedHolding(server, isSharedCommitTime);
    const { revision } = holding;
    const left = leaving(commitTimeRead(revision));
    const staying = readAt(server, commitTimeRead(revision));
    await refusedMarker(server);
    await heldCallReached(server, holding.before);
    left.cutAfter(0);
    await refusedMarker(server);
    expect(processAlive(server.ghPid())).toBe(true);
    holding.release();
    expect(JSON.parse((await staying).body)).toMatchObject({
      committedAt: sharedSeedCommittedAt,
    });
    expect(askedSince(server, holding.before)).toEqual([
      `commit-list ${sharedSeedPath}@${revision}`,
    ]);
  });

  test("a read ends once its last request leaves, and a later request asks again", async () => {
    const holding = await servedHolding(server, isSharedCommitTime);
    const { revision } = holding;
    const first = leaving(commitTimeRead(revision));
    const last = leaving(commitTimeRead(revision));
    await refusedMarker(server);
    await heldCallReached(server, holding.before);
    first.cutAfter(0);
    await refusedMarker(server);
    expect(processAlive(server.ghPid())).toBe(true);
    last.cutAfter(0);
    expect(await ghAlive(server, false)).toBe(true);
    expect(server.ghExitedBy()).toBe("SIGTERM");
    expect(askedSince(server, holding.before)).toEqual([
      `commit-list ${sharedSeedPath}@${revision}`,
    ]);

    holding.release();
    expect((await readAt(server, commitTimeRead(revision))).status).toBe(200);
    expect(askedSince(server, holding.before)).toEqual([
      `commit-list ${sharedSeedPath}@${revision}`,
      `commit-list ${sharedSeedPath}@${revision}`,
    ]);
  });
});

test("closing the server ends a read two requests wait on", async () => {
  const server = await startDashboardServer({
    ...developmentBoundary,
    ghTransport: "cli",
  });
  const query = await stalledCommitTime(server);
  const before = server.ghCalls().length;
  const url = readUrl(server.baseURL, query);
  abandonedRequest({ url, headers: { Origin: server.origin } });
  abandonedRequest({ url, headers: { Origin: server.origin } });
  await refusedMarker(server);
  await heldCallReached(server, before);
  const ghPid = server.ghPid();
  await server.close();
  expect(server.ghCalls()).toHaveLength(before + 1);
  expect(processRunning(ghPid)).toBe(false);
});
