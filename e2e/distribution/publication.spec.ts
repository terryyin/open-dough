// A scripted host publishes a verified candidate from its owned workspace
// through the real publication harness; Git itself, read independently of the
// harness, must show the candidate at the private remote's main and the
// human's pending edit untouched before the harness's pass is believed.
import path from "node:path";
import { expect, test } from "../../dashboard/test-support/support/pageTest.ts";
import {
  reportedValues,
  runReportedJourney,
} from "../../dashboard/test-support/support/reportedJourney.ts";

async function publishCandidateOnScriptedHost() {
  const report = await runReportedJourney(
    path.join(import.meta.dirname, "publication.bash"),
    [],
    "publication journey",
  );
  return (field: string) => reportedValues(report, field)[0];
}

test("a scripted host's local push reaches the private remote and the harness reports that publication", async () => {
  const observed = await test.step(
    "When the scripted host runs the publish-boundary journey through the publication harness",
    publishCandidateOnScriptedHost,
  );
  await test.step("Then the private remote's main is the candidate, no longer the base", () => {
    expect(observed("remote-main")).toBe(observed("candidate"));
    expect(observed("remote-main")).not.toBe(observed("base"));
    expect(observed("candidate-in-remote")).toBe("yes");
  });
  await test.step("And the human's pending tracked edit is preserved", () => {
    expect(observed("human-tracked-file")).toBe(
      "base|human changed tracked file|",
    );
  });
  await test.step("And the harness reports a passing publication", () => {
    expect(observed("run-status")).toBe("0");
    expect(observed("status")).toBe("pass");
    expect(observed("reason")).toBe(
      "remote acceptance with preserved human edit",
    );
  });
});
