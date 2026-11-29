// A shared pinned read at the local authenticated read boundary
// (../../server/authenticatedRead.ts, ../../server/ghRead.ts) stays for the
// waiter that remains and ends when the last waiter leaves. In process over
// Node HTTP with the real CLI `gh`: the in-process transport does not create
// that child. Disconnect of one request,
// the read's own bound, and boundary close stay with their predecessor specs.

import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import {
  processAlive,
  readPid,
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

const source = makeMe.aPublishedSource.openDough.please();
// A real CLI child under load can outlast Vitest's 5s default.
const realCliCaseMs = 20_000;

let boundary: Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;
let server: Parameters<typeof servedHolding>[0];

beforeEach(async () => {
  boundary = await startInProcessAuthenticatedRead({
    ghTransport: "cli",
    extraEnv: () => ({ DOUGH_REVISION_CHECK_REUSE_MS: "0" }),
  });
  server = {
    baseURL: boundary.origin,
    origin: boundary.origin,
    github: boundary.github,
  };
});

afterEach(async () => {
  await boundary.close();
});

const ofSource = (query: string) => ({ source: source.id, query });

const leaving = (query: string) =>
  abandonedRequest({
    url: readUrl(server.baseURL, ofSource(query)),
    headers: { Origin: server.origin },
  });

const childPid = () => readPid(boundary.gh.pidPath);

function childExitedBy(): string | undefined {
  try {
    return readFileSync(`${boundary.gh.pidPath}.exited`, "utf8").trim();
  } catch {
    return undefined;
  }
}

test(
  "one departing waiter leaves the shared pinned read alive and its peer is answered",
  async () => {
    const { published, shared, cleanup } = await sharedAllocationsPublished();
    onTestFinished(cleanup);
    const holding = await servedHolding(
      server,
      shared.matches,
      undefined,
      published,
    );
    const left = leaving(shared.query);
    const staying = readAt(server, ofSource(shared.query));
    try {
      await refusedMarker(server);
      await expect
        .poll(() => server.github.calls.length - holding.before, {
          timeout: 5_000,
        })
        .toBeGreaterThanOrEqual(1);
      const pid = childPid();
      expect(processAlive(pid)).toBe(true);
      left.cutAfter(0);
      await refusedMarker(server);
      expect(processAlive(pid)).toBe(true);
      holding.release();
      expect(JSON.parse((await staying).body)).toEqual(shared.answer);
      expect(allocationRequestsSince(server, holding.before)).toEqual([
        shared.asked,
      ]);
    } finally {
      holding.release();
    }
  },
  realCliCaseMs,
);

test(
  "the last departure releases the pinned read and a later request asks again",
  async () => {
    const { published, shared, cleanup } = await sharedAllocationsPublished();
    onTestFinished(cleanup);
    const holding = await servedHolding(
      server,
      shared.matches,
      undefined,
      published,
    );
    const first = leaving(shared.query);
    const last = leaving(shared.query);
    try {
      await refusedMarker(server);
      await expect
        .poll(() => server.github.calls.length - holding.before, {
          timeout: 5_000,
        })
        .toBeGreaterThanOrEqual(1);
      const pid = childPid();
      expect(processAlive(pid)).toBe(true);
      first.cutAfter(0);
      await refusedMarker(server);
      expect(processAlive(pid)).toBe(true);
      last.cutAfter(0);
      await expect
        .poll(() => processAlive(pid), { timeout: 5_000 })
        .toBe(false);
      expect(childExitedBy()).toBe("SIGTERM");
      expect(allocationRequestsSince(server, holding.before)).toEqual([
        shared.asked,
      ]);
      holding.release();
      expect((await readAt(server, ofSource(shared.query))).status).toBe(200);
      expect(allocationRequestsSince(server, holding.before)).toEqual([
        shared.asked,
        shared.asked,
      ]);
    } finally {
      holding.release();
    }
  },
  realCliCaseMs,
);
