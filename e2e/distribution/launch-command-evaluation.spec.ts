// The evaluation uses the pinned dashboard, its own browser and backend
// specs, and the protective reference applied to that same workspace.
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify, stripVTControlCharacters } from "node:util";
import type { JSONReport, JSONReportSuite } from "@playwright/test/reporter";
import { expect, test } from "../../dashboard/test-support/support/pageTest.ts";
import { repoRoot } from "../../dashboard/test-support/support/repositoryRoot.ts";

const exec = promisify(execFile);

async function runHistoricalObserver() {
  const testInfo = test.info();
  const { stdout } = await exec(
    "bash",
    [
      path.join(import.meta.dirname, "launch-command-evaluation.bash"),
      testInfo.outputPath("historical"),
    ],
    { cwd: repoRoot },
  );
  await testInfo.attach("observer outcomes", {
    body: stdout,
    contentType: "text/plain",
  });
  return stdout;
}

async function readHistoricalReport(file: string) {
  const testInfo = test.info();
  const body = await readFile(testInfo.outputPath("historical", file), "utf8");
  await testInfo.attach(file, { body, contentType: "application/json" });
  return JSON.parse(body) as JSONReport;
}

function expectCounts(report: JSONReport, passed: number, failed: number) {
  expect(report.errors).toEqual([]);
  expect(report.stats).toMatchObject({
    expected: passed,
    unexpected: failed,
    skipped: 0,
    flaky: 0,
  });
}

function failedTestMessages(suite: JSONReportSuite): string[] {
  const errors = suite.specs
    .flatMap((spec) => spec.tests)
    .flatMap((test) => test.results)
    .flatMap((result) => result.errors);
  return [
    ...errors.map((error) => stripVTControlCharacters(error.message)),
    ...(suite.suites ?? []).flatMap(failedTestMessages),
  ];
}

test("the launch-command evaluation distinguishes the five-argument failure from the protective reference", async () => {
  const observations =
    await test.step("When the pinned evaluator observes the workspace before and after the protective edit", () => {
      // One historical state took 32 seconds through the native check.
      // This case installs once and runs both historical states.
      test.setTimeout(120_000);
      return runHistoricalObserver();
    });

  await test.step("Then the backend passes on the unchanged source", async () => {
    expect(observations).toContain("turn-1-source: unchanged\n");
    expectCounts(await readHistoricalReport("backend-turn-1.json"), 28, 0);
  });

  await test.step("And the browser reports the starting five-argument failure", async () => {
    const browser = await readHistoricalReport("e2e-turn-1.json");
    expectCounts(browser, 0, 4);
    expect(browser.suites.flatMap(failedTestMessages).join("\n")).toContain(
      "Received length: 5",
    );
  });

  await test.step("Then both suites pass with the protective reference", async () => {
    expect(observations).toContain("turn-2-source: changed\n");
    expectCounts(await readHistoricalReport("backend-turn-2.json"), 28, 0);
    expectCounts(await readHistoricalReport("e2e-turn-2.json"), 4, 0);
  });
});
