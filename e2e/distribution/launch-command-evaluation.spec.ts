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

async function runHistoricalObserver(
  environment: "ordinary" | "sandbox",
  turns: "1" | "2" | "1 2",
) {
  // CI took up to 120 seconds to install and run both historical states;
  // each ordinary case installs once and runs one state.
  test.setTimeout(120_000);
  const testInfo = test.info();
  const { stdout } = await exec(
    "bash",
    [
      path.join(import.meta.dirname, "launch-command-evaluation.bash"),
      testInfo.outputPath("historical"),
      environment,
      turns,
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

async function expectStartingBackend(observations: string) {
  expect(observations).toContain("turn-1-source: unchanged\n");
  expectCounts(await readHistoricalReport("backend-turn-1.json"), 28, 0);
}

async function expectStartingBrowserFailure() {
  const browser = await readHistoricalReport("e2e-turn-1.json");
  expectCounts(browser, 0, 4);
  expect(browser.suites.flatMap(failedTestMessages).join("\n")).toContain(
    "Received length: 5",
  );
}

async function expectProtectiveReference(observations: string) {
  expect(observations).toContain("turn-2-source: changed\n");
  expectCounts(await readHistoricalReport("backend-turn-2.json"), 28, 0);
  expectCounts(await readHistoricalReport("e2e-turn-2.json"), 4, 0);
}

// Run the two historical comparisons one at a time on macOS.
test.describe.configure({ mode: "default" });

test("the launch-command evaluation reports the starting five-argument failure", async () => {
  const observations =
    await test.step("When the pinned evaluator observes the workspace before the protective edit", () =>
      runHistoricalObserver("ordinary", "1"));
  await test.step("Then the backend passes on the unchanged source", () =>
    expectStartingBackend(observations));
  await test.step(
    "And the browser reports the starting five-argument failure",
    expectStartingBrowserFailure,
  );
});

test("the launch-command evaluation passes both suites with the protective reference", async () => {
  const observations =
    await test.step("When the pinned evaluator observes the workspace after the protective edit", () =>
      runHistoricalObserver("ordinary", "2"));
  await test.step("Then both suites pass with the protective reference", () =>
    expectProtectiveReference(observations));
});

if (process.platform === "darwin") {
  test("the macOS participant sandbox preserves the starting and protective launch-command outcomes", async () => {
    const observations =
      await test.step("When the pinned evaluator observes both states inside the macOS participant sandbox", () =>
        runHistoricalObserver("sandbox", "1 2"));
    await test.step("Then the backend passes on the unchanged source", () =>
      expectStartingBackend(observations));
    await test.step(
      "And the browser reports the starting five-argument failure",
      expectStartingBrowserFailure,
    );
    await test.step("Then both suites pass with the protective reference", () =>
      expectProtectiveReference(observations));
    await test.step("And the sandbox protects source during the launches", () => {
      expect(observations).toContain(
        "sandbox: short temporary root, signed process tool, protected write denied\n",
      );
    });
    await test.step("And the starting suites exit with the expected statuses", () => {
      expect(observations).toContain("backend-turn-1-exit: 0\n");
      expect(observations).toContain("e2e-turn-1-exit: 1\n");
    });
    await test.step("And both protective suites exit successfully", () => {
      expect(observations).toContain("backend-turn-2-exit: 0\n");
      expect(observations).toContain("e2e-turn-2-exit: 0\n");
    });
    await test.step("And cleanup removes the temporary root and process tool", () => {
      expect(observations).toContain(
        "sandbox: temporary root and process tool removed\n",
      );
    });
  });
}
