// Each runner owning one group (E2E Test's e2e/playwright.config.ts, Dashboard
// Backend Test's scripts/test-backend.mjs) takes the repository admission when
// unfiltered, and only then: focused runs and listing stay independent, as
// does an E2E run with its own CI split.
import assert from "node:assert/strict";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  backendGroup,
  e2eGroup,
} from "../../../dashboard/test-support/support/browserTestGroups.mjs";
import { fullGroupSuite } from "../../../dashboard/test-support/support/fullSuiteSelection.mjs";
import { groupRunSettings } from "../../../dashboard/test-support/support/runnerSettings.mjs";
import {
  backend,
  e2e,
  fixture,
  repository,
  succeeded,
  until,
} from "./local-test-suite-fixtures.mjs";

const runners = [
  {
    name: "E2E Test",
    run: e2e,
  },
  {
    name: "Dashboard Backend Test",
    run: backend,
  },
];

for (const runner of runners) {
  test(`an unfiltered ${runner.name} run holds repository admission while its focused and listing runs stay independent`, async (t) => {
    const { project, linked, observe } = await fixture(t);
    const first = observe("focused-runner"),
      second = observe("repository");
    const owner = runner.run(t, linked, first);
    await until(
      `${runner.name} started`,
      () =>
        existsSync(path.join(first, "start")) || owner.child.exitCode !== null,
    );
    assert.ok(existsSync(path.join(first, "start")), owner.output());
    const waiter = repository(t, project, second);
    const focus = observe("focus");
    writeFileSync(path.join(focus, "release"), "");
    await succeeded(runner.run(t, project, focus, ["-g", "needle"]));
    assert.ok(!existsSync(path.join(second, "start-0")));
    await succeeded(runner.run(t, project, observe("list"), ["--list"]));
    writeFileSync(path.join(first, "release"), "");
    await succeeded(owner);
    await until(`repository entered after ${runner.name}`, () =>
      existsSync(path.join(second, "start-0")),
    );
    writeFileSync(path.join(second, "release"), "");
    await succeeded(waiter);
  });
}

test("only the E2E run's own split makes an unfiltered run focused", () => {
  const e2eSplit = { OPEN_DOUGH_E2E_SPLIT: "1/6" };
  const backendSplit = { OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT: "1/3" };
  const isFullRun = (group, env) =>
    fullGroupSuite(["test"], env, groupRunSettings(group, env).names.split);
  assert.equal(isFullRun(e2eGroup, e2eSplit), false);
  assert.equal(isFullRun(e2eGroup, backendSplit), true);
  assert.equal(isFullRun(backendGroup, { ...backendSplit, ...e2eSplit }), true);
});
