// A separate lifecycle case proves the real Node sampler observes a stall.
// Here the sampler reads controlled durations from a native histogram
// while the real lifecycle writes the incident record.

import { createHistogram } from "node:perf_hooks";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type {
  IncidentEntry,
  StallIncident,
} from "../../server/incidentEntry.ts";
import { incidentLines } from "../../server/incidentRecordFiles.ts";
import { diagnosticsForSource } from "../../server/readDiagnostics.ts";
import { withIncidentLifecycle } from "./incidentLifecycleCase.ts";

const monitor = vi.hoisted(() =>
  vi.fn<typeof import("node:perf_hooks").monitorEventLoopDelay>(),
);
vi.mock("node:perf_hooks", async (original) => ({
  ...(await original<typeof import("node:perf_hooks")>()),
  monitorEventLoopDelay: monitor,
}));

test("stalls past the third in one window are folded into one entry with their longest delay, count, and first start on close", async () => {
  const source = makeMe.aPublishedSource.openDough.please();
  const histogram = createHistogram({ figures: 4 });
  let resolutionMs = 10;
  monitor.mockImplementation(({ resolution = 10 } = {}) => {
    resolutionMs = resolution;
    return Object.assign(histogram, {
      enable: () => true,
      disable: () => true,
      [Symbol.dispose]: () => undefined,
    });
  });
  vi.useFakeTimers({ toFake: ["Date"] });
  onTestFinished(() => {
    vi.useRealTimers();
    monitor.mockReset();
  });
  const start = Date.parse("2026-11-02T10:00:00Z");
  vi.setSystemTime(start);
  const readings = [600, 700, 800, 900, 1_500].map((delay, index) => {
    const began = start + index * 2_000;
    return {
      delay,
      at: new Date(began).toISOString(),
      sampledAt: began + delay,
    };
  });

  await withIncidentLifecycle(async (close) => {
    for (const { sampledAt, delay } of readings) {
      vi.setSystemTime(sampledAt);
      histogram.record((resolutionMs + delay) * 1_000_000);
      await diagnosticsForSource(source.id);
    }

    const { record } = await diagnosticsForSource(source.id);
    expect(record.stalls.map(({ at, stalls }) => [at, stalls])).toEqual([
      [readings[2]?.at, 1],
      [readings[1]?.at, 1],
      [readings[0]?.at, 1],
    ]);
    await close();

    const persisted = (await incidentLines())
      .map((line) => JSON.parse(line) as IncidentEntry)
      .filter((entry): entry is StallIncident => entry.kind === "stall");
    expect(persisted).toHaveLength(4);
    const folded = persisted.at(-1);
    expect(folded).toMatchObject({
      at: readings[3]?.at,
      delayMs: 1_500,
      stalls: 2,
    });
    expect(folded?.loadAverage).toHaveLength(3);
    expect(folded?.revision).toMatch(/^[0-9a-f]{40}$/);
  });
});
