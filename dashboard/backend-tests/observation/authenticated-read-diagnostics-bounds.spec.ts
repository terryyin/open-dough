// Bounds and attribution for local authenticated-read diagnostics
// (../../server/readDiagnostics.ts): newest-100 eviction, source filtering,
// optional/malformed/oversized metadata omission, ordinary waiter departure,
// and the admitted pin on allocation lookup. Cause naming, refusal, shared-waiter
// count, and launch-mode mounting:
// ./authenticated-read-diagnostics.spec.ts. The incident record's bounds:
// ./authenticated-read-incident-record-bounds.spec.ts.

import {
  admitAllocation,
  answerSharedAllocation,
  expect,
  test,
} from "./diagnosticAllocationCase.ts";
import { failsWith, hangs } from "../../test-support/support/fakeGitHub.ts";
import {
  httpErrorAnswer,
  rateLimitedAnswer,
} from "../../test-support/originAnswers.ts";
import {
  abandonedRequest,
  rawRequest,
} from "../../test-support/support/rawHttp.ts";
import { readAt, readUrl } from "../../test-support/support/sharedReads.ts";
import { allocationRequestsSince } from "../../test-support/support/sharedAllocationReads.ts";
import {
  inspect,
  knownSourceId,
  oversized,
  secretMarker,
  developmentBoundary,
  startDashboardServer,
} from "../../test-support/support/readDiagnostics.ts";

test.describe.configure({ mode: "serial" });

test("keeps only the newest 100 failures and filters by configured source", async ({
  allocation,
}) => {
  // Fresh process so eviction is not confounded by earlier cases.
  const isolated = await startDashboardServer({
    ...developmentBoundary,
    liveServer: "separate process",
  });
  try {
    await admitAllocation(isolated, allocation);
    for (let at = 0; at < 101; at += 1) {
      answerSharedAllocation(
        isolated,
        allocation,
        httpErrorAnswer(503, `wave-${String(at)} ${secretMarker}`),
      );
      expect((await readAt(isolated, allocation.shared.query)).status).toBe(
        502,
      );
    }
    const openDough = await inspect(isolated, knownSourceId);
    expect(openDough.failures).toHaveLength(100);
    expect(openDough.failures[0]?.cause).toBe("http");
    expect(openDough.failures.every((entry) => entry.status === 503)).toBe(
      true,
    );
    expect(openDough.body).not.toContain(secretMarker);
    expect(openDough.body).not.toContain("wave-0");

    const other = await inspect(isolated, "pygardon");
    expect(other.status).toBe(200);
    expect(other.failures).toEqual([]);
  } finally {
    await isolated.close();
  }
});

test("omits optional, malformed, and oversized metadata and never retains secret-like markers", async ({
  allocation,
}) => {
  const isolated = await startDashboardServer({
    ...developmentBoundary,
    liveServer: "separate process",
  });
  try {
    await admitAllocation(isolated, allocation);
    const query = allocation.shared.query;
    // CLI failure first: a following rate-limit refusal would hold later
    // reads back without another upstream call.
    answerSharedAllocation(
      isolated,
      allocation,
      failsWith(`fatal: ${secretMarker}\nGH_TOKEN=${secretMarker}\n`),
    );
    expect((await readAt(isolated, query)).status).toBe(502);

    answerSharedAllocation(
      isolated,
      allocation,
      rateLimitedAnswer(429, {
        "Retry-After": "not-a-wait",
        "X-RateLimit-Limit": "-1",
        "X-RateLimit-Remaining": "remaining",
        "X-RateLimit-Reset": "1.5",
        "X-RateLimit-Resource": oversized,
        "X-GitHub-Request-Id": oversized,
        "X-Custom": `token=${secretMarker}`,
      }),
    );
    expect((await readAt(isolated, query)).status).toBe(502);

    const seen = await inspect(isolated);
    expect(seen.body).not.toContain(secretMarker);
    expect(seen.body).not.toContain("GH_TOKEN");
    expect(seen.body).not.toContain("fatal:");
    expect(seen.body).not.toContain(oversized);
    expect(seen.failures).toHaveLength(2);
    expect(seen.failures[0]).toMatchObject({ cause: "failed" });
    expect(seen.failures[0]?.status).toBeUndefined();
    expect(seen.failures[1]).toMatchObject({
      cause: "rate-limited",
      status: 429,
    });
    expect(seen.failures[1]?.requestId).toBeUndefined();
    expect(seen.failures[1]?.rateLimit).toBeUndefined();
  } finally {
    await isolated.close();
  }
});

test("ordinary waiter departure does not record a diagnostic failure", async ({
  allocation,
}) => {
  const isolated = await startDashboardServer({
    ...developmentBoundary,
    readTimeoutMs: 5_000,
    liveServer: "separate process",
  });
  try {
    await admitAllocation(isolated, allocation);
    answerSharedAllocation(isolated, allocation, hangs);
    const before = isolated.github.calls.length;
    const abandoned = abandonedRequest({
      url: readUrl(isolated.baseURL, {
        source: knownSourceId,
        query: allocation.shared.query,
      }),
      headers: { Origin: isolated.origin },
    });
    await expect
      .poll(() => allocationRequestsSince(isolated, before), { timeout: 5_000 })
      .toEqual([allocation.shared.asked]);
    abandoned.cutAfter(0);
    await expect
      .poll(() => isolated.github.unansweredCalls, { timeout: 5_000 })
      .toBe(0);
    expect((await inspect(isolated)).failures).toEqual([]);
  } finally {
    await isolated.close();
  }
});

test("allocation failures carry the admitted pin rather than the adding SHA", async ({
  allocation,
}) => {
  const server = await startDashboardServer(developmentBoundary);
  try {
    const { revision, shared } = allocation;
    expect(shared.sha).not.toBe(revision);
    await admitAllocation(server, allocation);
    answerSharedAllocation(server, allocation, httpErrorAnswer(500));
    expect(
      (
        await rawRequest({
          url: readUrl(server.baseURL, {
            source: knownSourceId,
            query: shared.query,
          }),
          headers: { Origin: server.origin },
        })
      ).status,
    ).toBe(502);
    const seen = await inspect(server);
    expect(seen.failures.at(-1)).toMatchObject({
      source: knownSourceId,
      category: "addition",
      pin: revision,
      cause: "http",
      status: 500,
    });
  } finally {
    await server.close();
  }
});
