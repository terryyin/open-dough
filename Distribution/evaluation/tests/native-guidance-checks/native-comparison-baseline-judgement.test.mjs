// @ts-check
// The pair's conclusion over a saved baseline and the candidate that actually
// ran: the production observer, acquisition finish, judge and effort reporter
// read small real files. No session is launched.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  baselineAcquisitionArguments,
  prepareBaselineAcquisition,
} from "../../src/native-comparison-baseline-prepare.mjs";
import { expectedSettings } from "../../src/native-comparison-settings.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";
import {
  baselineAcquisitionPair,
  basis,
} from "./support/baselineAcquisitionPair.mjs";

const repository = fileURLToPath(new URL("../../../..", import.meta.url));
const pairRunner = join(
  repository,
  "Distribution/evaluation/src/native-comparison-pair.sh",
);
/** @param {"pass" | "fail"} status */
const assessor = (status) =>
  `case_assess() { case_assess_status=${status}; case_assess_reason="current"; }\n`;

/**
 * Reuses the saved CAPTURE under CURRENT assessment, retains a passing
 * candidate session that applied APPLIED settings, ready for conclusion.
 * @param {import("node:test").TestContext} t
 * @param {"pass" | "fail"} current
 * @param {string} applied
 * @param {import("../../../tests/support/nativeComparisonBaselineTestData.mjs").NativeComparisonBaselineBuilder} [capture]
 */
function preparedPair(t, current, applied, capture) {
  const p = baselineAcquisitionPair(t, assessor(current), capture);
  const { request, results } = p;
  assert.deepEqual(prepareBaselineAcquisition(request).arms, ["candidate"]);
  for (const arm of ["baseline", "candidate"])
    p.write(`work/payload-${arm}.id`, `${request.revision} tree ${arm}\n`);
  const attempt = join(results, "candidate");
  mkdirSync(attempt);
  p.write(
    "results/candidate/record",
    [
      "thread: candidate-thread",
      `host-route: ${request.route}`,
      `native-executable: ${request.executable}`,
      `native-version: ${request.version}`,
      `project-basis: ${p.archive.projectBasis}`,
      `codex-turn-settings: 1x ${applied} cwd=/private/candidate`,
      "codex-session-file: codex-session.jsonl",
      basis,
    ].join("\n"),
  );
  p.write(
    "work/candidate/observations.txt",
    "turn-1-status: completed\nturn-1-commands: 2\nturn-1-seconds: 5.0\npreparation-seconds: 1.0\ntotal-seconds: 6.0\nassessment-status: pass\n",
  );
  p.write("work/candidate/verdict", `pass\ncandidate passed\n${attempt}\n`);
  return p;
}

/**
 * @param {ReturnType<typeof preparedPair>} pair
 * @param {string} [beforeConclusion]
 */
function runConclusion(pair, beforeConclusion = "") {
  const { request, results } = pair;
  return spawnSync(
    "bash",
    [
      "-euo",
      "pipefail",
      "-c",
      [
        'source "$1"; native_comparison_pair_attempt=$3; native_comparison_acquisition_arguments=("${@:7}")',
        beforeConclusion,
        'native_comparison_pair_conclude "$6" "$2" "$5" "$4" 1 "" || exit "$?"',
      ]
        .filter(Boolean)
        .join("\n"),
      "conclude",
      pairRunner,
      repository,
      request.destination,
      results,
      request.work,
      request.caseName,
      ...baselineAcquisitionArguments.map((name) =>
        String(request[name] ?? ""),
      ),
    ],
    { encoding: "utf8" },
  );
}

/** @param {Parameters<typeof preparedPair>} args */
function concludedPair(...args) {
  const p = preparedPair(...args);
  const concluded = runConclusion(p);
  assert.equal(concluded.status, 0, concluded.stderr);
  const record = readFileSync(join(p.request.destination, "record"), "utf8");
  return {
    ...p,
    /** @param {string} field */
    reported: (field) =>
      record
        .split("\n")
        .filter((line) => line.startsWith(`${field}: `))
        .map((line) => line.slice(field.length + 2)),
  };
}

const requested = expectedSettings("gpt-model", "high");

