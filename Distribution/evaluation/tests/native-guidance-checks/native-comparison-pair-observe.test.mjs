// @ts-check
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  armObservationText,
  matchPairFact,
  observeArm,
} from "../../src/native-comparison-pair-observe.mjs";
import {
  judgePair,
  pairObservation,
  reportPair,
} from "../../src/native-comparison-verdict.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

/** @typedef {import("../../../tests/support/nativeComparisonAttemptTestData.mjs").NativeComparisonAttemptBuilder} AttemptBuilder */

/**
 * Construct both inputs in one private directory; the observer reads and
 * writes the same retained files as the real conclusion entry.
 * @param {import("node:test").TestContext} t
 * @param {AttemptBuilder} [candidate]
 * @param {AttemptBuilder} [baseline]
 */
function retainedPair(
  t,
  candidate = makeMe.aNativeComparisonAttempt,
  baseline = makeMe.aNativeComparisonAttempt,
) {
  const work = mkdtempSync(join(tmpdir(), "native-pair-observation-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const b = baseline.please(work, "baseline"),
    c = candidate.please(work, "candidate");
  writeFileSync(join(work, "basis"), b.basis);
  const observedBaseline = observeArm(b.request),
    observedCandidate = observeArm(c.request);
  const facts = /** @type {const} */ ([
    "basis",
    "project-basis",
    "host",
    "settings",
    "events",
  ]);
  const pair = pairObservation(
    `case: paused-supplier\n${armObservationText(
      "baseline",
      observedBaseline,
    )}${armObservationText("candidate", observedCandidate)}${facts
      .map((fact) => `${fact}: ${matchPairFact(work, fact)}\n`)
      .join("")}`,
  );
  const verdict = judgePair(pair);
  return {
    work,
    b,
    c,
    observedBaseline,
    observedCandidate,
    pair,
    verdict,
    report: reportPair(pair, verdict.outcome),
  };
}

test("a completed retained arm reports observed effort, and matching arms preserve outcome", (t) => {
  const { observedCandidate, pair, verdict } = retainedPair(t);
  assert.deepEqual(observedCandidate, {
    payload: "b".repeat(40),
    complete: "yes",
    assessment: "passed",
    stopped: "none",
    unobservedTurns: "none",
    route: "substitute",
    sessionRecord: "present",
    turns: "4",
    wakes: "3",
    emptyWakes: "2",
    emptyWakeCommands: "4",
    emptyWakeSeconds: "1.0",
    commands: "8",
    seconds: "3.0",
    preparationSeconds: "1.0",
    workers: "0",
    recoveries: "0",
    interventions: "0",
  });
  assert.equal(pair.conditions.events.match, "same");
  assert.equal(pair.conditions.settings.match, "same");
  assert.equal(verdict.outcome, "preserved");
});

test("a truncated second turn counts only observed commands and gives no outcome comparison", (t) => {
  const { pair, verdict, report } = retainedPair(
    t,
    makeMe.aNativeComparisonAttempt.stoppedOn(
      2,
      "failed",
      "native command exited 1; truncated terminal stream",
    ),
  );
  assert.equal(pair.candidate.complete, "no");
  assert.equal(pair.candidate.assessment, "missing");
  assert.equal(
    pair.candidate.stopped,
    "turn 2 failed: native command exited 1; truncated terminal stream",
  );
  assert.equal(pair.candidate.unobservedTurns, "2-4");
  assert.equal(pair.candidate.turns, "2");
  assert.equal(pair.candidate.commands, "2");
  assert.equal(pair.candidate.emptyWakeCommands, "0");
  assert.equal(pair.candidate.emptyWakeSeconds, "0.5");
  assert.equal(verdict.outcome, "incomplete");
  assert.ok(verdict.reason.includes("the candidate arm did not complete"));
  assert.ok(
    report.unknowns.some((row) =>
      row.includes(
        "turns 2-4: not observed (turn 2 failed: native command exited 1; truncated terminal stream)",
      ),
    ),
  );
  assert.ok(
    report.effort.includes(
      "effort-difference: not computed: the pair is incomplete",
    ),
  );
});

test("a final unobserved turn keeps the preceding observed effort and names only that turn", (t) => {
  const { pair, verdict } = retainedPair(
    t,
    makeMe.aNativeComparisonAttempt,
    makeMe.aNativeComparisonAttempt.stoppedOn(
      4,
      "incomplete",
      "missing terminal stream",
      "silent",
    ),
  );
  assert.equal(pair.baseline.unobservedTurns, "4");
  assert.equal(pair.baseline.commands, "6");
  assert.equal(
    pair.baseline.stopped,
    "turn 4 incomplete: missing terminal stream",
  );
  assert.equal(verdict.outcome, "incomplete");
  assert.ok(verdict.reason.includes("the baseline arm did not complete"));
});

test("a resumed turn observed with another thread stays incomplete", (t) => {
  const { pair, verdict } = retainedPair(
    t,
    makeMe.aNativeComparisonAttempt.stoppedOn(
      2,
      "incomplete",
      "the stream names thread other, not the resumed thread-candidate: it is not this session's evidence",
      { thread: "other" },
    ),
  );
  assert.equal(
    pair.candidate.stopped,
    "turn 2 incomplete: the stream names thread other, not the resumed thread-candidate: it is not this session's evidence",
  );
  assert.equal(pair.candidate.commands, "2");
  assert.equal(verdict.outcome, "incomplete");
});

test("a completed arm without a session record retains its assessment but not settings or workers", (t) => {
  const { pair, verdict, report } = retainedPair(
    t,
    makeMe.aNativeComparisonAttempt.withoutSessionRecord(),
  );
  assert.equal(pair.candidate.complete, "yes");
  assert.equal(pair.candidate.assessment, "passed");
  assert.equal(pair.candidate.workers, "unknown");
  assert.equal(pair.candidate.sessionRecord, "missing");
  assert.equal(
    pair.conditions.settings.detail,
    "unavailable for the candidate arm",
  );
  assert.equal(verdict.outcome, "not-comparable");
  assert.ok(
    verdict.reason.includes(
      "settings were not matched (unavailable for the candidate arm)",
    ),
  );
  assert.ok(
    report.unknowns.includes(
      "unknown: the candidate arm's applied settings and workers: the host left no readable session record",
    ),
  );
});

test("different retained events make completed arms incomparable", (t) => {
  const { pair, verdict } = retainedPair(
    t,
    makeMe.aNativeComparisonAttempt.withEvent(3, "qualifying"),
  );
  assert.equal(pair.conditions.events.match, "differs");
  assert.equal(verdict.outcome, "not-comparable");
  assert.ok(verdict.reason.includes("events were not matched (differs)"));
});

test("a payload label remains a label and cannot identify a frozen arm", (t) => {
  const { pair, verdict } = retainedPair(
    t,
    makeMe.aNativeComparisonAttempt.withPayload("candidate"),
  );
  assert.equal(pair.candidate.payload, "candidate");
  assert.equal(verdict.outcome, "not-comparable");
  assert.ok(verdict.reason.includes("a label does not identify it"));
});

test("identical but undeclared basis facts do not establish the declared case basis", (t) => {
  const { work } = retainedPair(t);
  writeFileSync(
    join(work, "basis"),
    `input-hash: ${"f".repeat(64)} case.bash\n`,
  );
  assert.equal(matchPairFact(work, "basis"), "differs");
});

test("quieter held wakes contribute only their actually observed commands", (t) => {
  const work = mkdtempSync(join(tmpdir(), "native-quiet-attempt-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const { request } = makeMe.aNativeComparisonAttempt.please(work, "candidate");
  const observations = join(work, "candidate", "observations.txt");
  // The runner already classified these commands. This test varies its raw
  // retained counters, not the stream that the runner previously classified.
  writeFileSync(
    observations,
    readFileSync(observations, "utf8")
      .replace("turn-2-commands: 2", "turn-2-commands: 1")
      .replace("turn-3-commands: 2", "turn-3-commands: 1")
      .replace("turn-4-commands: 2", "turn-4-commands: 1"),
  );
  const candidate = observeArm(request);
  assert.equal(candidate.emptyWakes, "2");
  assert.equal(candidate.emptyWakeCommands, "2");
  assert.equal(candidate.commands, "5");
});
