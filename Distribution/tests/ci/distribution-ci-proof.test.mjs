import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { summaryProblems } from "../../src/skills/dough-test-optimization/scripts/ci-proof-summary.mjs";
import {
  declaredPart,
  root,
  stepInputs,
  summaryStep,
} from "../support/ci-proof-action-fixtures.mjs";
import { runAttempt } from "../support/ci-proof-action-replay.mjs";
import { suiteRunnerLayer } from "../support/local-test-suite-checkout.mjs";
import { makeMe } from "../support/makeMe.mjs";
import { materializeLocalCheckout } from "../support/repository-fixture.mjs";

const mixed = "Distribution/evaluation/tests/native-harness/mixed.test.mjs";
const unloadable = "Distribution/tests/ci/unloadable.test.mjs";
const shell = "Distribution/evaluation/tests/native-harness/shell.sh";
const settings = readFileSync(
  new URL(".planning/open-dough.json", root),
  "utf8",
);

for (const loadFailure of [false, true]) {
  test(`Distribution groups retain their own proof with ${loadFailure ? "missing" : "complete"} Node case output`, async (t) => {
    const { integration } = await materializeLocalCheckout(
      t,
      makeMe.aRepository
        .withRevision("distribution checks", {
          backlog: null,
          files: {
            ".planning/open-dough.json": settings,
            "Distribution/evaluation/tests/node-test-files":
              "Distribution/evaluation/tests/*/*.test.mjs\n",
            "Distribution/tests/node-test-files":
              "Distribution/tests/*/*.test.mjs\n",
            [mixed]: `import { describe, test } from "node:test";
test("passes", () => {});
describe("suite", () => {
  test("also passes", () => {});
  test("fails", () => { throw new Error("case failure"); });
});
test.skip("skipped");
test.todo("pending");
`,
            ...(loadFailure
              ? { [unloadable]: 'throw new Error("load failure");\n' }
              : {}),
            [shell]: "exit 0\n",
          },
        })
        .please(),
      { layer: suiteRunnerLayer() },
    );
    const run = runAttempt(t);
    for (const [job, expectedExit] of [
      ["distribution-shell", 0],
      ["distribution-node", 1],
    ]) {
      const temp = run.runner(job, 1);
      const declared = declaredPart(job, 1, temp);
      const env = {
        ...process.env,
        CI: "true",
        OPEN_DOUGH_TEST_JOBS: "1",
        OPEN_DOUGH_TEST_GROUP: declared.setting,
        OPEN_DOUGH_TEST_OUTCOMES: declared.report("OPEN_DOUGH_TEST_OUTCOMES"),
        OPEN_DOUGH_TEST_TIMES: declared.report("OPEN_DOUGH_TEST_TIMES"),
      };
      delete env.NODE_TEST_CONTEXT;
      if (declared.inputs["case-report"]) {
        env.OPEN_DOUGH_TEST_CASE_OUTCOMES = declared.report(
          "OPEN_DOUGH_TEST_CASE_OUTCOMES",
        );
      }
      const suite = spawnSync("bash", ["scripts/test.sh"], {
        cwd: integration,
        env,
        encoding: "utf8",
      });
      assert.equal(suite.status, expectedExit, suite.stderr);
      if (expectedExit === 1)
        assert.match(suite.stderr, /not ok: suite > fails/);
      else assert.equal(suite.stderr, "");
      const kept = run.fragments(1, temp, declared.inputs);
      assert.equal(kept.status, 0, kept.stderr);
    }

    const summary = run.summary(stepInputs(summaryStep));
    assert.equal(summary.status, 0, summary.stderr);
    assert.deepEqual(summaryProblems(summary.written), []);
    const entries = summary.written.entries.filter(({ path }) =>
      path.startsWith("distribution-"),
    );
    assert.deepEqual(
      entries.map(({ path, sourceRoot }) => [path, sourceRoot]),
      [
        ["distribution-shell", "Distribution"],
        ["distribution-node", "Distribution"],
      ],
    );
    const [shellProof, nodeProof] = entries;
    const figures = ({ evidence }) =>
      evidence.map(({ unit, passed, failed, other, parts }) => [
        unit,
        passed,
        failed,
        other,
        parts[0].status,
      ]);
    assert.deepEqual(figures(shellProof), [["file", 1, 0, 0, "present"]]);
    assert.deepEqual(figures(nodeProof), [
      loadFailure ? ["case", 0, 0, 0, "missing"] : ["case", 2, 1, 2, "present"],
      ["file", 0, loadFailure ? 2 : 1, 0, "present"],
    ]);
    const [cases, files] = nodeProof.evidence;
    assert.equal(cases.durationMs, undefined);
    assert.deepEqual(
      shellProof.evidence[0].files.map(({ path }) => path),
      [shell],
    );
    assert.deepEqual(
      files.files.map(({ path }) => path),
      loadFailure ? [mixed, unloadable] : [mixed],
    );
    assert.deepEqual(
      cases.files?.map(({ path, passed, failed, other }) => [
        path,
        passed,
        failed,
        other,
      ]),
      loadFailure ? undefined : [[mixed, 2, 1, 2]],
    );
  });
}
