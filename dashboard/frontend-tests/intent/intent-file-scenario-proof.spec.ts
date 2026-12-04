// A Gherkin file's Proof tab (../../src/IntentFileProofView.tsx) shown with a
// CI result that broke the file down by case keeps the file's row and lists
// each scenario, named as its source writes it, with its own counts and test
// execution time. The mounted Intent page passes the feature's source into
// Proof. Direct mounts cover outline grouping, missing cases, and case lines
// outside every scenario (../../src/IntentScenarioProof.tsx,
// ../../src/gherkinScenarioCases.ts).
import { createElement } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { IntentFileProofView } from "../../src/IntentFileProofView.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { proofOfJudgedRun } from "./intent-attempt-proof-fixtures.ts";
import { judgedRun, mountJudgedRunProof } from "./intent-ci-status-fixtures.ts";
import { intentReadsPublishing } from "./intent-revision-fixtures.ts";
import { openFileProof, openScopeChild } from "./intent-scope-history-page.ts";
import {
  expectProofTableRows,
  openSummary,
} from "./intent-summary-proof-page.ts";

const path = "e2e/a.feature";
const headings = ["Scenario", "Counts", "Test execution time"];

async function showProof(
  cases: Parameters<typeof makeMe.aCiProofEvidence.withCasesIn>[1],
  text: string,
) {
  await showEvidence(
    makeMe.aCiProofEvidence.withCasesIn(path, cases).please(),
    text,
  );
}

async function showEvidence(
  held: ReturnType<typeof makeMe.aCiProofEvidence.please>,
  text: string,
) {
  const proof = proofOfJudgedRun([
    makeMe.aCiProofEntry.at("e2e").holding(held).please(),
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

test("opening a feature's Proof from Intent lists each scenario with its outcome and runtime beside the file's row", async () => {
  const feature = [
    "Feature: Sign in",
    "",
    "  Scenario: Known user signs in",
    "    Given a known user",
    "    Then they are signed in",
    "",
    "  Scenario: Unknown user is refused",
    "    Then they are refused",
  ].join("\n");
  await mountJudgedRunProof({
    entries: [
      makeMe.aCiProofEntry
        .at("e2e")
        .holding(
          makeMe.aCiProofEvidence
            .withCasesIn(path, [
              { line: 3, passed: 1, durationMs: 2100 },
              { line: 7, passed: 0, failed: 1, durationMs: 9400 },
            ])
            .please(),
        )
        .please(),
    ],
    intent: intentReadsPublishing(
      makeMe.anIntentLocationsAnswer
        .locating(
          makeMe.anIntentLocation
            .at("e2e")
            .ofKind("gherkin")
            .selecting(path)
            .please(),
        )
        .please(),
      { [path]: feature },
    ),
  });

  await openSummary("e2e");
  await openScopeChild("a.feature");
  const proof = await openFileProof();
  await expectProofTableRows(
    proof.getByRole("table", { name: `CI proof of ${path}`, exact: true }),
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

const signIn = [
  "Feature: Sign in",
  "",
  "  Background:",
  "    Given the sign-in page",
  "",
  "  Scenario: Known user signs in",
  "    Then they are signed in",
  "",
  "  @wip",
  "  Scenario: Unknown user is refused",
  "    Then they are refused",
].join("\n");

test("a scenario the CI result holds no case for is listed as not reported, never as passed", async () => {
  await showProof([{ line: 6, passed: 1, durationMs: 2100 }], signIn);

  await expectProofTableRows(scenarios(path), headings, [
    ["Scenario: Known user signs in", "1 passed test case", "2.1 s"],
    [
      "Scenario: Unknown user is refused",
      "Not reported by this CI result",
      "Not reported by this CI result",
    ],
  ]);
});

test("a case line outside every scenario is counted in none and named once", async () => {
  await showProof(
    [
      { line: 4, passed: 0, failed: 1, durationMs: 500 },
      { line: 7, passed: 1, durationMs: 2100 },
    ],
    signIn,
  );

  await expectProofTableRows(scenarios(path), headings, [
    ["Scenario: Known user signs in", "1 passed test case", "2.1 s"],
    [
      "Scenario: Unknown user is refused",
      "Not reported by this CI result",
      "Not reported by this CI result",
    ],
  ]);
  await expect
    .element(
      page.getByText(
        `This CI result reports a case at line 4 of ${path}, outside every scenario.`,
        { exact: true },
      ),
    )
    .toBeVisible();
});

test("a CI result without the file's case breakdown keeps the file's row and says the scenario breakdown is unavailable", async () => {
  await showEvidence(
    makeMe.aCiProofEvidence
      .withFile(path, { passed: 2, durationMs: 3200 })
      .please(),
    signIn,
  );

  await expectProofTableRows(
    page.getByRole("table", { name: `CI proof of ${path}`, exact: true }),
    ["Scope", ...headings.slice(1)],
    [[path, "2 passed test cases", "3.2 s"]],
  );
  await expect
    .element(
      page.getByText("Scenario breakdown is unavailable for this CI result.", {
        exact: true,
      }),
    )
    .toBeVisible();
  await expect.element(scenarios(path)).not.toBeInTheDocument();
});
