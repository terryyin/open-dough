// Local inspection of failed upstream reads at the authenticated read
// boundary (../../server/readDiagnostics.ts, routed from
// ../../server/authenticatedRead.ts): a same-origin loopback GET that names
// established causes and safe request evidence, and never discloses raw or
// credential-bearing input. Refusal makes no GitHub call. Eviction, metadata
// bounds, departure, and pin attribution:
// ./authenticated-read-diagnostics-bounds.spec.ts. Shares the harness with
// ./authenticated-read-boundary.spec.ts and the short-bound / shared-read
// fixtures used by subprocess-lifecycle and shared-waiters. The failures
// kept across processes: ./authenticated-read-incident-record.spec.ts.

import {
  admitAllocation,
  answerSharedAllocation,
  expect,
  test,
} from "./diagnosticAllocationCase.ts";
import { hangs } from "../../test-support/support/fakeGitHub.ts";
import {
  httpErrorAnswer,
  rateLimitedAnswer,
} from "../../test-support/originAnswers.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import {
  readAt,
  refusedMarker,
  servedHolding,
} from "../../test-support/support/sharedReads.ts";
import { allocationRequestsSince } from "../../test-support/support/sharedAllocationReads.ts";
import {
  diagnosticsUrl,
  inspect,
  knownSourceId,
  secretMarker,
  developmentBoundary,
  startDashboardServer,
  type DashboardServer,
} from "../../test-support/support/readDiagnostics.ts";

test.describe.configure({ mode: "serial" });

test.describe("authenticated read diagnostics (development environment)", () => {
  let server: DashboardServer;

  test.beforeAll(async () => {
    server = await startDashboardServer({
      ...developmentBoundary,
      liveServer: "separate process",
    });
  });

  test.afterAll(async () => {
    await server.close();
  });

  test("a new server has an empty diagnostic history and asks GitHub nothing to inspect it", async () => {
    const callsBefore = server.ghCalls().length;
    const seen = await inspect(server);
    expect(seen.status).toBe(200);
    expect(seen.failures).toEqual([]);
    expect(server.ghCalls()).toHaveLength(callsBefore);
  });

  test("refuses unknown sources, disallowed origins, and non-GET before any GitHub call", async () => {
    const callsBefore = server.ghCalls().length;
    expect(
      (
        await rawRequest({
          url: diagnosticsUrl(server, "not-a-real-project"),
          headers: { Origin: server.origin },
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await rawRequest({
          url: diagnosticsUrl(server),
          headers: { Origin: "http://evil.example" },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await rawRequest({
          url: diagnosticsUrl(server),
          method: "POST",
          headers: { Origin: server.origin },
        })
      ).status,
    ).toBe(405);
    expect(server.ghCalls()).toHaveLength(callsBefore);
  });

  test("names a shared timeout, an unmarked 403, and a marked rate limit with available evidence", async ({
    allocation,
  }) => {
    // The stalled read ends at a bound of its own server, short so the test
    // is quick. The answered reads are asked of a server with the ordinary
    // bound: a read's bound covers its whole call -- the `gh` process and,
    // for a rate limit, storing its wait before the answer is passed on --
    // so a short one would time an answered read out on a slow machine.
    const [short, answering] = await Promise.all([
      startDashboardServer({
        ...developmentBoundary,
        liveServer: "separate process",
        readTimeoutMs: 2_000,
      }),
      startDashboardServer({
        ...developmentBoundary,
        liveServer: "separate process",
      }),
    ]);
    try {
      const { shared } = allocation;
      await admitAllocation(short, allocation);
      answerSharedAllocation(short, allocation, hangs);
      expect((await readAt(short, shared.query)).status).toBe(502);

      await admitAllocation(answering, allocation);

      answerSharedAllocation(
        answering,
        allocation,
        httpErrorAnswer(403, `forbidden body ${secretMarker}`),
      );
      expect((await readAt(answering, shared.query)).status).toBe(502);

      const reset = Math.floor(Date.now() / 1000) + 90;
      answerSharedAllocation(
        answering,
        allocation,
        rateLimitedAnswer(403, {
          "Retry-After": "60",
          "X-RateLimit-Limit": "5000",
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(reset),
          "X-RateLimit-Resource": "core",
          "X-GitHub-Request-Id": "ABCD:efgh:1234:5678",
          "X-Secret-Header": `bearer ${secretMarker}`,
        }),
      );
      expect((await readAt(answering, shared.query)).status).toBe(502);

      const stalled = await inspect(short);
      expect(stalled.status).toBe(200);
      expect(stalled.failures.map((entry) => entry.cause)).toEqual([
        "timed-out",
      ]);
      expect(stalled.failures[0]).toMatchObject({
        source: knownSourceId,
        category: "addition",
        cause: "timed-out",
      });
      expect(stalled.failures[0]?.status).toBeUndefined();
      expect(stalled.failures[0]?.requestId).toBeUndefined();
      expect(stalled.failures[0]?.elapsedMs).toBeGreaterThan(0);

      const seen = await inspect(answering);
      expect(seen.status).toBe(200);
      expect(seen.body).not.toContain(secretMarker);
      expect(seen.body).not.toContain("forbidden body");
      expect(seen.body).not.toContain("X-Secret-Header");
      expect(seen.body).not.toContain("bearer ");
      expect(seen.failures.map((entry) => entry.cause)).toEqual([
        "http",
        "rate-limited",
      ]);
      expect(seen.failures[0]).toMatchObject({
        source: knownSourceId,
        category: "addition",
        cause: "http",
        status: 403,
      });
      expect(seen.failures[0]?.requestId).toBeUndefined();

      expect(seen.failures[1]).toMatchObject({
        source: knownSourceId,
        category: "addition",
        cause: "rate-limited",
        status: 403,
        requestId: "ABCD:efgh:1234:5678",
        rateLimit: {
          limit: 5000,
          remaining: 0,
          reset,
          resource: "core",
          retryAfterSeconds: 60,
        },
      });
    } finally {
      await Promise.all([short.close(), answering.close()]);
    }
  });

  test("one shared read with concurrent waiters produces one diagnostic entry", async ({
    allocation,
  }) => {
    const { published, revision, shared } = allocation;
    const holding = await servedHolding(
      server,
      shared.matches,
      httpErrorAnswer(502, `shared-failure ${secretMarker}`),
      published,
    );
    const before = (await inspect(server)).failures.length;
    const first = readAt(server, shared.query);
    const second = readAt(server, shared.query);
    await refusedMarker(server);
    await expect
      .poll(() => allocationRequestsSince(server, holding.before))
      .toEqual([shared.asked]);
    holding.release();
    expect((await first).status).toBe(502);
    expect((await second).status).toBe(502);
    expect(allocationRequestsSince(server, holding.before)).toEqual([
      shared.asked,
    ]);
    const seen = await inspect(server);
    const added = seen.failures.slice(before);
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({
      source: knownSourceId,
      category: "addition",
      pin: revision,
      cause: "http",
      status: 502,
    });
    expect(seen.body).not.toContain(secretMarker);
  });
});

test("the production environment mounts the same diagnostics route without asking GitHub", async () => {
  const server = await startDashboardServer({
    mode: "boundary",
    liveServer: "separate process",
  });
  try {
    const callsBefore = server.ghCalls().length;
    const seen = await inspect(server);
    expect(seen.status).toBe(200);
    expect(seen.failures).toEqual([]);
    expect(server.ghCalls()).toHaveLength(callsBefore);
    // The server's output must not embed credential-like markers from this
    // suite.
    expect(server.output()).not.toContain(secretMarker);
  } finally {
    await server.close();
  }
});
