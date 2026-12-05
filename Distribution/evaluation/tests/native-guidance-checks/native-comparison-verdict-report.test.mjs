// @ts-check
import assert from "node:assert/strict";
import { test } from "node:test";
import { judgePair, reportPair } from "../../src/native-comparison-verdict.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

/** @typedef {import("../../src/native-comparison-verdict.mjs").PairObservation} PairObservation */

/** @param {PairObservation} pair */
function report(pair) {
  return reportPair(pair, judgePair(pair).outcome);
}

test("an incomplete pair reports partial observations without an effort difference", () => {
  const pair = makeMe.aNativeComparisonPair
    .withArm("baseline", {
      complete: "no",
      stopped: "turn 4 incomplete: missing terminal stream",
      unobservedTurns: "4",
    })
    .withArm("candidate", {
      complete: "no",
      stopped: "turn 2 failed: truncated terminal stream",
      unobservedTurns: "2-4",
      turns: "2",
      commands: "2",
      wakes: "1",
      emptyWakes: "1",
      emptyWakeCommands: "1",
    })
    .please();

  const actual = report(pair);
  assert.ok(
    actual.effort.includes(
      "effort-difference: not computed: the pair is incomplete",
    ),
  );
  assert.match(
    actual.effort[0] ?? "",
    /^effort-baseline: partial, turn 4 unobserved, counts cover observed turns only:/,
  );
  assert.match(
    actual.effort[1] ?? "",
    /^effort-candidate: partial, turns 2-4 unobserved, counts cover observed turns only: 2 turns, .*\), 2 commands, /,
  );
  assert.deepEqual(actual.unknowns, [
    "unknown: the baseline arm's turn 4: not observed (turn 4 incomplete: missing terminal stream)",
    "unknown: the candidate arm's turns 2-4: not observed (turn 2 failed: truncated terminal stream)",
  ]);
  assert.ok(
    actual.recovery.includes(
      "recovery: this record stays incomplete as observed; it claims no outcome, equivalence or saving",
    ),
  );
  assert.ok(
    actual.recovery.some((line) =>
      line.startsWith(
        "recovery: the candidate arm stopped (turn 2 failed: truncated terminal stream); the runner neither retried nor resumed it",
      ),
    ),
  );
  assert.ok(
    actual.recovery.includes(
      `recovery: for a comparison, resolve the cause above and run a fresh pair of paused-supplier from the same frozen commits (--baseline ${pair.baseline.payload} --candidate ${pair.candidate.payload}) and the committed case basis; never resume a stopped session into this record`,
    ),
  );
});

test("a pair without readable candidate session settings is not comparable", () => {
  const pair = makeMe.aNativeComparisonPair
    .withCondition(
      "settings",
      "unavailable",
      "unavailable for the candidate arm",
    )
    .withArm("candidate", { sessionRecord: "missing", workers: "unknown" })
    .please();

  const actual = report(pair);
  assert.deepEqual(actual.unknowns, [
    "unknown: the candidate arm's applied settings and workers: the host left no readable session record",
  ]);
  assert.match(
    actual.effort[1] ?? "",
    /^effort-candidate: 4 turns, .*, unknown workers, /,
  );
  assert.ok(
    actual.effort.includes(
      "effort-difference: not computed: the pair is not-comparable",
    ),
  );
  assert.ok(
    actual.recovery.includes(
      "recovery: this record stays not-comparable as observed; it claims no outcome, equivalence or saving",
    ),
  );
  assert.ok(
    !actual.recovery.some((line) =>
      line.startsWith("recovery: the candidate arm stopped"),
    ),
  );
});

test("lower effort is not a gain when a candidate regresses", () => {
  const pair = makeMe.aNativeComparisonPair
    .withArm("baseline", { commands: "8", seconds: "13.5" })
    .withArm("candidate", {
      assessment: "failed",
      commands: "2",
      seconds: "5.0",
    })
    .please();
  const actual = report(pair);
  assert.ok(
    actual.effort.includes(
      "effort-difference: candidate -6 commands, -8.5 s against the baseline",
    ),
  );
  assert.ok(
    actual.effort.includes(
      "effort-standing: not a gain: the outcome is regressed",
    ),
  );
});

