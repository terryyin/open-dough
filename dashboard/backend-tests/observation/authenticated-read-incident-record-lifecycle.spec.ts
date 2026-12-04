// What a dashboard process records of itself in this user's incident record
// (../../server/incidentLifecycle.ts, ../../server/eventLoopWatch.ts): a
// stall it observed in its own event loop, read by the next diagnostics
// read (../../server/readDiagnostics.ts); its start and, on a clean close,
// its end after every entry it had queued; and a successor reading a
// process killed without ending its record as lost. Failed reads across a
// replacement: ./authenticated-read-incident-record.spec.ts.

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { diagnosticsForSource } from "../../server/readDiagnostics.ts";
import {
  admitAllocation,
  answerSharedAllocation,
  test,
} from "./diagnosticAllocationCase.ts";
import { httpErrorAnswer } from "../../test-support/originAnswers.ts";
import { processRunning } from "../../test-support/support/processGroup.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";
import {
  incidentEntries,
  inspect,
  developmentBoundary,
  startDashboardServer,
} from "../../test-support/support/readDiagnostics.ts";
import { withIncidentLifecycle } from "./incidentLifecycleCase.ts";

test("the next diagnostics read shows a two-second stall with its delay, load, revision, process age, and the second it began", async () => {
  await withIncidentLifecycle(async () => {
    const source = makeMe.aPublishedSource.openDough.please();
    await diagnosticsForSource(source.id);

    const from = Date.now();
    // Freeze the worker's actual event loop so Node's delay histogram observes a stall.
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2_000);
    const until = Date.now();

    const seen = await diagnosticsForSource(source.id);
    const observed = seen.record.stalls.filter(
      (entry) =>
        Date.parse(entry.at) >= from - 250 && Date.parse(entry.at) <= until,
    );
    expect(observed).toHaveLength(1);
    const [stall] = observed;
    expect(stall).toMatchObject({
      kind: "stall",
      pid: process.pid,
      stalls: 1,
    });
    expect(stall?.delayMs).toBeGreaterThanOrEqual(1_900);
    expect(stall?.loadAverage).toHaveLength(3);
    for (const load of stall?.loadAverage ?? [])
      expect(load).toBeGreaterThanOrEqual(0);
    expect(stall?.revision).toMatch(/^[0-9a-f]{40}$/);
    expect(stall?.processAgeMs).toBeGreaterThanOrEqual(until - from);
    expect(seen.record.processes).toContainEqual(
      expect.objectContaining({ pid: process.pid, state: "current" }),
    );
  });
});

test("a clean close ends the record after its queued failure, and a successor reads a killed process as lost", async ({
  allocation,
}) => {
  const machine = mkdtempSync(path.join(tmpdir(), "dough-incident-ends-"));
  const linesOf = (pid: number) =>
    incidentEntries(machine)
      // A loaded machine may add stalls of its own.
      .filter((entry) => entry.pid === pid && entry.kind !== "stall");
  try {
    const closed = await startDashboardServer({
      ...developmentBoundary,
      liveServer: "separate process",
      machine,
    });
    try {
      await admitAllocation(closed, allocation);
      answerSharedAllocation(
        closed,
        allocation,
        httpErrorAnswer(503, "unavailable"),
      );
      const failed = await readAt(closed, allocation.shared.query);
      expect(failed.status).toBe(502);
    } finally {
      // Closed at once: the failure may still be queued for writing.
      await closed.close();
    }
    expect(linesOf(closed.pid).map((entry) => entry.kind)).toEqual([
      "process-started",
      "failed-read",
      "process-ended",
    ]);

    const killed = await startDashboardServer({
      ...developmentBoundary,
      liveServer: "separate process",
      machine,
    });
    try {
      await expect
        .poll(() => linesOf(killed.pid).map((entry) => entry.kind), {
          timeout: 10_000,
        })
        .toEqual(["process-started"]);
      process.kill(killed.pid, "SIGKILL");
      await expect
        .poll(() => processRunning(killed.pid), { timeout: 10_000 })
        .toBe(false);
    } finally {
      await killed.close();
    }

    const successor = await startDashboardServer({
      ...developmentBoundary,
      liveServer: "separate process",
      machine,
    });
    try {
      const seen = await inspect(successor);
      expect(seen.status).toBe(200);
      const byPid = new Map(
        seen.record.processes.map((entry) => [entry.pid, entry]),
      );
      expect(byPid.get(closed.pid)).toMatchObject({ state: "ended" });
      expect(byPid.get(closed.pid)?.endedAt).toEqual(expect.any(String));
      const lost = byPid.get(killed.pid);
      expect(lost).toMatchObject({ state: "lost" });
      expect(lost?.endedAt).toBeUndefined();
      expect(Date.parse(lost?.lastAt ?? "")).toBeGreaterThanOrEqual(
        Date.parse(lost?.startedAt ?? ""),
      );
      expect(byPid.get(successor.pid)).toMatchObject({ state: "current" });
      expect(seen.record.processes.map((entry) => entry.pid)).toEqual([
        successor.pid,
        killed.pid,
        closed.pid,
      ]);
    } finally {
      await successor.close();
    }
  } finally {
    rmSync(machine, { recursive: true, force: true });
  }
}, 30_000);
