// QuietReporter names a failed test generated from a Gherkin feature where it
// really lives, as the proof record does.
import { expect, test } from "vitest";
import path from "node:path";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import QuietReporter from "../../test-support/support/quietReporter.ts";
import { shown } from "../../test-support/support/quietReporterFormat.ts";
import {
  beginReporter,
  collectingStream,
  generatedFeatureTest,
  onlyCase,
  temporaryProof,
} from "../support/directProofRecord.ts";

test("a failed generated scenario is named once, at its feature file and scenario line", () => {
  const { directory, outputDir } = temporaryProof("quiet-reporter-");
  const generated = generatedFeatureTest(directory, "stories/empty.feature", {
    testLine: 6,
    pickleLine: 3,
  });
  const run = makeMe.aReporterRun
    .withOutputDir(outputDir)
    .withConfigFile(path.join(directory, "playwright.config.ts"))
    .holdingCase({
      title: "an empty backlog",
      file: generated,
      line: 6,
      outcome: "unexpected",
    })
    .please();
  const stdout = collectingStream();
  const reporter = new QuietReporter(
    {},
    { stdout, stderr: collectingStream() },
  );
  beginReporter(reporter, run);
  reporter.onTestEnd(
    onlyCase(run.cases),
    makeMe.aReporterResult.withStatus("failed").please(),
  );
  const feature = shown(path.join(directory, "stories/empty.feature"));
  expect(stdout.text()).toContain(`FAIL: ${feature}:3 › an empty backlog (`);
});
