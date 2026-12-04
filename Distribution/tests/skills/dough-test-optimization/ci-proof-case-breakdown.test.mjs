// The optional case breakdown of CI proof file breakdowns
// (ci-proof-figures.mjs "Case breakdown"): converters group each file's
// results by case line, the collector sums them per line across parts, and
// validation refuses cases that do not account for their file. File
// breakdown: ci-proof-breakdown.test.mjs. Command line:
// ci-proof-breakdown-summary-cli.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { summarize } from "../../../src/skills/dough-test-optimization/scripts/ci-proof-collect.mjs";
import {
  fragmentProblems,
  summaryProblems,
} from "../../../src/skills/dough-test-optimization/scripts/ci-proof-contract.mjs";
import {
  fragmentFromPlaywrightRecord,
  fragmentsFromOutcomes,
} from "../../../src/skills/dough-test-optimization/scripts/ci-proof-fragments.mjs";
import { makeMe } from "../../support/makeMe.mjs";
import {
  byCase,
  byFile,
  fragmentsRead,
  partIdentity,
  run,
} from "./ci-proof-test-fixtures.mjs";

const cwd = "/w";
const feature = "e2e/a.feature";

// One feature's scenarios at lines 3 (passed, 2.1 s) and 7 (failed, 9.4 s).
const twoScenarios = {
  path: feature,
  passed: 1,
  failed: 1,
  other: 0,
  durationMs: 11500,
  cases: [
    { line: 3, passed: 1, failed: 0, other: 0, durationMs: 2100 },
    { line: 7, passed: 0, failed: 1, other: 0, durationMs: 9400 },
  ],
};

const summarized = (...fragments) =>
  summarize({
    fragments: fragmentsRead(...fragments),
    expect: [{ entry: "e2e", parts: fragments.length, unit: "case" }],
    run,
  }).summary;

test("a Playwright record and an outcomes file broken down by case give each scenario line its own figures under its file", () => {
  const [fromRecord] = fragmentFromPlaywrightRecord(
    makeMe.aDashboardProofRecord
      .from(cwd)
      .withTestAt(`${cwd}/${feature}`, 3, "expected", [2100])
      .withTestAt(`${cwd}/${feature}`, 7, "unexpected", [9400])
      .please(),
    partIdentity(["e2e"]),
    byCase,
  );
  const [fromOutcomes] = fragmentsFromOutcomes(
    `passed\t${feature}:3\nfailed\t${feature}:7\n`,
    partIdentity(["e2e"]),
    `2.1\t${feature}:3\n9.4\t${feature}:7\n`,
    { ...byCase, unit: "case" },
  );
  for (const value of [fromRecord, fromOutcomes]) {
    assert.deepEqual(fragmentProblems(value), []);
    assert.deepEqual(value.files, [twoScenarios]);
    assert.deepEqual(
      [value.passed, value.failed, value.durationMs],
      [1, 1, 11500],
    );
    const summary = summarized(value);
    assert.deepEqual(summaryProblems(summary), []);
    assert.deepEqual(summary.entries[0].evidence[0].files, [twoScenarios]);
  }
});

test("a Playwright case suffix selects files by literal ending and preserves every file's figures", () => {
  const spec = "e2e/a.feature.spec.ts";
  const other = "e2e/other-feature";
  const [value] = fragmentFromPlaywrightRecord(
    makeMe.aDashboardProofRecord
      .from(cwd)
      .withTestAt(`${cwd}/${feature}`, 3, "expected", [2100])
      .withTestAt(`${cwd}/${feature}`, 7, "unexpected", [9400])
      .withTestAt(`${cwd}/${spec}`, 2, "expected", [40])
      .withTestAt(`${cwd}/${other}`, 4, "unexpected", [30])
      .please(),
    partIdentity(["e2e"]),
    { ...byCase, caseFileSuffix: ".feature" },
  );
  assert.deepEqual(value.files, [
    twoScenarios,
    { path: spec, passed: 1, failed: 0, other: 0, durationMs: 40 },
    { path: other, passed: 0, failed: 1, other: 0, durationMs: 30 },
  ]);
});

