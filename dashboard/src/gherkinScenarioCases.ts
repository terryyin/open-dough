// The scenarios of a Gherkin feature source and the CI proof cases each
// holds (`CiProofCase`, named by file and line only). A scenario's block runs
// from its `Scenario`, `Scenario Outline` (or `Scenario Template`) or
// `Example` keyword line to the next such line, a `Rule` line or the end of
// the source; each case line belongs to the block containing it, so an
// outline's example rows count once, under the outline. A case line in no
// block is unplaced: counted in no scenario.
import type { CiProofCase } from "./ciProof.ts";

export type GherkinScenario = {
  // The 1-based line of its keyword.
  readonly line: number;
  // Its keyword and name as written: "Scenario: Sign in".
  readonly title: string;
};

export type ScenarioCases = GherkinScenario & {
  readonly cases: readonly CiProofCase[];
};

const scenarioLine =
  /^\s*(Scenario Outline|Scenario Template|Scenario|Example)\s*:\s*(.*?)\s*$/;
const ruleLine = /^\s*Rule\s*:/;

type Block = { readonly scenario: GherkinScenario | undefined };

// Each line's block, in source order: a scenario, or none before the first
// scenario and after a `Rule` line.
function blocksOf(text: string): readonly Block[] {
  let current: Block = { scenario: undefined };
  return text.split("\n").map((source, at) => {
    const scenario = scenarioLine.exec(source);
    if (scenario !== null) {
      const [, keyword = "", name = ""] = scenario;
      current = {
        scenario: { line: at + 1, title: `${keyword}: ${name}` },
      };
    } else if (ruleLine.test(source)) {
      current = { scenario: undefined };
    }
    return current;
  });
}

// TEXT's scenarios in source order, each with the CASES its block contains,
// and the cases no block contains.
export function scenarioCasesOf(
  text: string,
  cases: readonly CiProofCase[],
): {
  readonly scenarios: readonly ScenarioCases[];
  readonly unplaced: readonly CiProofCase[];
} {
  const blocks = blocksOf(text);
  const held = new Map<GherkinScenario, CiProofCase[]>();
  const unplaced: CiProofCase[] = [];
  for (const { scenario } of blocks)
    if (scenario !== undefined && !held.has(scenario)) held.set(scenario, []);
  for (const one of cases) {
    const scenario = blocks[one.line - 1]?.scenario;
    if (scenario === undefined) unplaced.push(one);
    else held.get(scenario)?.push(one);
  }
  return {
    scenarios: [...held].map(([scenario, inside]) => ({
      ...scenario,
      cases: inside,
    })),
    unplaced,
  };
}
