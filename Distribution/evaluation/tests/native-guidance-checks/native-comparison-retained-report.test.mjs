// The shell report's retained facts and proof references are read from the
// actual attempt directories, not inferred from the typed verdict.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const source = fileURLToPath(new URL("../../../..", import.meta.url));

function retainedReport(t, baseline, candidate) {
  const work = mkdtempSync(join(tmpdir(), "native-retained-report-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const b = baseline.please(work, "baseline");
  const c = candidate.please(work, "candidate");
  writeFileSync(join(work, "basis"), b.basis);
  for (const arm of [b, c]) {
    writeFileSync(
      join(arm.request.attempt, "final-state.txt"),
      "Retained workspace state\n",
    );
  }
  writeFileSync(join(work, "baseline-acquisition.txt"), "");
  const result = spawnSync(
    "bash",
    [
      "-euo",
      "pipefail",
      "-c",
      `source "$1/Distribution/evaluation/src/native-comparison-pair.sh"
source "$1/Distribution/evaluation/cases/guidance-checks/paused-supplier/assess.bash"
for arm in baseline candidate; do
  case_assess "$2/$arm/observations.txt" || true
  printf '%s\\n' "$case_assess_status" "$case_assess_reason" "$2/attempts/$arm" > "$2/$arm/verdict"
done
observations="$2/pair-observations.txt"
{
  echo 'case: paused-supplier'
  for arm in baseline candidate; do
    native_comparison_pair_observe_arm "$2" "$arm" 4 'unchanged nonqualifying'
  done
  for fact in basis project-basis host settings events; do
    printf '%s: %s\\n' "$fact" "$(native_comparison_pair_match "$2" "$fact")"
  done
} > "$observations"
native_comparison_judge "$observations"
native_comparison_pair_attempt="$2"
native_comparison_pair_arms=concurrent
native_comparison_pair_factor=fixture
native_comparison_pair_gain=fixture
native_comparison_pair_quality=case-assessment
native_comparison_pair_basis_revision=fixture
native_comparison_pair_declare paused-supplier "$1" "$2"
native_comparison_pair_report "$2" "$1" "$2" "$observations"`,
      "report",
      source,
      work,
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.split("\n");
}

test("an incomplete comparison keeps stopped-arm proof and labels substitute evidence", (t) => {
  const rows = retainedReport(
    t,
    makeMe.aNativeComparisonAttempt.stoppedOn(
      4,
      "incomplete",
      "missing terminal stream",
      "silent",
    ),
    makeMe.aNativeComparisonAttempt.stoppedOn(
      2,
      "failed",
      "native command exited 1; truncated terminal stream",
    ),
  );
  assert.ok(rows.includes("baseline-attempt: attempts/baseline"));
  assert.ok(rows.includes("candidate-attempt: attempts/candidate"));
  assert.ok(
    rows.some((row) =>
      row.startsWith(
        "baseline-outcome: fail: turn 4 did not complete (incomplete)",
      ),
    ),
  );
  assert.ok(
    rows.includes(
      "baseline-proof: observations.txt final-state.txt case-evidence",
    ),
  );
  assert.ok(
    rows.includes(
      "evidence: not native (baseline and candidate routes: substitute substitute): a substitute host proves the runner, observer and judge only, never native behavior",
    ),
  );
  assert.ok(rows.includes("verdict: incomplete"));
  assert.ok(
    rows.includes(
      "verdict-reason: the baseline arm did not complete its journey (turn 4 incomplete: missing terminal stream); no outcome or effort comparison is claimed",
    ),
  );
});

test("without a readable session the reported arms still have outcomes, but unknown settings and workers", (t) => {
  const rows = retainedReport(
    t,
    makeMe.aNativeComparisonAttempt,
    makeMe.aNativeComparisonAttempt.withoutSessionRecord(),
  );
  assert.ok(rows.some((row) => row.startsWith("baseline-outcome: pass: ")));
  assert.ok(rows.some((row) => row.startsWith("candidate-outcome: pass: ")));
  assert.ok(rows.includes("candidate-workers: unknown"));
  assert.ok(rows.includes("candidate-settings: unavailable"));
  assert.ok(rows.includes("candidate-stopped: none"));
  assert.ok(rows.includes("verdict: not-comparable"));
});

test("a wrong-thread candidate cannot erase the complete baseline's outcome", (t) => {
  const rows = retainedReport(
    t,
    makeMe.aNativeComparisonAttempt,
    makeMe.aNativeComparisonAttempt.stoppedOn(
      2,
      "incomplete",
      "unrelated stream",
      { thread: "other" },
    ),
  );
  assert.ok(rows.some((row) => row.startsWith("baseline-outcome: pass: ")));
  assert.ok(rows.includes("verdict: incomplete"));
});

test("a concurrent pair declares its comparison criteria before reporting its attempts", (t) => {
  const rows = retainedReport(
    t,
    makeMe.aNativeComparisonAttempt,
    makeMe.aNativeComparisonAttempt,
  );
  assert.ok(rows.includes("arms: concurrent"));
  const criteria = rows.indexOf("quality-criteria: case-assessment");
  const baseline = rows.indexOf("baseline-attempt: attempts/baseline");
  assert.ok(criteria >= 0 && baseline > criteria);
});
