// Vitest helpers for direct ProofRecord / QuietReporter hook cases.
import { onTestFinished } from "vitest";
import type { FullConfig, Suite, TestCase } from "@playwright/test/reporter";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { ProofRecord } from "../../test-support/support/proofRecord.ts";
import type { DashboardProofRecord } from "../../test-support/support/proofRecordTypes.ts";
import QuietReporter from "../../test-support/support/quietReporter.ts";
import { repoRoot } from "../../test-support/support/repositoryRoot.ts";

export const proofFixtures = path.join(
  repoRoot,
  "dashboard/test-support/fixtures/quiet-reporter",
);

export function temporaryProof(prefix = "dashboard-proof-record-"): {
  directory: string;
  recordPath: string;
  outputDir: string;
} {
  const directory = mkdtempSync(path.join(tmpdir(), prefix));
  onTestFinished(() => {
    rmSync(directory, { recursive: true, force: true });
  });
  return {
    directory,
    recordPath: path.join(directory, "proof-record.json"),
    outputDir: path.join(directory, "test-results"),
  };
}

export function readProof(file: string): DashboardProofRecord {
  return JSON.parse(readFileSync(file, "utf8")) as DashboardProofRecord;
}

export function onlyCase(cases: TestCase[]): TestCase {
  const [selected] = cases;
  if (selected === undefined) throw new Error("expected one selected case");
  return selected;
}

export function collectingStream(): {
  write: typeof process.stdout.write;
  text: () => string;
} {
  const chunks: string[] = [];
  return {
    write(chunk: unknown): boolean {
      chunks.push(
        typeof chunk === "string"
          ? chunk
          : Buffer.isBuffer(chunk)
            ? chunk.toString("utf8")
            : String(chunk),
      );
      return true;
    },
    text: () => chunks.join(""),
  };
}

// MakeMe's JSDoc FullConfig erases to FullConfig<any, any>; typed hooks want {}.
export function asFullConfig(config: unknown): FullConfig {
  return config as FullConfig;
}

export function beginReporter(
  reporter: QuietReporter,
  run: { config: unknown; suite: Suite },
): void {
  reporter.onBegin(asFullConfig(run.config), run.suite);
}

export function openProof(
  destination: string,
  run: { config: unknown; suite: Suite },
  diagnostic: (message: string) => void = () => {},
): ProofRecord {
  return new ProofRecord(
    destination,
    asFullConfig(run.config),
    run.suite,
    diagnostic,
  );
}

// A test file playwright-bdd generated under `directory` from `feature`
// (relative to `directory`), its scenario's test at `testLine` and its
// Gherkin scenario at `pickleLine`, in the shape bddgen writes.
export function generatedFeatureTest(
  directory: string,
  feature: string,
  { testLine, pickleLine }: { testLine: number; pickleLine: number },
): string {
  const file = path.join(directory, ".features-gen", `${feature}.spec.js`);
  mkdirSync(path.dirname(file), { recursive: true });
  const data = JSON.stringify({ pwTestLine: testLine, pickleLine, steps: [] });
  writeFileSync(
    file,
    [
      `// Generated from: ${feature}`,
      "const bddFileData = [ // bdd-data-start",
      `  ${data},`,
      "]; // bdd-data-end",
    ].join("\n"),
  );
  return file;
}
