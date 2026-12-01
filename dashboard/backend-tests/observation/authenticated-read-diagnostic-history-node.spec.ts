// The authenticated-read diagnostics retain the newest failures for the
// requested source and omit unsafe upstream metadata.

import { beforeEach, expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  httpErrorAnswer,
  rateLimitedAnswer,
} from "../../test-support/originAnswers.ts";
import {
  everyRepository,
  failsWith,
  type RepositoryAnswerer,
} from "../../test-support/support/fakeGitHub.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { keepingOrigin } from "../../test-support/support/publishedRepository.ts";
import {
  inspect,
  knownSourceId,
  oversized,
  secretMarker,
} from "../../test-support/support/readDiagnostics.ts";
import { sharedAllocationsPublished } from "../../test-support/support/sharedAllocationReads.ts";
import {
  readAt,
  verifyPublishedBacklog,
} from "../../test-support/support/sharedReads.ts";

let boundary: Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;
let server: Parameters<typeof verifyPublishedBacklog>[0];
let allocation: Awaited<ReturnType<typeof sharedAllocationsPublished>>;

beforeEach(async () => {
  allocation = await sharedAllocationsPublished();
  onTestFinished(allocation.cleanup);
  boundary = await startInProcessAuthenticatedRead({ ghTransport: "cli" });
  onTestFinished(boundary.close);
  server = {
    baseURL: boundary.origin,
    origin: boundary.origin,
    github: boundary.github,
  };
  boundary.github.serve(everyRepository, allocation.published);
  await verifyPublishedBacklog(server, allocation.revision);
});

function serveAllocationFailure(answer: RepositoryAnswerer): void {
  const { shared, published } = allocation;
  boundary.github.serve(
    everyRepository,
    keepingOrigin(
      (call) => (shared.matches(call.request) ? answer(call) : published(call)),
      published,
    ),
  );
}

test("retains the newest 100 of 101 failures and keeps another source empty", async () => {
  const requestIds = Array.from(
    Array.from({ length: 101 }).keys(),
    (index) => `wave-${index}`,
  );
  const responseStatuses = new Set<number>();
  for (const requestId of requestIds) {
    serveAllocationFailure(() =>
      Promise.resolve({
        ...httpErrorAnswer(503, `unavailable ${secretMarker}`),
        headers: { "X-GitHub-Request-Id": requestId },
      }),
    );
    responseStatuses.add(
      (await readAt(server, allocation.shared.query)).status,
    );
  }
  expect([...responseStatuses]).toEqual([502]);

  const seen = await inspect(server, knownSourceId);
  expect(seen.status).toBe(200);
  expect(seen.failures).toHaveLength(100);
  expect(seen.failures.map(({ requestId }) => requestId)).toEqual(
    requestIds.slice(1),
  );
  expect(
    seen.failures.every(
      ({ cause, status }) => cause === "http" && status === 503,
    ),
  ).toBe(true);
  expect(seen.body).not.toContain(secretMarker);

  const anotherSource = makeMe.aPublishedSource.pygardon.please();
  const other = await inspect(server, anotherSource.id);
  expect(other.status).toBe(200);
  expect(other.failures).toEqual([]);
}, 30_000);

test("omits malformed, oversized and secret-like metadata from failure evidence", async () => {
  const { query } = allocation.shared;
  // An upstream rate limit may hold later reads back, so observe the CLI
  // failure before returning the HTTP answer.
  serveAllocationFailure(
    failsWith(`fatal: ${secretMarker}\nGH_TOKEN=${secretMarker}\n`),
  );
  expect((await readAt(server, query)).status).toBe(502);

  serveAllocationFailure(() =>
    Promise.resolve(
      rateLimitedAnswer(429, {
        "Retry-After": "not-a-wait",
        "X-RateLimit-Limit": "-1",
        "X-RateLimit-Remaining": "remaining",
        "X-RateLimit-Reset": "1.5",
        "X-RateLimit-Resource": oversized,
        "X-GitHub-Request-Id": oversized,
        "X-Custom": `token=${secretMarker}`,
      }),
    ),
  );
  expect((await readAt(server, query)).status).toBe(502);

  const seen = await inspect(server);
  expect(seen.status).toBe(200);
  const [cli, upstream] = seen.failures.slice(-2);
  expect(cli).toMatchObject({ cause: "failed" });
  expect(cli?.status).toBeUndefined();
  expect(upstream).toMatchObject({ cause: "rate-limited", status: 429 });
  expect(upstream?.requestId).toBeUndefined();
  expect(upstream?.rateLimit).toBeUndefined();
  expect(seen.body).not.toContain(secretMarker);
  expect(seen.body).not.toContain("GH_TOKEN");
  expect(seen.body).not.toContain("fatal:");
  expect(seen.body).not.toContain(oversized);
});
