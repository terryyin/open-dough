// The real startup command takes queued work requesting a section of its
// declared plan linking that plan. Which plan a start selects, and which it
// refuses, is proved at the source reader (execution-source.test.mjs).
import assert from "node:assert/strict";
import { test } from "node:test";
import { queuedReadyRepository } from "../../support/queued-repository.mjs";
import { materializeRepository } from "../../support/repository-fixture.mjs";
import { listed } from "./workspace-publication-admission-fixtures.mjs";
import {
  identityA,
  startCliResult,
} from "./workspace-publication-fixtures.mjs";

test("queued work requesting a section of its declared plan is taken linking that plan", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const { receipt } = await startCliResult(trunk, "trunk", [
    "--plan",
    "slice-plans/A/PLAN.md#ordered-slices",
  ]);
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  const entry = (await listed(trunk, receipt.publishedSha)).find(
    (item) => item.identity === identityA,
  );
  assert.deepEqual(
    [entry.list, entry.plan?.target],
    ["Taken", "slice-plans/A/PLAN.md"],
  );
});
