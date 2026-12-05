// @ts-check
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { prepareBaselineAcquisition } from "../../src/native-comparison-baseline-prepare.mjs";
import {
  baselineAcquisitionPair,
  savedAssessorHash,
} from "./support/baselineAcquisitionPair.mjs";

const passingAssessor =
  'case_assess() { case_assess_status=pass; case_assess_reason="current"; }\n';

/**
 * @param {import("node:test").TestContext} t
 * @param {string} assessor
 */
function pair(t, assessor) {
  const { archive, file, request } = baselineAcquisitionPair(t, assessor);
  return {
    archive,
    /** @param {boolean} fresh */
    prepare: (fresh) => prepareBaselineAcquisition({ ...request, fresh }),
    saved: () => readFileSync(file, "utf8"),
    projectedArm: join(request.work, "baseline/verdict"),
    assessmentFile: join(request.destination, "baseline-assessment.json"),
    projectedRecord: join(request.destination, "baseline-reassessment/record"),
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
