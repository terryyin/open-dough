// Where a test generated from a Gherkin feature (playwright-bdd, see
// ../../../e2e/playwright.config.ts) really lives: its `.feature` file and
// scenario line, which the proof record and the console name instead of the
// generated `.features-gen/…feature.spec.js`. playwright-bdd exports no reader
// for its generated files, so this reads them as its own reporter does: the
// first line `// Generated from: <feature uri>` (relative to where bddgen ran,
// the configuration's directory) and one JSON entry per scenario between the
// `bdd-data-start` and `bdd-data-end` markers, mapping `pwTestLine` to
// `pickleLine`. Any other location is returned unchanged; a generated file
// not in that form stops the caller, naming the file.
import type { FullConfig, Location } from "@playwright/test/reporter";
import { readFileSync } from "node:fs";
import path from "node:path";

type Generated = { feature: string; lines: Map<number, number> };

const generatedFrom = "// Generated from:";

function scenarioLine(file: string, entry: string): [number, number] {
  try {
    const { pwTestLine, pickleLine } = JSON.parse(
      entry.trim().replace(/,$/, ""),
    ) as { pwTestLine: number; pickleLine: number };
    return [pwTestLine, pickleLine];
  } catch (error) {
    throw new Error(`${file}: unreadable playwright-bdd scenario data`, {
      cause: error,
    });
  }
}

function readGenerated(file: string, base: string): Generated | undefined {
  if (!file.endsWith(".feature.spec.js")) return undefined;
  const lines = readFileSync(file, "utf8").split("\n");
  const header = lines[0] ?? "";
  const start = lines.findIndex((line) => line.endsWith("// bdd-data-start"));
  const end = lines.findIndex((line) => line.endsWith("// bdd-data-end"));
  if (!header.startsWith(generatedFrom) || start === -1 || end <= start) {
    throw new Error(
      `${file}: no playwright-bdd "${generatedFrom}" line or bdd-data markers`,
    );
  }
  return {
    feature: path.resolve(base, header.slice(generatedFrom.length).trim()),
    lines: new Map(
      lines.slice(start + 1, end).map((entry) => scenarioLine(file, entry)),
    ),
  };
}

export class FeatureLocations {
  private readonly files = new Map<string, Generated | undefined>();
  // bddgen runs in the configuration's directory.
  private readonly base: string;

  constructor(config: FullConfig) {
    this.base = config.configFile
      ? path.dirname(config.configFile)
      : config.rootDir;
  }

  of(location: Location): Location {
    let generated = this.files.get(location.file);
    if (!this.files.has(location.file)) {
      generated = readGenerated(location.file, this.base);
      this.files.set(location.file, generated);
    }
    const line = generated?.lines.get(location.line);
    return generated === undefined || line === undefined
      ? location
      : { file: generated.feature, line, column: 1 };
  }
}
