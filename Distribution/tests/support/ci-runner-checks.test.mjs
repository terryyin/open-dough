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
  jobs,
  root,
  steps,
} from "./ci-proof-action-fixtures.mjs";

test("backend CI skips Chromium and E2E CI runs the Playwright runner checks once", () => {
  const backend = browserGroupConfigs.find(
    ({ job }) => job === backendGroup.job,
  );
  const e2e = browserGroupConfigs.find(({ job }) => job === e2eGroup.job);
  assert.equal(backend?.inputs.chromium, "false");
  assert.equal(backend?.inputs["runner-checks-command"], undefined);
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
  for (const name of [
    "Cache Playwright Chromium",
    "Use a clean browser directory after cache failure",
    "Install Playwright Chromium",
  ]) {
    const setup = shard.find((step) => step.includes(`name: ${name}\n`));
    assert.match(setup ?? "", /if: \$\{\{ inputs\.chromium &&/, name);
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
