// A Gherkin file's scenarios in its Proof tab (`./IntentFileProofView.tsx`):
// one row for each scenario of its source (`./gherkinScenarioCases.ts`),
// named as its source writes it, with its own counts and test execution time
// worded like the file's row, or "Not reported by this CI result" when its
// block holds no case. Case lines outside every scenario are named once below
// the table, so the rows never claim more than the file's figures. A shown
// CI result that did not break the file down by case says the breakdown is
// unavailable. It takes the file's units and source text as they are, so it
// renders without a page.
import { CiProofTable } from "./CiProofTable.tsx";
import type { CiProofCase, CiProofEvidence } from "./ciProof.ts";
import { ciScopeCellsOf, ciUnavailableCellsOf } from "./ciProofWording.ts";
import { joinedAnd } from "./ciProofTiming.ts";
import { summedFigures } from "./ciScopeProof.ts";
import { scenarioCasesOf } from "./gherkinScenarioCases.ts";
import { pathLanguage } from "./sourceHighlight.ts";

const notReported = "Not reported by this CI result";

// The cases of PATH in the first unit of EVIDENCE that broke it down by
// case, with that unit; undefined when no unit did.
function scenarioCasesAt(
  evidence: readonly CiProofEvidence[],
  path: string,
):
  | { readonly evidence: CiProofEvidence; cases: readonly CiProofCase[] }
  | undefined {
  for (const unit of evidence) {
    const cases = unit.files?.find((file) => file.path === path)?.cases;
    if (cases !== undefined) return { evidence: unit, cases };
  }
  return undefined;
}

// "line 4" or "lines 1, 2 and 4".
const linesOf = (cases: readonly CiProofCase[]): string =>
  `${cases.length === 1 ? "line" : "lines"} ${joinedAnd(cases.map((one) => String(one.line)))}`;

export function IntentScenarioProof({
  path,
  units,
  text,
}: {
  readonly path: string;
  // The units of results the file was counted in, in shown order.
  readonly units: readonly CiProofEvidence[];
  readonly text: string | undefined;
}) {
  if (pathLanguage(path) !== "gherkin") return null;
  const shown = scenarioCasesAt(units, path);
  if (shown === undefined) {
    return (
      <p className="intent-summary-evidence-absent">
        Scenario breakdown is unavailable for this CI result.
      </p>
    );
  }
  if (text === undefined) return null;
  const { scenarios, unplaced } = scenarioCasesOf(text, shown.cases);
  const rows = scenarios.map((scenario) => ({
    key: String(scenario.line),
    scope: scenario.title,
    name: scenario.title,
    cells:
      scenario.cases.length === 0
        ? ciUnavailableCellsOf(notReported)
        : ciScopeCellsOf(
            shown.evidence,
            summedFigures(scenario.cases, scenario.cases.length),
          ),
  }));
  return (
    <>
      <CiProofTable
        label={`CI proof of scenarios in ${path}`}
        scopeHeader="Scenario"
        rows={rows}
      />
      {unplaced.length > 0 && (
        <p className="intent-summary-evidence-absent">
          This CI result reports {unplaced.length === 1 ? "a case" : "cases"} at{" "}
          {linesOf(unplaced)} of <code>{path}</code>, outside every scenario.
        </p>
      )}
    </>
  );
}
