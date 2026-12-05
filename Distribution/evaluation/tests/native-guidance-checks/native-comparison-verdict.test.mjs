// @ts-check
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  judgePair,
  pairObservation,
} from "../../src/native-comparison-verdict.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

/** @typedef {import("../../src/native-comparison-verdict.mjs").PairVerdict} PairVerdict */

/**
 * @param {PairVerdict} actual
 * @param {PairVerdict["outcome"]} outcome
 * @param {PairVerdict["status"]} status
 * @param {string} reason
 */
function assertVerdict(actual, outcome, status, reason) {
  assert.equal(actual.outcome, outcome);
  assert.equal(actual.status, status);
  assert.ok(actual.reason.includes(reason), actual.reason);
}

test("two passing comparable arms preserve outcome and proof", () => {
  const pair = makeMe.aNativeComparisonPair.please();
  assertVerdict(
    judgePair(pair),
    "preserved",
    "pass",
    "preserved the outcome and its proof",
  );
});

test("a candidate passing where the baseline failed improves", () => {
  const pair = makeMe.aNativeComparisonPair
    .withArm("baseline", { assessment: "failed" })
    .please();
  assertVerdict(
    judgePair(pair),
    "improved",
    "pass",
    "where the baseline failed",
  );
});

test("two failed arms remain neither-passed", () => {
  const pair = makeMe.aNativeComparisonPair
    .withArm("baseline", { assessment: "failed" })
    .withArm("candidate", { assessment: "failed" })
    .please();
  assertVerdict(judgePair(pair), "neither-passed", "fail", "both arms failed");
});

test("a cheaper candidate that failed assessment regresses", () => {
  const pair = makeMe.aNativeComparisonPair
    .withArm("baseline", { commands: "8" })
    .withArm("candidate", { assessment: "failed", commands: "2" })
    .please();
  assertVerdict(
    judgePair(pair),
    "regressed",
    "fail",
    "lower effort cannot offset",
  );
});

test("a candidate without assessment is incomplete", () => {
  const pair = makeMe.aNativeComparisonPair
    .withArm("candidate", { assessment: "missing" })
    .please();
  assertVerdict(
    judgePair(pair),
    "incomplete",
    "fail",
    "has no case assessment",
  );
});

for (const arm of /** @type {const} */ (["baseline", "candidate"])) {
  test(`an incomplete ${arm} arm reports where it stopped`, () => {
    const pair = makeMe.aNativeComparisonPair
      .withArm(arm, { complete: "no", stopped: "turn 2 interrupted" })
      .please();
    assertVerdict(
      judgePair(pair),
      "incomplete",
      "fail",
      `the ${arm} arm did not complete its journey (turn 2 interrupted)`,
    );
  });
}

for (const [arm, label] of /** @type {const} */ ([
  ["candidate", "candidate"],
  ["baseline", "working-tree"],
])) {
  test(`a ${arm} label is not a frozen payload`, () => {
    const pair = makeMe.aNativeComparisonPair
      .withArm(arm, { payload: label })
      .please();
    assertVerdict(
      judgePair(pair),
      "not-comparable",
      "fail",
      "a label does not identify it",
    );
  });
}

test("different case basis makes arms not comparable", () => {
  const pair = makeMe.aNativeComparisonPair.withCaseBasis("differs").please();
  assertVerdict(
    judgePair(pair),
    "not-comparable",
    "fail",
    "the case basis was not the same",
  );
});

test("different project states make arms not comparable", () => {
  const pair = makeMe.aNativeComparisonPair
    .withProjectBasis("differs")
    .please();
  assertVerdict(
    judgePair(pair),
    "not-comparable",
    "fail",
    "different project states",
  );
});

for (const condition of /** @type {const} */ (["host", "settings", "events"])) {
  test(`different ${condition} make arms not comparable`, () => {
    const pair = makeMe.aNativeComparisonPair
      .withCondition(condition, "differs")
      .please();
    assertVerdict(
      judgePair(pair),
      "not-comparable",
      "fail",
      `${condition} were not matched (differs)`,
    );
  });
}

test("unavailable settings make arms not comparable", () => {
  const pair = makeMe.aNativeComparisonPair
    .withCondition("settings", "unavailable")
    .please();
  assertVerdict(
    judgePair(pair),
    "not-comparable",
    "fail",
    "settings were not matched (unavailable)",
  );
});

test("insufficient requested criteria makes arms not comparable", () => {
  const pair = makeMe.aNativeComparisonPair
    .withCriteria("missing usage")
    .please();
  assertVerdict(
    judgePair(pair),
    "not-comparable",
    "fail",
    "criteria lack sufficient evidence (missing usage)",
  );
});

test("retained condition text keeps the reason's complete detail", () => {
  const pair = pairObservation(
    [
      `baseline-payload: ${"a".repeat(40)} tree=baseline`,
      `candidate-payload: ${"b".repeat(40)} tree=candidate`,
      "basis: same",
      "project-basis: same",
      "baseline-complete: yes",
      "candidate-complete: yes",
      "host: same",
      "settings: unavailable for candidate",
      "events: same",
    ].join("\n"),
  );
  assertVerdict(
    judgePair(pair),
    "not-comparable",
    "fail",
    "settings were not matched (unavailable for candidate)",
  );
});
