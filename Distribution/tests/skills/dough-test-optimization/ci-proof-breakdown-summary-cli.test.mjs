// The collector command line for file-breakdown summaries
// (ci-proof-breakdown-summary.test.mjs owns library validation): `--by-file`
// fragment and summarize, `--by-case` likewise, and naming a summary too large to read while
// writing it whole.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  fragmentTests,
  summarizeTests,
  temporary,
} from "./ci-proof-cli-fixtures.mjs";
import { SUMMARY_READ_LIMIT_BYTES } from "../../../src/skills/dough-test-optimization/scripts/ci-proof-contract.mjs";

test("the command line breaks fragments down by file with --by-file", (t) => {
  const directory = temporary(t);
  const outcomes = join(directory, "outcomes.txt");
  const times = join(directory, "times.txt");
  const fragments = join(directory, "fragments");
  writeFileSync(outcomes, "passed\ttests/a.sh\npassed\ttests/support/b.sh\n");
  writeFileSync(times, "0.5\ttests/a.sh\n");
  const fragment = fragmentTests(
    ["--outcomes", outcomes, "--unit", "file", "--times", times, "--by-file"],
    ["--attempt", "2"],
    fragments,
  );
  assert.deepEqual([fragment.status, fragment.stderr], [0, ""]);
  const out = join(directory, "summary.json");
  const summary = summarizeTests(
    fragments,
    ["--run-id", "7", "--attempt", "2"],
    out,
  );
  assert.deepEqual([summary.status, summary.stderr], [0, ""]);
  const [entry] = JSON.parse(readFileSync(out, "utf8")).entries[0].evidence;
  assert.deepEqual(entry.files, [
    { path: "tests/a.sh", passed: 1, failed: 0, other: 0, durationMs: 500 },
    {
      path: "tests/support/b.sh",
      passed: 1,
      failed: 0,
      other: 0,
      untimed: 1,
    },
  ]);
  assert.equal(entry.untimed, 1);
});

test("the command line breaks each file down by case line with --by-case", (t) => {
  const directory = temporary(t);
  const outcomes = join(directory, "outcomes.txt");
  const fragments = join(directory, "fragments");
  writeFileSync(
    outcomes,
    "passed\ttests/a.feature:3\nfailed\ttests/a.feature:7\n",
  );
  const fragment = fragmentTests(
    ["--outcomes", outcomes, "--unit", "case", "--by-case"],
    ["--attempt", "2"],
    fragments,
  );
  assert.deepEqual([fragment.status, fragment.stderr], [0, ""]);
  const out = join(directory, "summary.json");
  const summary = summarizeTests(
    fragments,
    ["--run-id", "7", "--attempt", "2"],
    out,
    "tests=1:case",
  );
  assert.deepEqual([summary.status, summary.stderr], [0, ""]);
  const [entry] = JSON.parse(readFileSync(out, "utf8")).entries[0].evidence;
  assert.deepEqual(
    entry.files.map(({ path, cases }) => [path, cases.map(({ line }) => line)]),
    [["tests/a.feature", [3, 7]]],
  );
});

for (const { name, args, error } of [
  {
    name: "with an empty case file suffix",
    args: [
      "--playwright-record",
      "record.json",
      "--by-case",
      "--case-file-suffix=",
    ],
    error: /--case-file-suffix cannot be empty/,
  },
  {
    name: "with a case file suffix but without --by-case",
    args: [
      "--playwright-record",
      "record.json",
      "--by-file",
      "--case-file-suffix",
      ".feature",
    ],
    error: /--case-file-suffix requires --playwright-record and --by-case/,
  },
  {
    name: "with a case file suffix on an outcomes report",
    args: [
      "--outcomes",
      "outcomes.tsv",
      "--unit",
      "case",
      "--by-case",
      "--case-file-suffix",
      ".feature",
    ],
    error: /--case-file-suffix requires --playwright-record and --by-case/,
  },
]) {
  test(`the fragment command fails before reading the report ${name}`, (t) => {
    const fragments = join(temporary(t), "fragments");
    const fragment = fragmentTests(args, ["--attempt", "2"], fragments);
    assert.equal(fragment.status, 1);
    assert.match(fragment.stderr, error);
  });
}

test("the command line names a summary too large to read, writing it whole without truncating it", (t) => {
  const directory = temporary(t);
  const many = join(directory, "many.txt");
  const name = "x".repeat(100);
  writeFileSync(
    many,
    [...Array(12_000).keys()]
      .map((index) => `passed\ttests/${name}-${index}.sh\n`)
      .join(""),
  );
  const fragments = join(directory, "fragments");
  assert.equal(
    fragmentTests(
      ["--outcomes", many, "--unit", "file", "--by-file"],
      ["--attempt", "2"],
      fragments,
    ).status,
    0,
  );
  const out = join(directory, "summary.json");
  const summary = summarizeTests(
    fragments,
    ["--run-id", "7", "--attempt", "2"],
    out,
  );
  const bytes = readFileSync(out).length;
  assert.equal(summary.status, 0);
  assert.ok(bytes > SUMMARY_READ_LIMIT_BYTES, String(bytes));
  assert.equal(
    summary.stderr,
    `the summary is ${bytes} bytes, more than the ${SUMMARY_READ_LIMIT_BYTES} Intent may read as a CI proof summary; Intent will not show it\n`,
  );
  // Written whole: every file is kept, none truncated.
  assert.equal(
    JSON.parse(readFileSync(out, "utf8")).entries[0].evidence[0].files.length,
    12_000,
  );
});
