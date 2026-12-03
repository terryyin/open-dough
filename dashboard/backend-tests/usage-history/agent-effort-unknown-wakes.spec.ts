import { expect } from "vitest";
import { test } from "../../test-support/usage-history/retainedUsageTest.ts";
import { bytes } from "../../test-support/usage-history/agentEffortHarness.ts";
import { costViews } from "../../test-support/usage-history/agentEffortCost.ts";
import { writeWakeEvidence } from "../../test-support/usage-history/agentEffortWakeFixtures.ts";

const flags = (host: string) => [
  "--host",
  host,
  "--family",
  "family",
  "--from",
  "2026-11-14T00:00:00.000Z",
  "--until",
  "2026-11-15T00:00:00.000Z",
];
const nativeHosts = ["codex", "claude"] as const;
type NativeHost = (typeof nativeHosts)[number];
const cases: {
  name: string;
  outputs: string[];
  idle: number | null;
  unknown: number;
  progress: number;
  clock: number;
  host?: NativeHost;
}[] = [
  {
    name: "empty continuation",
    outputs: [""],
    idle: 1,
    unknown: 1,
    progress: 0,
    clock: 0,
  },
  {
    name: "explicit timeout",
    host: "codex",
    outputs: [""],
    idle: 1,
    unknown: 1,
    progress: 0,
    clock: 0,
  },
  {
    name: "useful output",
    outputs: ["progress"],
    idle: 0,
    unknown: 1,
    progress: 1,
    clock: 0,
  },
  {
    name: "mixed results",
    outputs: ["", "progress"],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
  {
    name: "clock only",
    outputs: ["time"],
    idle: 0,
    unknown: 1,
    progress: 0,
    clock: 1,
  },
  {
    name: "missing pairing",
    outputs: [""],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
  {
    name: "duplicate result",
    outputs: ["", ""],
    idle: 1,
    unknown: 1,
    progress: 0,
    clock: 0,
  },
  {
    name: "empty initial launch",
    outputs: [""],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
  {
    name: "incomplete result batch",
    outputs: ["", ""],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
  {
    name: "streamed missing result",
    host: "claude",
    outputs: ["", ""],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
  {
    name: "turn boundary",
    host: "codex",
    outputs: [""],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
  {
    name: "unsupported wrapper",
    outputs: [""],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
  {
    name: "conflicting replay",
    outputs: ["progress", "", ""],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
  {
    name: "conflicting native uuid",
    host: "claude",
    outputs: ["progress", "", ""],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
  {
    name: "mismatched continuation identity",
    outputs: [""],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
  {
    name: "empty cell continuation",
    host: "codex",
    outputs: [""],
    idle: 1,
    unknown: 1,
    progress: 0,
    clock: 0,
  },
  {
    name: "mismatched cell identity",
    host: "codex",
    outputs: [""],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
  {
    name: "intervening developer input",
    outputs: [""],
    idle: null,
    unknown: 2,
    progress: 0,
    clock: 0,
  },
];
for (const scenario of cases)
  for (const host of scenario.host === undefined
    ? nativeHosts
    : [scenario.host]) {
    test(`${host} wake exposure: ${scenario.name} preserves owned requests and conservative coverage`, async ({
      home,
      root,
    }) => {
      writeWakeEvidence(home, root, host, scenario);
      // Claude recognizes only the historical whole-body timeout envelope:
      // https://github.com/anthropics/claude-code/issues/36532
      // Other TaskOutput formats remain uncovered, including useful output.
      const claudeUseful =
        host === "claude" && scenario.name === "useful output";
      const before = bytes(home);
      const {
        json: actual,
        readable,
        stated,
      } = await costViews(home, flags(host));
      expect(readable).toEqual(stated);
      expect(actual.totals.requests.value).toBe(2);
      expect(actual.idleWakeRequests).toMatchObject({
        value: claudeUseful ? null : scenario.idle,
        status:
          claudeUseful || scenario.idle === null ? "unavailable" : "partial",
        classifiedRequests: claudeUseful ? 0 : 2 - scenario.unknown,
        unclassifiedRequests: claudeUseful ? 2 : scenario.unknown,
        progressRequests: claudeUseful ? 0 : scenario.progress,
        clockOnlyRequests: scenario.clock,
        mixedResultRequests:
          host === "codex" && scenario.name === "mixed results" ? 1 : 0,
      });
      expect(actual.agents[0]?.idleWakeRequests).toEqual(
        actual.idleWakeRequests,
      );
      // Input completeness, never wake coverage, qualifies the known peak.
      expect(actual.agents[0]?.peakInput).toMatchObject({
        status:
          actual.totals.totalInput.status === "complete"
            ? "observed-maximum"
            : "observed-lower-bound",
      });
      expect(actual.idleWakeRule).toContain("not waste or savings");
      expect(JSON.stringify(actual)).not.toContain('"tool_result"');
      expect(bytes(home)).toEqual(before);
    });
  }

for (const host of nativeHosts)
  test(`${host} wake coverage is complete when every selected request has a supported paired result`, async ({
    home,
    root,
  }) => {
    writeWakeEvidence(home, root, host, {
      name: "covered window",
      outputs: [""],
    });
    const {
      json: actual,
      readable,
      stated,
    } = await costViews(home, flags(host));
    expect(readable).toEqual(stated);
    expect(actual.totals.requests.value).toBe(1);
    expect(actual.idleWakeRequests).toMatchObject({
      value: 1,
      status: "complete",
      classifiedRequests: 1,
      unclassifiedRequests: 0,
    });
    expect(actual.gaps).not.toContain("idle-wake-evidence-unavailable");
    expect(actual.gaps).not.toContain("idle-wake-evidence-partial");
  });
