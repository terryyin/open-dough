// An admitted shared GitHub read leaves one safe entry in the local
// diagnostics history, attributed to the pin used to admit it.

import {
  afterAll,
  beforeAll,
  beforeEach,
  expect,
  onTestFinished,
  test,
  vi,
} from "vitest";
import {
  httpErrorAnswer,
  rateLimitedAnswer,
} from "../../test-support/originAnswers.ts";
import { abandonedRequest } from "../../test-support/support/rawHttp.ts";
import {
  inspect,
  knownSourceId,
  secretMarker,
} from "../../test-support/support/readDiagnostics.ts";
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

const boundMs = 3_000;
let startRead: typeof import("../../test-support/support/inProcessAuthenticatedRead.ts").startInProcessAuthenticatedRead;
let server: Parameters<typeof servedHolding>[0];
let allocation: Awaited<ReturnType<typeof sharedAllocationsPublished>>;

beforeAll(async () => {
  // The shared CLI deadline is captured when ghRead.ts first loads.
  vi.stubEnv("DOUGH_READ_TIMEOUT_MS", String(boundMs));
  vi.resetModules();
  ({ startInProcessAuthenticatedRead: startRead } =
    await import("../../test-support/support/inProcessAuthenticatedRead.ts"));
});

afterAll(() => {
  vi.unstubAllEnvs();
});

beforeEach(async () => {
  allocation = await sharedAllocationsPublished();
  onTestFinished(allocation.cleanup);
  const boundary = await startRead({ ghTransport: "cli" });
  onTestFinished(boundary.close);
  server = {
    baseURL: boundary.origin,
    origin: boundary.origin,
    github: boundary.github,
  };
});

test("a stalled shared read records a timeout with its admitted pin and no upstream metadata", async () => {
  const { shared, published, revision } = allocation;
  const held = await servedHolding(
    server,
    shared.matches,
    undefined,
    published,
  );
  onTestFinished(held.release);
  const before = (await inspect(server)).failures.length;

  expect((await readAt(server, shared.query)).status).toBe(502);
  const seen = await inspect(server);
  expect(seen.status).toBe(200);
  const added = seen.failures.slice(before);
  expect(added).toMatchObject([
    {
      source: knownSourceId,
      category: "addition",
      cause: "timed-out",
      failureCategory: "unknown",
      pin: revision,
    },
  ]);
  expect(added[0]?.elapsedMs).toBeGreaterThan(0);
  expect(added[0]?.status).toBeUndefined();
  expect(added[0]?.requestId).toBeUndefined();
  expect(added[0]?.rateLimit).toBeUndefined();
}, 20_000);

test("an unmarked 403 shared by two waiters records one safe HTTP failure for the admitted pin", async () => {
  const { shared, published, revision } = allocation;
  expect(shared.sha).not.toBe(revision);
  const held = await servedHolding(
    server,
    shared.matches,
    httpErrorAnswer(403, `forbidden body ${secretMarker}`),
    published,
  );
  onTestFinished(held.release);
  const before = (await inspect(server)).failures;

  const first = readAt(server, shared.query);
  const second = readAt(server, shared.query);
  await refusedMarker(server);
  await expect
    .poll(() => allocationRequestsSince(server, held.before))
    .toEqual([shared.asked]);
  expect((await inspect(server)).failures).toEqual(before);
  held.release();

  const answers = await Promise.all([first, second]);
  expect(answers.map(({ status }) => status)).toEqual([502, 502]);
  expect(allocationRequestsSince(server, held.before)).toEqual([shared.asked]);
  const seen = await inspect(server);
  expect(seen.status).toBe(200);
  const added = seen.failures.slice(before.length);
  expect(added).toMatchObject([
    {
      source: knownSourceId,
      category: "addition",
      cause: "http",
      pin: revision,
      status: 403,
    },
  ]);
  expect(added[0]?.requestId).toBeUndefined();
  expect(added[0]?.rateLimit).toBeUndefined();
  expect(seen.body).not.toContain(secretMarker);
  expect(seen.body).not.toContain("forbidden body");
});

test("a marked rate limit records safe request evidence but a held-back read adds no entry", async () => {
  const { shared, other, published, revision } = allocation;
  const reset = Math.floor(Date.now() / 1000) + 90;
  const held = await servedHolding(
    server,
    shared.matches,
    rateLimitedAnswer(403, {
      "Retry-After": "60",
      "X-RateLimit-Limit": "5000",
      "X-RateLimit-Remaining": "0",
      "X-RateLimit-Reset": String(reset),
      "X-RateLimit-Resource": "core",
      "X-GitHub-Request-Id": "ABCD:efgh:1234:5678",
      "X-Secret-Header": `bearer ${secretMarker}`,
    }),
    published,
  );
  const before = (await inspect(server)).failures.length;
  held.release();

  expect((await readAt(server, shared.query)).status).toBe(502);
  const limited = await inspect(server);
  expect(limited.status).toBe(200);
  expect(limited.failures.slice(before)).toMatchObject([
    {
      source: knownSourceId,
      category: "addition",
      cause: "rate-limited",
      pin: revision,
      status: 403,
      requestId: "ABCD:efgh:1234:5678",
      rateLimit: {
        limit: 5000,
        remaining: 0,
        reset,
        resource: "core",
        retryAfterSeconds: 60,
      },
    },
  ]);
  expect(limited.body).not.toContain(secretMarker);
  expect(limited.body).not.toContain("X-Secret-Header");
  expect(limited.body).not.toContain("bearer ");

  const heldBack = await readAt(server, other.query);
  expect(heldBack.status).toBe(502);
  const heldBackBody = JSON.parse(heldBack.body) as {
    retryAfterSeconds?: number;
  };
  expect(heldBackBody.retryAfterSeconds).toBeGreaterThan(0);
  expect(allocationRequestsSince(server, held.before)).toEqual([shared.asked]);
  const after = await inspect(server);
  expect(after.status).toBe(200);
  expect(after.failures).toEqual(limited.failures);
});

test("a waiter that departs before its shared read is answered adds no diagnostic", async () => {
  const { shared, published } = allocation;
  const held = await servedHolding(
    server,
    shared.matches,
    undefined,
    published,
  );
  onTestFinished(held.release);
  const before = (await inspect(server)).failures;

  const leaving = abandonedRequest({
    url: readUrl(server.baseURL, {
      source: knownSourceId,
      query: shared.query,
    }),
    headers: { Origin: server.origin },
  });
  onTestFinished(() => {
    leaving.cutAfter(0);
  });
  await expect
    .poll(() => allocationRequestsSince(server, held.before))
    .toEqual([shared.asked]);
  expect(server.github.unansweredCalls).toBe(1);
  leaving.cutAfter(0);
  await expect.poll(() => server.github.unansweredCalls).toBe(0);

  const seen = await inspect(server);
  expect(seen.status).toBe(200);
  expect(seen.failures).toEqual(before);
});
