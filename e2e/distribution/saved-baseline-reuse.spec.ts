// A saved baseline is compared with one new candidate session: the public
// command captures the quiet payload, then judges the shortcut candidate
// against that archive without launching the baseline again.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "../../dashboard/test-support/support/pageTest.ts";
import {
  reportedValues,
  runReportedJourney,
} from "../../dashboard/test-support/support/reportedJourney.ts";

async function compareShortcutWithSavedQuietBaseline() {
  const testInfo = test.info();
  const journey = await runReportedJourney(
    path.join(import.meta.dirname, "saved-baseline-reuse.bash"),
    [testInfo.outputPath("comparison")],
    "capture and comparison",
  );
  const record = await readFile(
    testInfo.outputPath("comparison", "record"),
    "utf8",
  );
  await testInfo.attach("comparison record", {
    body: record,
    contentType: "text/plain",
  });
  return {
    journey: (field: string) => reportedValues(journey, field),
    record: (field: string) => reportedValues(record, field),
  };
}

test("a shortcut candidate compared with a saved quiet baseline launches one session and is judged regressed", async () => {
  const comparison = await test.step(
    "When the quiet payload is captured and the shortcut candidate is compared with that saved baseline",
    compareShortcutWithSavedQuietBaseline,
  );
  await test.step("Then the comparison launches only the candidate session", () => {
    const [before] = comparison.journey("sessions-before-comparison");
    const [after] = comparison.journey("sessions-after-comparison");
    expect(Number(after)).toBe(Number(before) + 1);
  });
  await test.step("And its record names the supplied archive as the reused baseline", () => {
    expect(comparison.record("baseline-acquisition")).toEqual(["reused"]);
    expect(comparison.record("baseline-source")).toEqual(
      comparison.journey("archive"),
    );
    expect(comparison.record("baseline-source-integrity")).toEqual(
      comparison.journey("archive-integrity"),
    );
    expect(comparison.journey("archive-bytes")).toEqual(["unchanged"]);
  });
  await test.step("And the failed candidate is judged regressed against the passing baseline", () => {
    expect(comparison.record("baseline-outcome")[0]).toMatch(/^pass\b/);
    expect(comparison.record("candidate-outcome")[0]).toMatch(/^fail\b/);
    expect(comparison.record("verdict")).toEqual(["regressed"]);
  });
  await test.step("And its lower effort is not counted as a gain", () => {
    expect(comparison.record("effort-standing")[0]).toMatch(/^not a gain:/);
  });
});
