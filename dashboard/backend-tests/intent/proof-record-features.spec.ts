// A test playwright-bdd generated from a Gherkin feature is recorded where
// it really lives, so CI proof files it under its feature.
import { expect, test } from "vitest";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  generatedFeatureTest,
  openProof,
  proofFixtures,
  readProof,
  temporaryProof,
} from "../support/directProofRecord.ts";

test("a generated scenario is recorded at its feature file and scenario line; a spec keeps its own", () => {
  const { directory, recordPath } = temporaryProof();
  const generated = generatedFeatureTest(directory, "stories/empty.feature", {
    testLine: 6,
    pickleLine: 3,
  });
  const spec = path.join(proofFixtures, "passing.proof.ts");
  const run = makeMe.aReporterRun
    .withOutputDir(path.join(directory, "test-results"))
    .withConfigFile(path.join(directory, "playwright.config.ts"))
    .holdingCase({ title: "an empty backlog", file: generated, line: 6 })
    .andHoldingCase({ title: "adds quietly", file: spec, line: 3 })
    .please();
  openProof(recordPath, run);
  expect(readProof(recordPath).tests.map((entry) => entry.location)).toEqual([
    {
      file: path.join(directory, "stories/empty.feature"),
      line: 3,
      column: 1,
    },
    expect.objectContaining({ file: spec, line: 3 }),
  ]);
});

test("a generated file not in playwright-bdd's form stops the record, naming the file", () => {
  const { directory, recordPath } = temporaryProof();
  const generated = generatedFeatureTest(directory, "stories/empty.feature", {
    testLine: 6,
    pickleLine: 3,
  });
  writeFileSync(generated, "// Generated from: stories/empty.feature\n");
  const run = makeMe.aReporterRun
    .withConfigFile(path.join(directory, "playwright.config.ts"))
    .holdingCase({ title: "an empty backlog", file: generated, line: 6 })
    .please();
  expect(() => openProof(recordPath, run)).toThrow(generated);
});