test("without --by-case the same reports keep today's file breakdown", () => {
  const [value] = fragmentsFromOutcomes(
    `passed\t${feature}:3\nfailed\t${feature}:7\n`,
    partIdentity(["e2e"]),
    undefined,
    { ...byFile, unit: "case" },
  );
  assert.deepEqual(
    value.files.map((file) => file.path),
    [`${feature}:3`, `${feature}:7`],
  );
  assert.equal(JSON.stringify(value).includes("cases"), false);
});

test("cases are summed per line across parts, and a part naming the file without cases leaves it without a breakdown", () => {
  const part = (index, of, tests, options = byCase) => {
    const record = makeMe.aDashboardProofRecord.from(cwd);
    for (const [path, line, outcome, durationMs] of tests)
      record.withTestAt(`${cwd}/${path}`, line, outcome, [durationMs]);
    return fragmentFromPlaywrightRecord(
      record.please(),
      partIdentity(["e2e"], index, of),
      options,
    )[0];
  };
  const summary = summarized(
    part(1, 3, [[feature, 3, "expected", 2000]]),
    part(2, 3, [
      [feature, 3, "unexpected", 100],
      [feature, 7, "expected", 9400],
      ["e2e/b.feature", 4, "expected", 50],
    ]),
    part(3, 3, [["e2e/b.feature", 9, "expected", 5]], byFile),
  );
  assert.deepEqual(summaryProblems(summary), []);
  assert.deepEqual(summary.entries[0].evidence[0].files, [
    {
      path: feature,
      passed: 2,
      failed: 1,
      other: 0,
      durationMs: 11500,
      cases: [
        { line: 3, passed: 1, failed: 1, other: 0, durationMs: 2100 },
        { line: 7, passed: 1, failed: 0, other: 0, durationMs: 9400 },
      ],
    },
    { path: "e2e/b.feature", passed: 2, failed: 0, other: 0, durationMs: 55 },
  ]);
});

test("an outcome naming only its file counts toward that file and leaves it without cases", () => {
  const [value] = fragmentsFromOutcomes(
    [
      `passed\t${feature}:3`,
      `passed\t${feature}`,
      "failed\te2e/b.feature:5",
    ].join("\n"),
    partIdentity(["e2e"]),
    undefined,
    { ...byCase, unit: "case" },
  );
  assert.deepEqual(fragmentProblems(value), []);
  assert.deepEqual(value.files, [
    { path: feature, passed: 2, failed: 0, other: 0, untimed: 2 },
    {
      path: "e2e/b.feature",
      passed: 0,
      failed: 1,
      other: 0,
      untimed: 1,
      cases: [{ line: 5, passed: 0, failed: 1, other: 0, untimed: 1 }],
    },
  ]);
});

test("file outcomes are never broken down by case", () => {
  assert.throws(
    () =>
      fragmentsFromOutcomes(
        `passed\t${feature}:3\n`,
        partIdentity(["e2e"]),
        undefined,
        {
          ...byCase,
          unit: "file",
        },
      ),
    { message: "a case breakdown requires outcomes of unit case" },
  );
});

test("cases that do not account for their file are refused in fragments and summaries", () => {
  const [value] = fragmentsFromOutcomes(
    `passed\t${feature}:3\nfailed\t${feature}:7\n`,
    partIdentity(["e2e"]),
    `2.1\t${feature}:3\n9.4\t${feature}:7\n`,
    { ...byCase, unit: "case" },
  );
  const withCases = (cases) => ({ files: [{ ...twoScenarios, cases }] });
  const [three, seven] = twoScenarios.cases;
  assert.deepEqual(fragmentProblems({ ...value, ...withCases([three]) }), [
    "files[0].cases count 0 failed, not 1",
  ]);
  assert.deepEqual(
    fragmentProblems({ ...value, ...withCases([seven, three]) }),
    ["files[0].cases[1].line is not a line after 7"],
  );
  const summary = summarized(value);
  const [evidence] = summary.entries[0].evidence;
  assert.deepEqual(
    summaryProblems({
      ...summary,
      entries: [
        {
          path: "e2e",
          evidence: [{ ...evidence, ...withCases([{ ...three, passed: 2 }]) }],
        },
      ],
    }),
    [
      "entries[0].evidence[0].files[0].cases count 2 passed, not 1",
      "entries[0].evidence[0].files[0].cases count 0 failed, not 1",
    ],
  );
});
