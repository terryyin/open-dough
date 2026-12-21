// What every worker and descendant of a group run inherits, whatever the
// caller's environment. Distribution/tests/test-runner/dashboard-cloud-host.sh
// runs this spec with every cloud host signal set.
import { expect, test } from "vitest";
import { cloudHostSignals } from "../../test-support/support/disposableTestMachine.mjs";

// Vite and other suite descendants may explicitly enable Node's compile
// cache. The group run (../../../scripts/dashboard-group-run.mjs and
// ../../test-support/support/runnerConfig.mjs) disables its writes before any worker starts, so every
// descendant inherits the disable and leaves another session's cache intact
// however it ends.
test("suite descendants inherit the compile-cache disable", () => {
  expect(process.env["NODE_DISABLE_COMPILE_CACHE"]).toBe("1");
});

test("suite descendants inherit no cloud host signal", () => {
  expect(cloudHostSignals.filter((name) => name in process.env)).toEqual([]);
});
