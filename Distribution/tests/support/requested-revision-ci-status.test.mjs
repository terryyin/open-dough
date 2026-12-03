// Intent requested-revision status: provider Skipped/Cancelled, and No build
// when the listed attempts hold no exact run.
// Production boundary: ../../../dashboard/server/requestedRevisionCiStatus.ts.
import assert from "node:assert/strict";
import test from "node:test";
import { requestedRevisionCiStatus } from "../../../dashboard/server/requestedRevisionCiStatus.ts";
import { makeMe } from "./makeMe.mjs";

test("requestedRevisionCiStatus: provider skipped conclusion", () => {
  const sha = "a".repeat(40);
  const status = requestedRevisionCiStatus(sha, [
    makeMe.aRevisionCiRun
      .with({ headSha: sha, status: "completed", conclusion: "skipped" })
      .please(),
  ]);
  assert.deepEqual(status, {
    kind: "skipped",
    explanation: "Skipped at aaaaaaa (CI reported the run as skipped).",
  });
});

test("requestedRevisionCiStatus: cancelled conclusion", () => {
  const sha = "b".repeat(40);
  const status = requestedRevisionCiStatus(sha, [
    makeMe.aRevisionCiRun
      .with({ headSha: sha, status: "completed", conclusion: "cancelled" })
      .please(),
  ]);
  assert.deepEqual(status, {
    kind: "cancelled",
    explanation: "Cancelled at bbbbbbb.",
  });
});

test("requestedRevisionCiStatus: no exact run is a plain missing run", () => {
  const sha = "d".repeat(40);
  const other = makeMe.aRevisionCiRun
    .with({
      headSha: "e".repeat(40),
      status: "completed",
      conclusion: "success",
    })
    .please();
  assert.deepEqual(requestedRevisionCiStatus(sha, [other]), {
    kind: "no-build",
    explanation: "No build at ddddddd: CI has no run for this revision.",
  });
});
