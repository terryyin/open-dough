import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import {
  fixture,
  gateRef,
  git,
  launch,
  succeeded,
  until,
} from "../../../Distribution/tests/support/local-test-suite-fixtures.mjs";
import { repositoryAtAdmissionGate } from "../../../Distribution/tests/support/local-test-suite-gates.mjs";
import { needleSpec } from "../../../Distribution/tests/support/local-test-suite-checkout.mjs";
import { repoRoot } from "../../test-support/support/repositoryRoot.ts";

// Load the real config in the fixture checkout. Replace its workload and
// record worker options from Playwright's global setup without opening a page.
function installE2eProbe(project: string) {
  copyFileSync(
    path.join(repoRoot, "package.json"),
    path.join(project, "package.json"),
  );
  mkdirSync(path.join(project, "e2e"));
  copyFileSync(
    path.join(repoRoot, "e2e/playwright.config.ts"),
    path.join(project, "e2e/playwright.config.mts"),
  );
  const dashboard = path.join(project, "dashboard");
  const lifecycle = "dashboard/test-support/support";
  for (const module of [
    "processGroup.ts",
    "runArtifacts.ts",
    "runLifecycle.ts",
    "runProcesses.ts",
  ]) {
    const source = path.join(lifecycle, module);
    copyFileSync(path.join(repoRoot, source), path.join(project, source));
  }
  mkdirSync(path.join(dashboard, "tests"));
  writeFileSync(
    path.join(dashboard, "controlled-e2e.config.mts"),
    `import config from '../e2e/playwright.config.mts';
export default { ...config, projects: [{ name: 'controlled' }], testMatch: /probe[.]spec[.]mts$/,
  reporter: 'line', use: {}, globalSetup: './controlled-setup.mjs' };
`,
  );
  writeFileSync(
    path.join(dashboard, "controlled-setup.mjs"),
    `import {existsSync, writeFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {ownDashboardRun} from './test-support/support/runLifecycle.ts';
import {identifyRun} from './test-support/support/runProcesses.ts';
export default async (resolved) => {
  const observation = process.env.OBSERVE;
  writeFileSync(observation + '/workers', String(resolved.workers));
  const teardown = await ownDashboardRun(identifyRun(), new Map());
  return async () => {
    await teardown();
    if (process.env.OBSERVE_LIVE_RELEASE !== '1') return;
    writeFileSync(observation + '/teardown-complete', '');
    while (!existsSync(observation + '/finish-teardown')) await delay(20);
  };
};
`,
  );
  writeFileSync(
    path.join(dashboard, "tests/probe.spec.mts"),
    needleSpec("@playwright/test"),
  );
}

// The owner stays live across four real Playwright CLI invocations.
test("the full E2E config holds Distribution admission until teardown while focused and listing runs stay independent", async () => {
  const t = { after: onTestFinished };
  const { project, linked, observe } = await fixture(t);
  installE2eProbe(project);
  installE2eProbe(linked);
  const e2e = (
    checkout: string,
    observation: string,
    args: string[] = [],
    env: Record<string, string> = {},
  ) =>
    launch(
      t,
      checkout,
      [
        path.join(repoRoot, "node_modules/playwright/cli.js"),
        "test",
        "--config",
        "dashboard/controlled-e2e.config.mts",
        ...args,
      ],
      { OBSERVE: observation, ...env },
    );
  const e2eObservation = observe("owner");
  const distributionObservation = observe("distribution");
  const finishTeardown = () => {
    writeFileSync(path.join(e2eObservation, "finish-teardown"), "");
  };
  onTestFinished(finishTeardown);
  const owner = e2e(linked, e2eObservation, [], {
    OBSERVE_LIVE_RELEASE: "1",
  });
  const ownerExited = () =>
    owner.child.exitCode !== null || owner.child.signalCode !== null;
  await until(
    "full E2E probe started",
    () => existsSync(path.join(e2eObservation, "start")) || ownerExited(),
  );
  expect(existsSync(path.join(e2eObservation, "start")), owner.output()).toBe(
    true,
  );

  const admission = git(project, "rev-parse", gateRef);
  expect(git(project, "cat-file", "blob", admission)).toContain(
    `"pid":${String(owner.child.pid)},`,
  );
  const waiter = repositoryAtAdmissionGate(t, project, distributionObservation);
  expect(await waiter.gate).toBe(admission);

  const focused = observe("focused");
  writeFileSync(path.join(focused, "release"), "");
  await succeeded(e2e(project, focused, ["-g", "needle"]));
  expect(existsSync(path.join(focused, "start"))).toBe(true);

  const listing = observe("listing");
  const listed = e2e(project, listing, ["--list"]);
  await succeeded(listed);
  expect(listed.output()).toContain("Total: 1 test");
  expect(existsSync(path.join(listing, "workers"))).toBe(false);

  const override = observe("override");
  writeFileSync(path.join(override, "release"), "");
  await succeeded(e2e(project, override, ["--workers=3", "--grep=needle"]));
  expect(readFileSync(path.join(override, "workers"), "utf8")).toBe("3");

  const ci = observe("ci");
  writeFileSync(path.join(ci, "release"), "");
  await succeeded(e2e(project, ci, [], { CI: "true" }));
  expect(readFileSync(path.join(ci, "workers"), "utf8")).toBe(
    String(availableParallelism()),
  );
  expect(git(project, "rev-parse", gateRef)).toBe(admission);
  expect(existsSync(path.join(distributionObservation, "start-0"))).toBe(false);

  writeFileSync(path.join(e2eObservation, "release"), "");
  const teardownComplete = path.join(e2eObservation, "teardown-complete");
  const distributionStarted = path.join(distributionObservation, "start-0");
  await until(
    "E2E lifecycle teardown returned",
    () => existsSync(teardownComplete) || ownerExited(),
  );
  expect(existsSync(teardownComplete), owner.output()).toBe(true);
  expect(ownerExited()).toBe(false);
  const currentAdmission = spawnSync(
    "git",
    ["-C", project, "rev-parse", "--verify", "--quiet", gateRef],
    { encoding: "utf8" },
  );
  expect([0, 1]).toContain(currentAdmission.status);
  expect(currentAdmission.stdout.trim()).not.toBe(admission);
  await until(
    "Distribution entered while the E2E owner was still alive",
    () =>
      existsSync(distributionStarted) ||
      waiter.child.exitCode !== null ||
      waiter.child.signalCode !== null ||
      ownerExited(),
  );
  expect(existsSync(distributionStarted), waiter.output()).toBe(true);
  expect(ownerExited()).toBe(false);
  finishTeardown();
  writeFileSync(path.join(distributionObservation, "release"), "");
  await succeeded(owner);
  await succeeded(waiter);
  expect(
    spawnSync("git", [
      "-C",
      project,
      "rev-parse",
      "--verify",
      "--quiet",
      gateRef,
    ]).status,
  ).toBe(1);
}, 30_000);
