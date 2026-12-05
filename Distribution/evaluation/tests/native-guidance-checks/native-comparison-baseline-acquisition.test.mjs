// @ts-check
import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { prepareBaselineAcquisition } from "../../src/native-comparison-baseline-prepare.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const ruleInput = "Distribution/src/rule.md";
const caseDirectory =
  "Distribution/evaluation/cases/guidance-checks/baseline-case";
const assessInput = `${caseDirectory}/assess.bash`;
const savedAssessorHash = "d".repeat(64);
const passingAssessor =
  'case_assess() { case_assess_status=pass; case_assess_reason="current"; }\n';

/**
 * A private pair: the saved baseline captured under an earlier assessor, the
 * current checkout with ASSESSOR, and the work directory holding the pair's
 * current input manifest.
 * @param {import("node:test").TestContext} t
 * @param {string} assessor
 */
function pair(t, assessor) {
  const directory = mkdtempSync(join(tmpdir(), "baseline-acquisition-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  /** @param {string} name @param {string} text */
  const write = (name, text) => {
    const path = join(directory, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    return path;
  };
  const archive = makeMe.aNativeComparisonBaseline
    .withInput(assessInput, savedAssessorHash)
    .please();
  const file = write("baseline.json", JSON.stringify(archive));
  write(`source/${assessInput}`, assessor);
  write(`source/${caseDirectory}/case.bash`, "\n");
  write("source/Distribution/evaluation/src/native-observation.sh", "\n");
  write(
    "work/basis",
    `input-hash: ${"b".repeat(64)} ${ruleInput}\ninput-hash: ${"e".repeat(64)} ${assessInput}\n`,
  );
  const destination = join(directory, "attempt");
  mkdirSync(destination);
  /** @param {boolean} fresh */
  const prepare = (fresh) =>
    prepareBaselineAcquisition({
      work: join(directory, "work"),
      destination,
      source: join(directory, "source"),
      file,
      caseName: "baseline-case",
      revision: "a".repeat(40),
      model: "gpt-model",
      effort: "high",
      version: "codex-cli 1.0.0",
      route: "local",
      machine: "machine-1",
      requireUsage: false,
      fresh,
      executable: "/usr/local/bin/codex",
    });
  return {
    archive,
    prepare,
    saved: () => readFileSync(file, "utf8"),
    projectedArm: join(directory, "work/baseline/verdict"),
    assessmentFile: join(destination, "baseline-assessment.json"),
    projectedRecord: join(destination, "baseline-reassessment/record"),
  };
}

test("a sufficient saved observation needs only the candidate session", (t) => {
  const p = pair(t, passingAssessor);
  const original = p.saved();

  const acquisition = p.prepare(false);

  assert.deepEqual(acquisition, {
    arms: ["candidate"],
    reason:
      "matching sufficient historical observation; reassessed under current criteria",
  });
  assert.equal(p.saved(), original);
});

test("a sufficient saved observation is projected as the historical baseline arm under a separate current assessment", (t) => {
  const p = pair(t, passingAssessor);

  p.prepare(false);

  assert.equal(
    readFileSync(p.projectedArm, "utf8").split("\n")[0],
    "pass",
    "projected historical arm verdict",
  );
  const record = readFileSync(p.projectedRecord, "utf8");
  assert.match(record, /^origin: historical-derived-view$/m);
  assert.match(
    record,
    new RegExp(`^source-integrity: ${p.archive.integrity}$`, "m"),
  );
  const assessment = JSON.parse(readFileSync(p.assessmentFile, "utf8"));
  assert.equal(assessment.sourceIntegrity, p.archive.integrity);
  assert.match(assessment.assessorHash, /^[0-9a-f]{64}$/);
  assert.notEqual(assessment.assessorHash, savedAssessorHash);
});

test("an explicit fresh request needs both sessions", (t) => {
  const p = pair(t, passingAssessor);
  const original = p.saved();

  const acquisition = p.prepare(true);

  assert.deepEqual(acquisition, {
    arms: ["baseline", "candidate"],
    reason: "explicit fresh pair",
  });
  assert.equal(existsSync(p.projectedArm), false);
  assert.equal(existsSync(p.assessmentFile), false);
  assert.equal(p.saved(), original);
});

test("a saved observation missing a required assessor input needs both sessions", (t) => {
  const p = pair(
    t,
    `# assessor-signal: partial turn-1-partial-work\n${passingAssessor}`,
  );
  const original = p.saved();

  const acquisition = p.prepare(false);

  assert.deepEqual(acquisition, {
    arms: ["baseline", "candidate"],
    reason:
      "saved baseline insufficient: saved evidence lacks current assessor input turn-1-partial-work",
  });
  assert.equal(existsSync(p.projectedArm), false);
  assert.equal(existsSync(p.assessmentFile), false);
  assert.equal(p.saved(), original);
});
