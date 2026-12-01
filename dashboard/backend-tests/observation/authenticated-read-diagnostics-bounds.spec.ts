// Bounds and attribution for local authenticated-read diagnostics
// (../../server/readDiagnostics.ts): newest-100 eviction, source filtering,
// optional/malformed/oversized metadata omission. Admitted failure causes,
// waiter departure, and pin attribution:
// ./authenticated-read-diagnostic-failures-node.spec.ts. The incident record's bounds:
// ./authenticated-read-incident-record-bounds.spec.ts.

import {
  admitAllocation,
  answerSharedAllocation,
  expect,
  test,
} from "./diagnosticAllocationCase.ts";
import { failsWith } from "../../test-support/support/fakeGitHub.ts";
import {
  httpErrorAnswer,
  rateLimitedAnswer,
} from "../../test-support/originAnswers.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";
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
