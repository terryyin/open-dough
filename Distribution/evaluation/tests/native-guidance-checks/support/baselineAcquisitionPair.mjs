// @ts-check
// A private pair on disk for the baseline acquisition operations: the saved
// baseline captured under an earlier assessor, the current checkout whose
// assessor judges it, and the work directory holding the pair's current
// input manifest.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { makeMe } from "../../../../tests/support/makeMe.mjs";

const caseDirectory =
  "Distribution/evaluation/cases/guidance-checks/baseline-case";
const assessInput = `${caseDirectory}/assess.bash`;
export const savedAssessorHash = "d".repeat(64);
export const basis = `input-hash: ${"b".repeat(64)} Distribution/src/rule.md\ninput-hash: ${"e".repeat(64)} ${assessInput}\n`;

/**
 * @param {import("node:test").TestContext} t
 * @param {string} assessor The current checkout's `assess.bash`.
 * @param {import("../../../../tests/support/nativeComparisonBaselineTestData.mjs").NativeComparisonBaselineBuilder} [capture]
 */
export function baselineAcquisitionPair(
  t,
  assessor,
  capture = makeMe.aNativeComparisonBaseline,
) {
  const directory = mkdtempSync(join(tmpdir(), "baseline-acquisition-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  /** @param {string} name @param {string} text */
  const write = (name, text) => {
    const path = join(directory, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    return path;
  };
  const archive = capture.withInput(assessInput, savedAssessorHash).please();
  const file = write("baseline.json", JSON.stringify(archive));
  write(`source/${assessInput}`, assessor);
  write(`source/${caseDirectory}/case.bash`, "\n");
  write("source/Distribution/evaluation/src/native-observation.sh", "\n");
  write("work/basis", basis);
  const destination = join(directory, "results/pair");
  mkdirSync(destination, { recursive: true });
  /** @type {import("../../../src/native-comparison-baseline-prepare.mjs").BaselineAcquisitionRequest} */
  const request = {
    work: join(directory, "work"),
    destination,
    source: join(directory, "source"),
    file,
    caseName: "baseline-case",
    revision: "a".repeat(40),
    model: "gpt-model",
    effort: "high",
    version: "codex-cli 1.0.0",
    route: "local",
    machine: "machine-1",
    requireUsage: false,
    fresh: false,
    executable: "/usr/local/bin/codex",
  };
  return { archive, file, request, write, results: join(directory, "results") };
}
