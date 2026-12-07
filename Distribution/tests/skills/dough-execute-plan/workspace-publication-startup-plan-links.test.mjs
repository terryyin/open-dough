// The real startup command takes queued work requesting a section of its
// declared plan linking that plan. Which plan a start selects, and which it
// refuses, is proved at the source reader (execution-source.test.mjs).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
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

const decidedPlan = (decision) =>
  `# A plan\n\n## Current decisions\n\n- ${decision}\n\n## Ordered slices\n\nExecute the selected startup story.\n`;
const originHeads = (trunk) =>
  execFileSync("git", ["ls-remote", "--heads", trunk.origin], {
    encoding: "utf8",
  });

test("a start contradicting its published plan's decided mode publishes nothing", async (t) => {
  const trunk = await materializeRepository(
    queuedReadyRepository({
      files: {
        ".planning/slice-plans/A/PLAN.md": decidedPlan(
          "Execute in Trunk Mode (`--trunk`): slice 2 observes trunk.",
        ),
      },
    }).please(),
  );
  t.after(trunk.cleanup);
  // A dirty local copy deciding otherwise does not decide the mode.
  writeFileSync(
    join(trunk.integration, ".planning/slice-plans/A/PLAN.md"),
    decidedPlan("This plan uses Story Branch Mode."),
  );
  const before = originHeads(trunk);
  const { receipt, code } = await startCliResult(trunk, "story-branch");
  assert.notEqual(code, 0);
  assert.deepEqual(
    [receipt.status, receipt.decidedMode, receipt.requestedMode],
    ["source-refused", "trunk", "story-branch"],
    JSON.stringify(receipt),
  );
  assert.match(receipt.error, /start in trunk mode, or revise and publish/);
  assert.equal(originHeads(trunk), before);
});

test("a start in its published plan's decided mode is taken in that mode", async (t) => {
  const trunk = await materializeRepository(
    queuedReadyRepository({
      files: {
        ".planning/slice-plans/A/PLAN.md": decidedPlan(
          "This plan uses Trunk Mode (`--trunk`).",
        ),
      },
    }).please(),
  );
  t.after(trunk.cleanup);
  const { receipt } = await startCliResult(trunk, "trunk");
  assert.equal(receipt.status, "published", JSON.stringify(receipt));
  assert.deepEqual(
    originHeads(trunk)
      .trim()
      .split("\n")
      .map((line) => line.split("\t")[1]),
    ["refs/heads/main"],
  );
});