test("a preserved outcome reports the observed command and time difference", () => {
  const pair = makeMe.aNativeComparisonPair
    .withArm("baseline", {
      commands: "7",
      seconds: "12.0",
      emptyWakeCommands: "4",
    })
    .withArm("candidate", {
      commands: "4",
      seconds: "3.5",
      emptyWakeCommands: "2",
    })
    .please();

  const actual = report(pair);
  assert.ok(
    actual.effort.includes(
      "effort-baseline: 4 turns, 3 wakes (2 empty: 4 commands, 1.0 s), 7 commands, 12.0 s with preparation 1.0 s, 0 workers, 0 recoveries, 0 interventions",
    ),
  );
  assert.ok(
    actual.effort.includes(
      "effort-candidate: 4 turns, 3 wakes (2 empty: 2 commands, 1.0 s), 4 commands, 3.5 s with preparation 1.0 s, 0 workers, 0 recoveries, 0 interventions",
    ),
  );
  assert.ok(
    actual.effort.includes(
      "effort-difference: candidate -3 commands, -8.5 s against the baseline",
    ),
  );
  assert.ok(
    actual.effort.includes(
      "effort-standing: compared after an outcome the candidate kept; one pair supports this observation only, not a general saving",
    ),
  );
  assert.deepEqual(actual.unknowns, []);
  assert.deepEqual(actual.recovery, []);
});

test("complete native counters are printed as observed and compared, not billed", () => {
  const baseline =
    '{"input_tokens":4,"cached_input_tokens":0,"output_tokens":4,"total_tokens":8}';
  const candidate =
    '{"input_tokens":2,"cached_input_tokens":0,"output_tokens":3,"total_tokens":5}';
  const pair = makeMe.aNativeComparisonPair
    .withArm("baseline", { nativeUsage: baseline })
    .withArm("candidate", { nativeUsage: candidate })
    .please();

  const actual = report(pair);
  assert.ok(
    actual.effort.includes(`effort-native-usage-baseline: ${baseline}`),
  );
  assert.ok(
    actual.effort.includes(`effort-native-usage-candidate: ${candidate}`),
  );
  assert.ok(
    actual.effort.includes(
      "effort-native-usage-difference: candidate -3 processed tokens against baseline",
    ),
  );
  assert.ok(
    actual.effort.includes(
      "effort-unavailable: billing cost is unknown; retained native counters are observations only",
    ),
  );
  assert.ok(
    actual.effort.includes(
      "effort-difference: candidate +0 commands, +0.0 s against the baseline",
    ),
  );
});

test("native counters do not yield an effort difference for an unmatched pair", () => {
  const pair = makeMe.aNativeComparisonPair
    .withCondition("events", "differs")
    .withArm("baseline", { nativeUsage: '{"total_tokens":8}' })
    .withArm("candidate", { nativeUsage: '{"total_tokens":5}' })
    .please();

  const actual = report(pair);
  assert.ok(
    actual.effort.includes("effort-native-usage-difference: not computed"),
  );
});

test("without both native accounting records, tokens and cost remain unavailable", () => {
  const pair = makeMe.aNativeComparisonPair
    .withArm("baseline", { nativeUsage: '{"total_tokens":8}' })
    .please();

  const actual = report(pair);
  assert.ok(
    actual.effort.includes(
      "effort-unavailable: tokens and cost: no reusable session accounting (SEED-345 effort comparison) is available here; raw usage stays in each attempt's events-turn-*.jsonl and codex-*.jsonl records",
    ),
  );
  assert.ok(
    !actual.effort.some((line) =>
      line.startsWith("effort-native-usage-difference"),
    ),
  );
});
