// A Gherkin file's Proof tab (../../src/IntentFileProofView.tsx) shown with a
// CI result that broke the file down by case keeps the file's row and lists
// each scenario holding a case, named as its source writes it, with its own
// counts and test execution time (../../src/IntentScenarioProof.tsx,
// ../../src/gherkinScenarioCases.ts). The view takes the shown summary and
// the file's source text as typed inputs, so it is mounted alone.
import { createElement } from "react";
import { test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { IntentFileProofView } from "../../src/IntentFileProofView.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { proofOfJudgedRun } from "./intent-attempt-proof-fixtures.ts";
import { judgedRun } from "./intent-ci-status-fixtures.ts";
import { expectProofTableRows } from "./intent-summary-proof-page.ts";

const path = "e2e/a.feature";
const headings = ["Scenario", "Counts", "Test execution time"];

async function showProof(
  cases: Parameters<typeof makeMe.aCiProofEvidence.withCasesIn>[1],
  text: string,
) {
  const proof = proofOfJudgedRun([
    makeMe.aCiProofEntry
      .at("e2e")
      .holding(makeMe.aCiProofEvidence.withCasesIn(path, cases).please())
      .please(),
  ]);
  if (proof.kind !== "summary") throw new Error("expected a summary");
  await mountComponent(
    createElement(IntentFileProofView, {
      path,
      treeFile: undefined,
      revision: judgedRun.revision,
      evidence: {
        kind: "summary",
        summary: proof.summary,
        run: { ...judgedRun, runUrl: undefined },
        branch: "main",
        story: undefined,
        ancestor: false,
      },
      text,
    }),
  );
}

const scenarios = (name: string) =>
  page.getByRole("table", {
    name: `CI proof of scenarios in ${name}`,
    exact: true,
  });

test("each scenario holding a case is listed by name with its own outcome and runtime beside the file's row", async () => {
  await showProof(
    [
      { line: 3, passed: 1, durationMs: 2100 },
      { line: 7, passed: 0, failed: 1, durationMs: 9400 },
    ],
    [
      "Feature: Sign in",
      "",
      "  Scenario: Known user signs in",
      "    Given a known user",
      "    Then they are signed in",
      "",
      "  Scenario: Unknown user is refused",
      "    Then they are refused",
    ].join("\n"),
  );

  await expectProofTableRows(
    page.getByRole("table", { name: `CI proof of ${path}`, exact: true }),
    ["Scope", ...headings.slice(1)],
    [[path, "1 passed and 1 failed test cases", "11.5 s"]],
  );
  await expectProofTableRows(scenarios(path), headings, [
    ["Scenario: Known user signs in", "1 passed test case", "2.1 s"],
    ["Scenario: Unknown user is refused", "1 failed test case", "9.4 s"],
  ]);
});

test("an outline's example rows are listed once, under the outline, with their summed outcomes and runtime", async () => {
  await showProof(
    [
      { line: 11, passed: 1, durationMs: 1000 },
      { line: 12, passed: 1, durationMs: 1500 },
      { line: 13, passed: 0, failed: 1, durationMs: 2000 },
    ],
    [
      "Feature: Sign in",
      "",
      "  Background:",
      "    Given the sign-in page",
      "",
      "  Scenario Outline: <who> signs in",
      "    Then <who> sees <result>",
      "",
      "    Examples:",
      "      | who   | result  |",
      "      | alice | welcome |",
      "      | bob   | welcome |",
      "      | eve   | refusal |",
    ].join("\n"),
  );

  await expectProofTableRows(scenarios(path), headings, [
    [
      "Scenario Outline: <who> signs in",
      "2 passed and 1 failed test cases",
      "4.5 s",
    ],
  ]);
});
