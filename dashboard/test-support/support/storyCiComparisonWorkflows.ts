// CI workflow files the CI fixtures commit: the workflow this repository ran
// for the observed builds (./storyCiObservedJobs.ts) at a selected path, and
// trunk's CI workflow whose jobs landed CI history cases time
// (./landedCiTrunk.ts).

import { readFileSync } from "node:fs";

export const comparisonWorkflowPath = ".github/workflows/comparison.yml";
// The observed jobs' rows name that workflow's jobs, so it stays as it ran
// (1815ab836's .github/workflows/ci.yml) however this repository's CI moves.
export const comparisonWorkflow = readFileSync(
  new URL("../fixtures/observed-runs-ci.yml", import.meta.url),
  "utf8",
);

// Workflow file whose push and pull-request exclusions match this
// repository's CI.
export const comparisonCiWorkflow = [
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
  "      - run: echo ok",
  "",
].join("\n");
