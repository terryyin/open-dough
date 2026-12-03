// One activated preview is enough to observe the real watcher's policy checks.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Browser } from "@playwright/test";
import { ciWorkflowPath } from "../../dashboard/server/productionQualification.mjs";
import { expect, test } from "../../dashboard/test-support/support/pageTest.ts";
import { localPublishedMainFixture } from "../../dashboard/test-support/support/publishedMainFixture.ts";
import {
  deploymentWork,
  expectStillServing,
  settledSkip,
  shownActivation,
  startProductionWatcher,
} from "../../dashboard/test-support/support/productionWatcher.ts";
import { configureWatcherApplication } from "../../dashboard/test-support/support/productionWatcherFixture.ts";
import { serialFileResources } from "../../dashboard/test-support/support/serialFileResources.ts";
import { observeWatcherOutput } from "../../dashboard/test-support/support/watcherEvents.ts";
import { firstActivationTimeout } from "./productionUpdateJourney.ts";

const pushExclusions =
  '    paths-ignore:\n      - ".planning/**"\n      - "docs/**"\n';
const title = "PUBLISHED POLICY";
const resources = serialFileResources();
let journey: Awaited<ReturnType<typeof activate>>;

test.describe.configure({ mode: "serial" });
test.afterAll(() => resources.release());

async function activate(browser: Browser) {
  const fixture = await resources.acquire(
    () => localPublishedMainFixture(true, "application"),
    (owned) => owned.cleanup(),
  );
  const workflow = path.join(fixture.development, ciWorkflowPath);
  const localPolicy = await readFile(workflow, "utf8");
  expect(localPolicy).toContain(`  push:\n${pushExclusions}`);
  const publishedPolicy = localPolicy.replace(
    pushExclusions,
    `${pushExclusions}      - "extra/**"\n      - ".github/**"\n`,
  );
  const baseline = await fixture.publish(
    { ...fixture.markerChanges(title), [ciWorkflowPath]: publishedPolicy },
    title,
  );
  const { env } = await configureWatcherApplication(fixture);
  await fixture.installDevelopment();
  const watcher = await resources.acquire(
    () => startProductionWatcher(fixture.development, env),
    (owned) => owned.stop(),
  );
  const page = await resources.acquire(
    () => browser.newPage(),
    (owned) => owned.close(),
  );
  const served = await shownActivation(watcher, baseline, page, title);
  return {
    baseline,
    fixture,
    localPolicy,
    page,
    publishedPolicy,
    served,
    watcher,
    workflow,
  };
}

const work = () => deploymentWork(journey.watcher, journey.fixture.home);
async function expectSameDeployment(before: Awaited<ReturnType<typeof work>>) {
  expect(await work()).toEqual(before);
  await expectStillServing(journey.served, journey.page, title);
}

test("npm watcher skips an excluded-only main range without install, build or restart", async ({
  browser,
  publishedApplicationSourceReady,
}) => {
  test.setTimeout(firstActivationTimeout);
  await test.step("Given a preview serving the published policy", async () => {
    await Promise.resolve(publishedApplicationSourceReady);
    journey = await activate(browser);
  });
  const before = await test.step("Given the initial deployment work", work);
  const commit =
    await test.step("When main advances through excluded documents", () =>
      journey.fixture.publish(
        { "docs/d.md": "# D\n", ".planning/d.md": "# D\n" },
        "Document D",
      ));
  await test.step("Then the watcher skips the commit under the published policy", async () => {
    await settledSkip(journey.watcher, commit);
    expect(await journey.fixture.pushedPaths(commit)).toBe(
      ".planning/d.md\ndocs/d.md",
    );
    expect(journey.watcher.output()).toContain(
      `Skipping production update ${commit}: every change since ${journey.baseline} is excluded by its CI push policy.`,
    );
  });
  await test.step("And the same preview continues serving", () =>
    expectSameDeployment(before));
});

test("npm watcher follows the published CI policy over a different local workflow", async () => {
  const before =
    await test.step("Given the local workflow would build the next change", async () => {
      await writeFile(journey.workflow, journey.localPolicy);
      return work();
    });
  const commit =
    await test.step("When main advances through an extra document", () =>
      journey.fixture.publish({ "extra/g.md": "# G\n" }, "Extra G"));
  await test.step("Then the watcher uses the published policy and skips the commit", async () => {
    await settledSkip(journey.watcher, commit);
    expect(await journey.fixture.pushedPaths(commit)).toBe("extra/g.md");
    expect(journey.watcher.output()).toContain(
      `Skipping production update ${commit}: every change since ${journey.baseline} is excluded by its CI push policy.`,
    );
  });
  await test.step("And the same preview continues serving", () =>
    expectSameDeployment(before));
});

test("npm watcher keeps its baseline through an unsupported published policy, reported on each check before any install", async () => {
  const before = await test.step("Given the current deployment work", work);
  const commit =
    await test.step("When main publishes an unsupported policy", () =>
      journey.fixture.publish(
        {
          [ciWorkflowPath]: journey.publishedPolicy.replace(
            "  push:\n",
            "  push:\n    # P\n",
          ),
          ...journey.fixture.markerChanges("MAIN P"),
        },
        "Unsupported policy P",
      ));
  await test.step("Then the watcher reports the unsupported policy on each check", async () => {
    const policyError = `Production update failed for ${commit}: ${ciWorkflowPath} at ${commit} has an unsupported CI push path policy.\nKeeping ${journey.baseline} at ${journey.served.url}; retrying on a later check.`;
    await observeWatcherOutput(journey.watcher, (output) =>
      output.split(policyError).length > 3 ? true : undefined,
    );
  });
  await test.step("And the same preview continues serving", () =>
    expectSameDeployment(before));
});
