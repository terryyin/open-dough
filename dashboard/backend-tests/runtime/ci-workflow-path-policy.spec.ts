// The narrow published push policy reader shared by the execute-plan payload
// and production qualification (../../server/productionQualification.mjs).
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import {
  isPathIgnored,
  readCiPushPathsIgnore,
} from "../../../Distribution/src/skills/dough-execute-plan/scripts/ci-workflow-path-policy.mjs";

const acceptedWorkflow = [
  "name: CI",
  "",
  "on:",
  "  push:",
  "    paths-ignore:",
  "      - '.planning/**'",
  "      - 'docs/**'",
  "  pull_request:",
  "    paths-ignore:",
  "      - '.planning/**'",
  "      - 'docs/**'",
  "  workflow_dispatch:",
  "",
  "jobs:",
  "  check:",
  "    runs-on: ubuntu-24.04",
  "    steps:",
  "      - run: echo ${{ matrix.check }}",
  "",
].join("\n");

const allBranchesWorkflow = [
  "name: CI",
  "on:",
  "  push:",
  "    branches:",
  '      - "**"',
  "    paths-ignore:",
  '      - ".planning/**"',
  '      - "docs/**"',
  "jobs:",
  "  check:",
  "    runs-on: ubuntu-24.04",
  "",
].join("\n");

test("the reader takes the push exclusions from the accepted push, pull_request and workflow_dispatch triggers", () => {
  expect(readCiPushPathsIgnore(acceptedWorkflow)).toEqual([
    ".planning/**",
    "docs/**",
  ]);
});

test("the reader fails closed for unsupported YAML forms", () => {
  for (const [form, content] of [
    [
      "alias",
      acceptedWorkflow.replace("      - '.planning/**'", "      - *shared"),
    ],
    [
      "expression",
      acceptedWorkflow.replace(
        "      - '.planning/**'",
        "      - ${{ env.IGNORED }}",
      ),
    ],
    [
      "extra key",
      acceptedWorkflow.replace(
        "  push:\n    paths-ignore:",
        "  push:\n    branches:\n      - main\n    paths-ignore:",
      ),
    ],
    [
      "unsupported glob",
      acceptedWorkflow.replace("      - 'docs/**'", "      - 'docs/*.md'"),
    ],
    ["no on block", "name: CI\njobs:\n  check:\n    runs-on: ubuntu-24.04\n"],
  ]) {
    expect(readCiPushPathsIgnore(content), form).toBeNull();
  }
  expect(readCiPushPathsIgnore(42)).toBeNull();
});

test("the reader accepts this repository's published .github/workflows/ci.yml", () => {
  const content = readFileSync(
    new URL("../../../.github/workflows/ci.yml", import.meta.url),
    "utf8",
  );
  expect(readCiPushPathsIgnore(content)).not.toBeNull();
});

test("push paths-ignore accepts only the all-branches literal filter, in either key order", () => {
  for (const content of [
    allBranchesWorkflow,
    allBranchesWorkflow.replace('"**"', "'**'"),
    allBranchesWorkflow
      .replace('    branches:\n      - "**"\n', "")
      .replace("jobs:", '    branches:\n      - "**"\njobs:'),
  ]) {
    expect(readCiPushPathsIgnore(content)).toEqual([".planning/**", "docs/**"]);
  }
});

test("branch patterns and trigger structures outside the all-branches push form fail closed", () => {
  for (const filter of [
    '    branches:\n      - "main"',
    '    branches:\n      - "*"',
    '    branches:\n      - "release/**"',
    '    branches:\n      - "**"\n      - "!main"',
    "    branches:\n      - **",
    '    branches: ["**"]',
    "    branches:",
    '    branches-ignore:\n      - "main"',
    '    tags:\n      - "**"',
    '    branches:\n      - "**"\n    branches:\n      - "main"',
    '    branches:\n      - "**"\n    paths-ignore:\n      - "src/**"',
    '    branches:\n      - "**"\n    types:\n      - opened',
  ]) {
    expect(
      readCiPushPathsIgnore(
        allBranchesWorkflow.replace('    branches:\n      - "**"', filter),
      ),
      filter,
    ).toBeNull();
  }
  expect(
    readCiPushPathsIgnore(
      allBranchesWorkflow.replace("  push:", "  pull_request:"),
    ),
  ).toBeNull();
});

test("duplicate push triggers cannot override branch or path policy", () => {
  expect(
    readCiPushPathsIgnore(
      allBranchesWorkflow.replace(
        "jobs:",
        '  push:\n    paths-ignore:\n      - "src/**"\njobs:',
      ),
    ),
  ).toBeNull();
});

test("a policy prefix ignores itself and every path beneath it, never a sibling sharing its characters", () => {
  const pathsIgnore = [".planning/**", "docs/**"];
  for (const [path, ignored] of [
    ["docs", true],
    ["docs/adrs/0003.md", true],
    [".planning/seeds/a\nb.md", true],
    ["docsx/a.md", false],
    ["dashboard/docs/a.md", false],
  ] as const) {
    expect(isPathIgnored(path, pathsIgnore), path).toBe(ignored);
  }
  expect(isPathIgnored("README.md", [])).toBe(false);
});
