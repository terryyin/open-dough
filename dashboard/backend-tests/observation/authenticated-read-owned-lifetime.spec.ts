// A shared pinned read at the local authenticated read boundary
// (../../server/authenticatedRead.ts, ../../server/ghRead.ts) stays for the
// waiter that remains and ends when the last waiter leaves. In process over
// Node HTTP with the real CLI `gh`: the in-process transport does not create
// that child. Disconnect of one request,
// the read's own bound, and boundary close stay with their predecessor specs.

import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import {
  processAlive,
  readPid,
} from "../../test-support/support/processGroup.ts";
import { abandonedRequest } from "../../test-support/support/rawHttp.ts";
import {
  askedSince,
  readAt,
  readUrl,
  refusedMarker,
  servedHolding,
  sharedSeedPath,
  commitTimeRead,
  isSharedCommitTime,
  sharedSeedCommittedAt,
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
    const holding = await servedHolding(server, isSharedCommitTime);
    const { revision } = holding;
    const left = leaving(commitTimeRead(revision));
    const staying = readAt(server, ofSource(commitTimeRead(revision)));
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
      expect(JSON.parse((await staying).body)).toMatchObject({
        committedAt: sharedSeedCommittedAt,
      });
      expect(askedSince(server, holding.before)).toEqual([
        `commit-list ${sharedSeedPath}@${revision}`,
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
    const holding = await servedHolding(server, isSharedCommitTime);
    const { revision } = holding;
    const first = leaving(commitTimeRead(revision));
    const last = leaving(commitTimeRead(revision));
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
      expect(askedSince(server, holding.before)).toEqual([
        `commit-list ${sharedSeedPath}@${revision}`,
      ]);
      holding.release();
      expect(
        (await readAt(server, ofSource(commitTimeRead(revision)))).status,
      ).toBe(200);
      expect(askedSince(server, holding.before)).toEqual([
        `commit-list ${sharedSeedPath}@${revision}`,
        `commit-list ${sharedSeedPath}@${revision}`,
      ]);
    } finally {
      holding.release();
    }
  },
  realCliCaseMs,
);
