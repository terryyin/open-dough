// Bounds and attribution for local authenticated-read diagnostics
// (../../server/readDiagnostics.ts): newest-100 eviction, source filtering,
// optional/malformed/oversized metadata omission, ordinary waiter departure,
// and admitted pin on pinned commit-time. Cause naming, refusal, shared-waiter
// count, and launch-mode mounting:
// ./authenticated-read-diagnostics.spec.ts. The incident record's bounds:
// ./authenticated-read-incident-record-bounds.spec.ts.

import { expect, test } from "../../test-support/support/pageTest.ts";
import {
  everyRepository,
  failsWith,
  publishes,
} from "../../test-support/support/fakeGitHub.ts";
import {
  httpErrorAnswer,
  rateLimitedAnswer,
} from "../../test-support/originAnswers.ts";
import {
  abandonedRequest,
  rawRequest,
} from "../../test-support/support/rawHttp.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { describedFiles } from "../../test-support/describedRevisions.ts";
import {
  backlogPath,
  defaultRepository,
} from "../../test-support/publishedOriginBasics.ts";
import {
  commitTimeRead,
  sharedCommitTimesPublished,
  stalledCommitTime,
  verifyPublishedBacklog,
  readAt,
  readUrl,
} from "../../test-support/support/sharedReads.ts";
import { keepingOrigin } from "../../test-support/support/publishedRepository.ts";
import {
  inspect,
  knownSourceId,
  oversized,
  secretMarker,
  developmentBoundary,
  startDashboardServer,
} from "../../test-support/support/readDiagnostics.ts";

test.describe.configure({ mode: "serial" });

test("keeps only the newest 100 failures and filters by configured source", async () => {
  // Fresh process so eviction is not confounded by earlier cases.
  const isolated = await startDashboardServer({
    ...developmentBoundary,
    liveServer: "separate process",
  });
  try {
    const published = sharedCommitTimesPublished();
    isolated.github.serve(everyRepository, published);
    await verifyPublishedBacklog(isolated, published.revision);
    const query = commitTimeRead(published.revision);
    for (let at = 0; at < 101; at += 1) {
      isolated.github.serve(everyRepository, () =>
        Promise.resolve(
          httpErrorAnswer(503, `wave-${String(at)} ${secretMarker}`),
        ),
      );
      expect((await readAt(isolated, query)).status).toBe(502);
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

test("omits optional, malformed, and oversized metadata and never retains secret-like markers", async () => {
  const isolated = await startDashboardServer({
    ...developmentBoundary,
    liveServer: "separate process",
  });
  try {
    const published = sharedCommitTimesPublished();
    isolated.github.serve(everyRepository, published);
    await verifyPublishedBacklog(isolated, published.revision);
    const query = commitTimeRead(published.revision);
    // CLI failure first: a following rate-limit refusal would hold later
    // reads back without another upstream call.
    isolated.github.serve(
      everyRepository,
      failsWith(`fatal: ${secretMarker}\nGH_TOKEN=${secretMarker}\n`),
    );
    expect((await readAt(isolated, query)).status).toBe(502);

    isolated.github.serve(everyRepository, () =>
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

test("ordinary waiter departure does not record a diagnostic failure", async () => {
  const isolated = await startDashboardServer({
    ...developmentBoundary,
    readTimeoutMs: 5_000,
    liveServer: "separate process",
  });
  try {
    const query = await stalledCommitTime(isolated);
    const before = isolated.ghCalls().length;
    const abandoned = abandonedRequest({
      url: readUrl(isolated.baseURL, {
        source: knownSourceId,
        query,
      }),
      headers: { Origin: isolated.origin },
    });
    await expect
      .poll(() => isolated.ghCalls().length, { timeout: 5_000 })
      .toBeGreaterThan(before);
    abandoned.cutAfter(0);
    await expect
      .poll(async () => (await inspect(isolated)).failures.length, {
        timeout: 5_000,
      })
      .toBe(0);
  } finally {
    await isolated.close();
  }
});

test("pinned commit-time failures carry the admitted pin without changing the shared read", async () => {
  const server = await startDashboardServer(developmentBoundary);
  try {
    const seedPath = ".planning/seeds/SEED-diagnostics.md";
    const files = describedFiles({
      backlog: {
        queued: [
          makeMe.aBacklogEntry
            .with({
              title: "Diagnostics",
              identity: "SEED-diagnostics#story",
              href: "seeds/SEED-diagnostics.md#story",
            })
            .please(),
        ],
      },
      files: { [seedPath]: "# Seed\n" },
    });
    const published = publishes({ files, backlog: files[backlogPath] ?? "" });
    const { revision } = published;
    server.github.serve(defaultRepository, published);
    await verifyPublishedBacklog(server, revision);
    server.github.serve(
      defaultRepository,
      keepingOrigin(
        (call) =>
          call.request.kind === "commit-list" && call.request.path === seedPath
            ? Promise.resolve(httpErrorAnswer(500))
            : published(call),
        published,
      ),
    );
    expect(
      (
        await rawRequest({
          url: readUrl(server.baseURL, {
            source: knownSourceId,
            query: commitTimeRead(revision, seedPath),
          }),
          headers: { Origin: server.origin },
        })
      ).status,
    ).toBe(502);
    const seen = await inspect(server);
    expect(seen.failures.at(-1)).toMatchObject({
      source: knownSourceId,
      category: "commit-time",
      pin: revision,
      cause: "http",
      status: 500,
    });
  } finally {
    await server.close();
  }
});
