// A Gherkin file's scenarios in its Proof tab (`./IntentFileProofView.tsx`):
// one row for each scenario a case of the shown CI result belongs to
// (`./gherkinScenarioCases.ts`), named as its source writes it, with its own
// counts and test execution time worded like the file's row. It takes the
// file's cases and source text as they are, so it renders without a page.
import { CiProofTable } from "./CiProofTable.tsx";
import type { CiProofCase, CiProofEvidence } from "./ciProof.ts";
import { ciScopeCellsOf } from "./ciProofWording.ts";
import { summedFigures } from "./ciScopeProof.ts";
import { scenarioCasesOf } from "./gherkinScenarioCases.ts";
import { pathLanguage } from "./sourceHighlight.ts";

// The cases of PATH in the first unit of EVIDENCE that broke it down by
// case, with that unit; undefined when PATH is not a Gherkin source or no
// unit did.
export function scenarioCasesAt(
  evidence: readonly CiProofEvidence[],
  path: string,
):
  | { readonly evidence: CiProofEvidence; cases: readonly CiProofCase[] }
  | undefined {
  if (pathLanguage(path) !== "gherkin") return undefined;
  for (const unit of evidence) {
    const cases = unit.files?.find((file) => file.path === path)?.cases;
    if (cases !== undefined) return { evidence: unit, cases };
  }
  return undefined;
}

export function IntentScenarioProof({
  path,
  evidence,
  cases,
  text,
}: {
  readonly path: string;
  // The unit of results the cases were counted in.
  readonly evidence: CiProofEvidence;
  readonly cases: readonly CiProofCase[];
  readonly text: string;
}) {
  const rows = scenarioCasesOf(text, cases)
    .filter((scenario) => scenario.cases.length > 0)
    .map((scenario) => ({
      key: String(scenario.line),
      scope: scenario.title,
      name: scenario.title,
      cells: ciScopeCellsOf(
        evidence,
        summedFigures(scenario.cases, scenario.cases.length),
      ),
    }));
  return (
    <CiProofTable
      label={`CI proof of scenarios in ${path}`}
      scopeHeader="Scenario"
      rows={rows}
    />
  );
}
