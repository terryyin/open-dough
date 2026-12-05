import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { baselineApplicability } from "../../src/native-comparison-baseline-applicability.mjs";
import { makeMe } from "../../../tests/support/makeMe.mjs";

const insufficient = (why) => `saved baseline insufficient: ${why}`;
const ruleInput = "Distribution/src/rule.md";
const assessInput =
  "Distribution/evaluation/cases/guidance-checks/baseline-case/assess.bash";

function workspace(t) {
  const directory = mkdtempSync(join(tmpdir(), "baseline-applicability-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const write = (name, text) => {
    const file = join(directory, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    return file;
  };
  return { directory, write };
}

// The pair under decision, matching the builder's default saved baseline,
// with the current input manifest written as the pair runner writes it.
function decide(t, archive, current = {}, manifest = [[ruleInput, "b"]]) {
  const w = workspace(t);
  const file =
    archive === undefined
      ? undefined
      : w.write(
          "baseline.json",
          typeof archive === "string" ? archive : JSON.stringify(archive),
        );
  const basis = w.write(
    "basis",
    manifest
      .map(([path, hex]) => `input-hash: ${hex.repeat(64)} ${path}\n`)
      .join(""),
  );
  return baselineApplicability(file, {
    caseName: "baseline-case",
    revision: "a".repeat(40),
    model: "gpt-model",
    effort: "high",
    version: "codex-cli 1.0.0",
    route: "local",
    machine: "machine-1",
    requireUsage: false,
    fresh: false,
    basis,
    source: w.directory,
    temporary: join(w.directory, "current-observations.txt"),
    ...current,
  });
}

// A current source holding what reassessing a matching baseline reads.
function currentSource(t) {
  const current = workspace(t);
  current.write(
    assessInput,
    'case_assess() { case_assess_status=pass; case_assess_reason="current"; }\n',
  );
  current.write(assessInput.replace(/assess\.bash$/, "case.bash"), "\n");
  current.write("Distribution/evaluation/src/native-observation.sh", "\n");
  return current.directory;
}

test("an explicit fresh request or an absent file never reuses", (t) => {
  const baseline = makeMe.aNativeComparisonBaseline.please();

  assert.deepEqual(decide(t, baseline, { fresh: true }), {
    reused: false,
    reason: "explicit fresh pair",
  });
  assert.deepEqual(decide(t, undefined), {
    reused: false,
    reason: "no saved baseline supplied",
  });
});

test("a missing or truncated saved file is insufficient", (t) => {
  const text = JSON.stringify(makeMe.aNativeComparisonBaseline.please());

  const w = workspace(t);
  const missing = baselineApplicability(join(w.directory, "absent.json"), {});
  assert.equal(missing.reused, false);
  assert.match(missing.reason, /^saved baseline insufficient: ENOENT/);
  const truncated = decide(t, text.slice(0, text.length / 2));
  assert.equal(truncated.reused, false);
  assert.match(truncated.reason, /^saved baseline insufficient: .*JSON/);
});

test("a different case or payload revision is insufficient", (t) => {
  for (const baseline of [
    makeMe.aNativeComparisonBaseline.forCase("other-case").please(),
    makeMe.aNativeComparisonBaseline.atRevision("c".repeat(40)).please(),
  ])
    assert.equal(
      decide(t, baseline).reason,
      insufficient("baseline payload or case differs"),
    );
});

test("an unknown project basis is insufficient", (t) => {
  for (const basis of ["unknown", undefined])
    assert.equal(
      decide(
        t,
        makeMe.aNativeComparisonBaseline.withProjectBasis(basis).please(),
      ).reason,
      insufficient("saved project basis is unavailable"),
    );
});

test("each differing host or runtime condition is insufficient", (t) => {
  for (const condition of [
    { host: "claude" },
    { version: "codex-cli 2.0.0" },
    { route: "remote" },
    { machine: "machine-2" },
  ])
    assert.equal(
      decide(
        t,
        makeMe.aNativeComparisonBaseline.underConditions(condition).please(),
      ).reason,
      insufficient("host/runtime conditions differ or are unavailable"),
      JSON.stringify(condition),
    );
});

test("a different model or reasoning setting is insufficient", (t) => {
  const baseline = makeMe.aNativeComparisonBaseline.please();

  for (const current of [{ model: "other-model" }, { effort: "low" }])
    assert.equal(
      decide(t, baseline, current).reason,
      insufficient(
        "applied model or reasoning settings differ or are unavailable",
      ),
      JSON.stringify(current),
    );
});

test("a changed material input is insufficient", (t) => {
  const baseline = makeMe.aNativeComparisonBaseline.please();

  assert.equal(
    decide(t, baseline, {}, [[ruleInput, "c"]]).reason,
    insufficient("case, project setup or runner inputs differ"),
  );
});

test("a changed stream or session reader is insufficient", (t) => {
  for (const reader of [
    "native-host-stream-adapters.mjs",
    "native-codex-session.mjs",
  ]) {
    const path = `Distribution/evaluation/src/${reader}`;
    const baseline = makeMe.aNativeComparisonBaseline
      .withInput(path, "d".repeat(64))
      .please();

    assert.equal(
      decide(t, baseline, {}, [
        [ruleInput, "b"],
        [path, "e"],
      ]).reason,
      insufficient("case, project setup or runner inputs differ"),
    );
  }
});

test("a changed assessor alone still matches and is reassessed", (t) => {
  const baseline = makeMe.aNativeComparisonBaseline
    .withInput(assessInput, "d".repeat(64))
    .please();

  const decision = decide(t, baseline, { source: currentSource(t) }, [
    [ruleInput, "b"],
    [assessInput, "e"],
  ]);

  assert.equal(
    decision.reason,
    "matching sufficient historical observation; reassessed under current criteria",
  );
  assert.equal(decision.reused, true);
  assert.equal(decision.assessment.reason, "current");
});

test("a changed retention script alone still matches", (t) => {
  const retainInput =
    "Distribution/evaluation/src/native-guidance-check-retain.sh";
  const baseline = makeMe.aNativeComparisonBaseline
    .withInput(retainInput, "d".repeat(64))
    .please();

  const decision = decide(t, baseline, { source: currentSource(t) }, [
    [ruleInput, "b"],
    [retainInput, "e"],
  ]);

  assert.equal(decision.reused, true);
});

test("a missing turn measurement is insufficient", (t) => {
  for (const metric of ["commands", "seconds"])
    assert.equal(
      decide(
        t,
        makeMe.aNativeComparisonBaseline.withoutMeasurement(metric).please(),
      ).reason,
      insufficient(`saved ${metric} measurement is unavailable`),
    );
});

test("required usage that is incomplete is insufficient", (t) => {
  const baseline = makeMe.aNativeComparisonBaseline
    .withUsageStatus("unknown")
    .please();

  assert.equal(
    decide(t, baseline, { requireUsage: true }).reason,
    insufficient(
      "current criterion requires unavailable complete native usage",
    ),
  );
});