test("a failed judge process prevents reporting an unjudged pair", (t) => {
  const pair = preparedPair(t, "pass", requested);
  const concluded = runConclusion(
    pair,
    'node() { if [[ "$1" == */native-comparison-verdict.mjs ]]; then return 23; fi; command node "$@"; }',
  );

  assert.equal(concluded.status, 23, concluded.stderr);
  assert.ok(!existsSync(join(pair.request.destination, "record")));
});

for (const operation of ["observe", "match"]) {
  test(`a failed pair ${operation} process prevents an unobserved pair report`, (t) => {
    const pair = preparedPair(t, "pass", requested);
    const concluded = runConclusion(
      pair,
      `node() { if [[ "$1" == */native-comparison-pair-observe.mjs && "$2" == ${operation} ]]; then return 23; fi; command node "$@"; }`,
    );
    assert.equal(concluded.status, 23, concluded.stderr);
    assert.ok(!existsSync(join(pair.request.destination, "record")));
  });
}

test("a saved failure and a passing comparable candidate are judged improved", (t) => {
  const pair = concludedPair(
    t,
    "fail",
    requested,
    makeMe.aNativeComparisonBaseline.originallyAssessedAsFailed(),
  );

  assert.deepEqual(pair.reported("baseline-acquisition"), ["reused"]);
  assert.deepEqual(pair.reported("verdict"), ["improved"]);
  assert.deepEqual(pair.reported("baseline-original-assessment"), ["fail"]);
  assert.deepEqual(pair.reported("baseline-outcome"), ["fail: current"]);
  assert.deepEqual(pair.reported("baseline-current-assessment"), [
    "fail; current; derived assessment retained separately",
  ]);
});

test("a saved pass and a matching passing candidate are judged preserved", (t) => {
  const pair = concludedPair(t, "pass", requested);

  assert.deepEqual(pair.reported("verdict"), ["preserved"]);
  assert.deepEqual(pair.reported("condition-settings"), ["same"]);
});

test("a concluded pair leaves the saved baseline as it was captured", (t) => {
  const pair = concludedPair(t, "pass", requested);

  assert.equal(readFileSync(pair.file, "utf8"), JSON.stringify(pair.archive));
});

test("a reused baseline is reported with the provenance and effort of its capture", (t) => {
  const pair = concludedPair(t, "pass", requested);
  const { archive } = pair;
  const captured = archive.observations;

  assert.deepEqual(pair.reported("baseline-source"), [pair.file]);
  assert.deepEqual(pair.reported("baseline-observed-at"), [
    archive.capture.observedAt,
  ]);
  assert.deepEqual(pair.reported("baseline-source-integrity"), [
    archive.integrity,
  ]);
  assert.deepEqual(pair.reported("baseline-source-conditions"), [
    JSON.stringify(archive.conditions),
  ]);
  assert.deepEqual(pair.reported("baseline-original-assessment"), [
    archive.capture.originalAssessment,
  ]);
  assert.match(
    pair.reported("measurement-limit")[0] ?? "",
    /^reused baseline is one dated historical stochastic observation, not a fresh concurrent pair/,
  );
  const effort = pair.reported("effort-baseline")[0] ?? "";
  assert.ok(
    effort.includes(
      `${captured["turn-1-commands"]} commands, ${captured["total-seconds"]} s with preparation ${captured["preparation-seconds"]} s`,
    ),
    effort,
  );
  assert.deepEqual(pair.reported("effort-difference"), [
    "candidate -1 commands, -8.0 s against the baseline",
  ]);
});

test("a candidate that applied a different model than requested makes the pair not-comparable without an effort difference", (t) => {
  const pair = concludedPair(
    t,
    "pass",
    requested.replace("gpt-model", "unexpected-applied-model"),
  );

  assert.deepEqual(pair.reported("baseline-acquisition"), ["reused"]);
  assert.deepEqual(pair.reported("verdict"), ["not-comparable"]);
  assert.deepEqual(pair.reported("condition-settings"), [
    "differs from requested applied settings",
  ]);
  assert.match(
    pair.reported("candidate-settings")[0] ?? "",
    /^model=unexpected-applied-model /,
  );
  assert.deepEqual(pair.reported("effort-difference"), [
    "not computed: the pair is not-comparable",
  ]);
});
