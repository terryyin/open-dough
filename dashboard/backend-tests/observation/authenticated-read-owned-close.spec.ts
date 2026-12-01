// Boundary close (../../server/authenticatedRead.ts,
// ../../server/localBoundaryPlugin.ts closeServer) releases held pinned reads
// and queued waits while the client stays connected. A later
// read is refused before GitHub is asked. In process over Node HTTP with the
// real CLI `gh`. Departure and the read's own bound stay with predecessor specs;
// the launched boundary process's own shutdown signal:
// ./authenticated-read-subprocess-lifecycle.spec.ts.

import { expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import {
  processAlive,
  processRunning,
  readPid,
} from "../../test-support/support/processGroup.ts";
import { abandonedRequest } from "../../test-support/support/rawHttp.ts";
import {
  allocationRequestsSince,
  stalledAllocation,
} from "../../test-support/support/sharedAllocationReads.ts";
import {
  askedSince,
  readAt,
  readUrl,
  refusedMarker,
} from "../../test-support/support/sharedReads.ts";
import {
  publishedAllocationTurns,
  servedAllocationTurns,
  turns,
} from "../../test-support/support/turnReads.ts";
import { trackOwnerAdmissions } from "./shared-request-owner-admission-probe.mjs";

const source = makeMe.aPublishedSource.openDough.please();
// A real CLI child under load can outlast Vitest's 5s default.
const realCliCaseMs = 20_000;
type Started = Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;

const ofSource = (query: string) => ({ source: source.id, query });

function serverOf(boundary: Started) {
  return {
    baseURL: boundary.origin,
    origin: boundary.origin,
    github: boundary.github,
  };
}

// Leaves the client socket open: nothing destroys this request.
function keepReading(boundary: Started, query: string) {
  const server = serverOf(boundary);
  abandonedRequest({
    url: readUrl(server.baseURL, ofSource(query)),
    headers: { Origin: server.origin },
  });
}

async function opened(): Promise<Started> {
  return startInProcessAuthenticatedRead({
    ghTransport: "cli",
    extraEnv: () => ({ DOUGH_REVISION_CHECK_REUSE_MS: "0" }),
  });
}

async function untilRunning(boundary: Started): Promise<number> {
  const seen: { pid?: number } = {};
  await expect
    .poll(
      () => {
        const pid = readPid(boundary.gh.pidPath);
        if (pid !== undefined && processAlive(pid)) seen.pid = pid;
        return processAlive(pid);
      },
      { timeout: 5_000 },
    )
    .toBe(true);
  const pid = seen.pid;
  if (pid === undefined) {
    throw new Error("The held CLI child did not record its pid");
  }
  return pid;
}

// Observed after closeBoundary and before the fixture's own close.
function released(pid: number) {
  return expect.poll(() => processRunning(pid), { timeout: 5_000 }).toBe(false);
}

test(
  "boundary close releases a held pinned read while its client stays connected",
  async () => {
    const boundary = await opened();
    try {
      const { query, release } = await stalledAllocation(serverOf(boundary));
      onTestFinished(release);
      keepReading(boundary, query);
      const pid = await untilRunning(boundary);
      await boundary.closeBoundary();
      await released(pid);
    } finally {
      await boundary.close();
    }
  },
  realCliCaseMs,
);

test(
  "boundary close releases one pinned read that two requests still wait on, after one upstream call",
  async () => {
    const boundary = await opened();
    const server = serverOf(boundary);
    try {
      const { query, asked, release } = await stalledAllocation(server);
      onTestFinished(release);
      const before = server.github.calls.length;
      keepReading(boundary, query);
      keepReading(boundary, query);
      await refusedMarker(server);
      await expect
        .poll(() => server.github.calls.length, { timeout: 5_000 })
        .toBeGreaterThan(before);
      const pid = await untilRunning(boundary);
      await boundary.closeBoundary();
      await released(pid);
      expect(server.github.calls).toHaveLength(before + 1);
      expect(allocationRequestsSince(server, before)).toEqual([asked]);
    } finally {
      await boundary.close();
    }
  },
  realCliCaseMs,
);

test(
  "closing ends outstanding reads and the waits still queued behind them",
  async () => {
    const publication = await publishedAllocationTurns();
    onTestFinished(publication.cleanup);
    const { allocations } = publication;
    const admission = trackOwnerAdmissions(allocations);
    onTestFinished(admission.close);
    const boundary = await opened();
    const server = serverOf(boundary);
    try {
      const { before, releaseAll } = await servedAllocationTurns(
        server,
        publication,
      );
      onTestFinished(releaseAll);
      for (const { query } of allocations.slice(0, turns)) {
        keepReading(boundary, query);
      }
      await expect
        .poll(() => askedSince(server, before).length, { timeout: 10_000 })
        .toBe(turns);
      for (const { query } of allocations.slice(turns)) {
        keepReading(boundary, query);
      }
      await expect
        .poll(() =>
          allocations.slice(turns).map(({ sha }) => admission.count(sha)),
        )
        .toEqual([1, 1, 1, 1]);
      const pid = await untilRunning(boundary);
      await boundary.closeBoundary();
      await released(pid);
      expect(allocationRequestsSince(server, before).toSorted()).toEqual(
        allocations
          .slice(0, turns)
          .map(({ sha }) => `commit ${sha}`)
          .toSorted(),
      );
      expect(askedSince(server, before)).toHaveLength(turns);
    } finally {
      await boundary.close();
    }
  },
  realCliCaseMs,
);

test(
  "after close, a later read is refused before asking GitHub",
  async () => {
    const boundary = await opened();
    const server = serverOf(boundary);
    try {
      const { query, release } = await stalledAllocation(serverOf(boundary));
      onTestFinished(release);
      keepReading(boundary, query);
      // The held read has reached GitHub before close, so close cannot end
      // its CLI child before it asks.
      await expect
        .poll(() => server.github.calls.length, { timeout: 5_000 })
        .toBeGreaterThan(0);
      await untilRunning(boundary);
      await boundary.closeBoundary();
      const calls = server.github.calls.length;
      const later = await readAt(server, ofSource(query));
      expect(later.status).toBe(503);
      expect(JSON.parse(later.body)).toEqual({
        error: "This dashboard is closing.",
      });
      expect(server.github.calls).toHaveLength(calls);
    } finally {
      await boundary.close();
    }
  },
  realCliCaseMs,
);
