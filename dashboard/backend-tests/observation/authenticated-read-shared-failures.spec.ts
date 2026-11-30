// A pinned `gh` read that stalls at the local authenticated read boundary
// ends at its bound for both waiters, and the next reader asks again.
// Shared refusals: ./authenticated-read-shared-requests.spec.ts.

import { expect, test } from "../../test-support/support/pageTest.ts";
import { readingAdditionAt } from "../../src/authenticatedReadRules.ts";
import {
  developmentBoundary,
  startDashboardServer,
  type DashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import { waitUntil } from "../../test-support/support/waitUntil.ts";
import { processAlive } from "../../test-support/support/processGroup.ts";
import {
  allocationRequestsSince,
  sharedAllocationsPublished,
} from "../../test-support/support/sharedAllocationReads.ts";
import {
  readAt,
  refusedMarker,
  servedHolding,
} from "../../test-support/support/sharedReads.ts";

test.describe.configure({ mode: "serial" });

const failed = (body: string) => JSON.parse(body) as unknown;

// A read's answer and when it arrived.
const answeredAt = (server: DashboardServer, query: string) =>
  readAt(server, query).then((answer) => ({ answer, at: Date.now() }));

test.describe("authenticated read boundary: a stalled shared read ends at its own bound for every waiter", () => {
  let server: DashboardServer;
  let fixture: Awaited<ReturnType<typeof sharedAllocationsPublished>>;
  // A short bound for this isolated server only, through the environment
  // seam `../../server/ghRead.ts`'s `readTimeoutMs` reads, long enough for a
  // second request to join halfway through it with a comfortable margin on
  // either side.
  const boundMs = 3_000;

  test.beforeAll(async () => {
    fixture = await sharedAllocationsPublished();
    server = await startDashboardServer({
      ...developmentBoundary,
      ghTransport: "cli",
      readTimeoutMs: boundMs,
      liveServer: "the server reads the GitHub request bound once per process",
    });
  });

  test.afterAll(async () => {
    try {
      await server.close();
    } finally {
      await fixture.cleanup();
    }
  });

  test("a pinned read joined late times out within both bounds, ends its `gh` call, and is asked again", async () => {
    const { shared, published, revision } = fixture;
    const held = await servedHolding(
      server,
      shared.matches,
      undefined,
      published,
    );
    const { before } = held;
    const { query, asked } = shared;

    const firstAsked = Date.now();
    const first = answeredAt(server, query);
    await refusedMarker(server);
    await expect
      .poll(() => server.github.calls.length - before, { timeout: 5_000 })
      .toBe(1);
    expect(processAlive(server.ghPid())).toBe(true);
    // Join halfway through the read's bound: the read's bound then ends
    // half a bound before the joiner's own would, so a wait of the
    // joiner's own, or a read it kept outstanding, would end at or past
    // the joiner's deadline.
    await new Promise((resolve) =>
      setTimeout(resolve, firstAsked + boundMs / 2 - Date.now()),
    );
    const joinerDeadline = Date.now() + boundMs;
    const late = answeredAt(server, query);
    await refusedMarker(server);
    const { answer: firstAnswer, at: firstAnsweredAt } = await first;
    const { answer: lateAnswer, at: lateAnsweredAt } = await late;
    const ghEndedAt = (await waitUntil(() => !processAlive(server.ghPid()), {
      timeoutMs: 5_000,
    }))
      ? Date.now()
      : Infinity;

    const timedOut = {
      error: `The local GitHub CLI did not answer within ${String(boundMs / 1000)} seconds while reading ${readingAdditionAt(shared.path, revision)}.`,
      recovery: "transient",
    };
    expect([firstAnswer.status, lateAnswer.status]).toEqual([502, 502]);
    expect(failed(firstAnswer.body)).toEqual(timedOut);
    expect(failed(lateAnswer.body)).toEqual(timedOut);
    expect(firstAnsweredAt).toBeLessThan(joinerDeadline);
    expect(lateAnsweredAt).toBeLessThan(joinerDeadline);
    expect(ghEndedAt).toBeLessThan(joinerDeadline);
    expect(allocationRequestsSince(server, before)).toEqual([asked]);

    held.release();
    const retried = await readAt(server, query);
    expect(retried.status).toBe(200);
    expect(failed(retried.body)).toEqual(shared.answer);
    expect(allocationRequestsSince(server, before)).toEqual([asked, asked]);
  });
});
