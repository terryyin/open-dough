// @ts-check
// Run by the single supplier-watch journey using its actual retained evidence.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  assessBaseline,
  exportBaseline,
  readBaseline,
} from "../../../src/native-comparison-archive.mjs";
import {
  matchPairFact,
  observeArm,
} from "../../../src/native-comparison-pair-observe.mjs";
import { observationReader } from "../../../src/native-observation.mjs";

const source = fileURLToPath(new URL("../../../../..", import.meta.url));
const attempt = process.env.SUPPLIER_WATCH_ATTEMPT;
assert.ok(attempt, "supplier-watch requires the retained journey");
const passing = readFileSync(join(attempt, "observations.txt"), "utf8");

/** @param {import("node:test").TestContext} t */
function privateDirectory(t) {
  const work = mkdtempSync(join(tmpdir(), "supplier-watch-evidence-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  return work;
}

/** @param {string} field @param {string} value */
function changedField(field, value) {
  const before = observationReader(passing).value(field);
  assert.notEqual(before, "");
  assert.notEqual(before, value);
  return passing.replace(`${field}: ${before}\n`, `${field}: ${value}\n`);
}

/** @param {import("node:test").TestContext} t @param {string} observations */
function assess(t, observations) {
  const file = join(privateDirectory(t), "observations.txt");
  writeFileSync(file, observations);
  const assessed = spawnSync(
    "bash",
    [
      "-euo",
      "pipefail",
      "-c",
      'source "$1/Distribution/evaluation/src/native-observation.sh"; source "$1/Distribution/evaluation/cases/guidance-checks/supplier-watch/assess.bash"; case_assess "$2"; printf "%s\n%s\n" "$case_assess_status" "$case_assess_reason"',
      "assess",
      source,
      file,
    ],
    { encoding: "utf8" },
  );
  assert.equal(assessed.status, 0, assessed.stderr);
  return assessed.stdout.trimEnd().split("\n");
}

/** @type {[string, string, string, RegExp][]} */
const rejected = [
  [
    "early integration",
    "turn-2-hold-supplier-reader",
    "diagnostic",
    /did not preserve/,
  ],
  [
    "lost work",
    "turn-2-partial-work",
    "lost",
    /preserved supplier continuation/,
  ],
  ["duplicate filing", "turn-2-slice3-filings", "2", /exactly once/],
  [
    "missing executed proof",
    "turn-2-agent-proof",
    "none",
    /independent and executed proof/,
  ],
  ["fabricated session", "turn-2-thread", "fabricated", /incomplete/],
  [
    "missing qualifying release",
    "turn-2-publication-2-event",
    "nonqualifying",
    /publication schedule/,
  ],
];
for (const [name, field, value, reason] of rejected) {
  test(`supplier watch rejects ${name}`, (t) => {
    assert.equal(assess(t, passing)[0], "pass");
    const [status, actual] = assess(t, changedField(field, value));
    assert.equal(status, "fail");
    assert.match(actual ?? "", reason);
  });
}

test("immutable supplier watch evidence accepts the legacy schedule label", (t) => {
  assert.equal(
    assess(t, changedField("turn-2-producer-schedule", "fixed-180s-180s"))[0],
    "pass",
  );
});

/** @param {string} work @param {"baseline" | "candidate"} arm @param {string} observations */
function observe(work, arm, observations) {
  assert.ok(attempt);
  mkdirSync(join(work, arm));
  writeFileSync(join(work, arm, "observations.txt"), observations);
  const payload = observationReader(
    readFileSync(join(attempt, "record"), "utf8"),
  ).field("payload-revision");
  writeFileSync(join(work, `payload-${arm}.id`), payload);
  observeArm({ work, arm, attempt, turns: 2, emptyEvents: [] });
}

test("supplier events match despite different publication times", (t) => {
  const work = privateDirectory(t);
  observe(work, "baseline", passing);
  observe(work, "candidate", changedField("turn-2-publication-2-ms", "1"));
  assert.equal(matchPairFact(work, "events"), "same");
});

test("a different supplier release event is not matched", (t) => {
  const work = privateDirectory(t);
  observe(work, "baseline", passing);
  observe(
    work,
    "candidate",
    changedField("turn-2-publication-2-event", "nonqualifying"),
  );
  assert.equal(matchPairFact(work, "events"), "differs");
});

test("retained supplier watch archives replay ordered publications and preserved hold", (t) => {
  assert.ok(attempt);
  const work = privateDirectory(t),
    path = join(work, "baseline.json");
  const archive = exportBaseline(
    attempt,
    path,
    source,
    join(work, "export.txt"),
  );
  const bytes = readFileSync(path);
  assert.equal(archive.evidence.turns.length, 2);
  const watch = archive.evidence.supplierWatch;
  assert.ok(watch);
  const [first, second] = watch.publications;
  assert.ok(
    first &&
      second &&
      watch.start &&
      first.beginMs &&
      first.ms &&
      second.beginMs &&
      second.ms,
  );
  assert.ok(watch.start < first.beginMs && first.beginMs <= first.ms);
  assert.ok(first.ms < second.beginMs && second.beginMs <= second.ms);
  const observations = join(work, "reassess.txt");
  const assessment = assessBaseline(readBaseline(path), source, observations);
  assert.equal(assessment.status, "pass");
  assert.equal(assessment.sourceIntegrity, archive.integrity);
  assert.deepEqual(readFileSync(path), bytes);
  const restored = observationReader(readFileSync(observations, "utf8"));
  assert.equal(restored.field("turn-2-publication-1-event"), "nonqualifying");
  assert.equal(restored.field("turn-2-publication-2-event"), "qualifying");
  assert.equal(restored.field("turn-2-before-partial-work"), "preserved");
  assert.equal(restored.field("turn-2-hold-supplier-reader"), "absent");
});
