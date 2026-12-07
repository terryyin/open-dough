import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  backendGroup,
  e2eGroup,
} from "../../../dashboard/test-support/support/browserTestGroups.mjs";
import { browserGroupConfigs } from "./browserGroupConfigs.mjs";
import {
  browserWorkflow,
  distributionGroups,
  jobs,
  root,
  steps,
  workflow,
} from "./ci-proof-action-fixtures.mjs";

test("Distribution CI runs without Chromium cache or setup", () => {
  for (const { job } of distributionGroups) {
    const distribution = jobs(workflow).get(job).join("\n");
    assert.doesNotMatch(distribution, /chromium|playwright|steps\.browser/i);
  }
});

test("backend CI skips Chromium and E2E CI runs the Playwright runner checks once", () => {
  const backend = jobs(workflow).get(backendGroup.job).join("\n");
  const e2e = browserGroupConfigs.find(({ job }) => job === e2eGroup.job);
  assert.doesNotMatch(
    backend,
    /browser-test-group\.yml|chromium|playwright|steps\.browser|test:e2e:runner/i,
  );
  assert.notEqual(e2e?.inputs.chromium, "false");
  assert.equal(
    e2e?.inputs["runner-checks-command"],
    e2eGroup.runnerChecksCommand,
  );
  const { scripts } = JSON.parse(
    readFileSync(new URL("package.json", root), "utf8"),
  );
  assert.equal(typeof scripts[e2eGroup.runnerChecksCommand], "string");

  const shard = steps(jobs(browserWorkflow).get("shard"));
  for (const action of ["cache-chromium", "install-chromium"]) {
    const setup = shard.find((step) =>
      step.includes(`uses: ./.github/actions/${action}\n`),
    );
    assert.match(setup ?? "", /if: \$\{\{ inputs\.chromium &&/, action);
  }
  const suite = shard.find((step) => step.includes("id: suite"));
  assert.match(
    suite ?? "",
    /\(!inputs\.chromium \|\| steps\.browser\.outcome == 'success'\)/,
  );
  const checks = shard.filter((step) =>
    step.includes("inputs.runner-checks-command"),
  );
  assert.equal(checks.length, 1);
  assert.match(checks[0], /matrix\.shard == 1/);
  assert.match(checks[0], /SETTINGS: \$\{\{ inputs\.settings \}\}/);
  assert.match(
    checks[0],
    /run: exec env -u "\$\{SETTINGS\}_DEADLINE_MS" npm run "\$\{COMMAND\}"/,
  );
});
