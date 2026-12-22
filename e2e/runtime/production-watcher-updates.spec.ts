// One serial production chain proves replacement, durable start completion,
// shared machine records, published reads, cleanup and shutdown.
// Accepted cost: the real npm install, Vite build and preview behind its
// three activations (A, then B and C replacing in turn), which a prepared or
// prebuilt deployment would bypass, and the real fetch and npm ci that bring
// the commit SIGTERM ends to its build gate. Setup and waits around the
// activations stay open to improvement.
import { expect, test } from "../../dashboard/test-support/support/pageTest.ts";
import { once } from "node:events";
import path from "node:path";
import { readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  ownedProcess,
  stopProcess,
} from "../../dashboard/server/productionProcess.mjs";
import { processRunning } from "../../dashboard/test-support/support/processGroup.ts";
import {
  checkedAfterActivation,
  deploymentCheckout,
  expectProductionEnded,
  productionInspections,
  realDeploymentTimeout,
} from "../../dashboard/test-support/support/productionWatcher.ts";
import { productionDeployments } from "../../dashboard/test-support/support/machineRecordNames.ts";
import {
  builtCommitPrefixes,
  holdBuildPath,
  packageFreeChanges,
  waitForBuild,
} from "../../dashboard/test-support/support/productionBuildGate.ts";
import { writeSharedLaunchRecord } from "../../dashboard/test-support/support/sharedLaunchRecord.ts";
import {
  firstActivationTimeout,
  productionUpdateJourney,
  prefixesOf,
} from "./productionUpdateJourney.ts";
import { launchRequest } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { pageLeftOpen } from "../../dashboard/test-support/newerVersionPage.ts";
import { waitForWatcherOutput } from "../../dashboard/test-support/support/watcherEvents.ts";
import { launchStoreFile } from "../../dashboard/test-support/support/launchStore.ts";
import { ciWorkflowPath } from "../../dashboard/server/productionQualification.mjs";
import { serialFileResources } from "../../dashboard/test-support/support/serialFileResources.ts";
import { replaceWhileStartDrains } from "./productionHeldUpdate.ts";
import {
  cleanClose,
  previewServer,
  processRecord,
} from "./productionWatcherMachine.ts";
import { readCursorRunnerAddress } from "../../dashboard/server/hosts/cursor/runnerPaths.ts";

test.describe.configure({ mode: "serial" });
const heldDeployment = "123456789abc-live";
const resources = serialFileResources();
test.afterAll(() => resources.release());
const journey = productionUpdateJourney();
let startupEntries: string[];
let held: ReturnType<typeof ownedProcess>;

test("repeated checks of unchanged main stay quiet and keep the same preview and build, which reads the shared launch record beside development", async ({
  request,
}) => {
  // Prepares the chain, then awaits a real deployment.
  test.setTimeout(firstActivationTimeout);
  const state = await journey.activated(async (home) => {
    await test.step("Given two leftover deployments and one with a live user", async () => {
      const root = productionDeployments(home);
      makeMe
        .theWorkspace(root)
        .withDirectory("bbbbbbbbbbbb-interrupted")
        .withDirectory("cccccccccccc-leftover")
        .withDirectory(heldDeployment)
        .please();
      held = await resources.acquire(
        () =>
          ownedProcess("sleep", ["3600"], {
            cwd: path.join(root, heldDeployment),
          }),
        stopProcess,
      );
      await once(held.child, "spawn");
    });
  });
  const { fixture, watcher } = state;
  startupEntries =
    await test.step("Then the first activation and its cleanup settle", async () => {
      await checkedAfterActivation(watcher, state.a);
      return readdir(productionDeployments(fixture.home));
    });
  expect(await journey.builds()).toEqual([
    { pid: expect.any(Number), checkout: deploymentCheckout(state.a) },
  ]);
  // Supply an existing durable record after startup. Real server reads must
  // discover the same HOME file; the fixture does not answer record HTTP.
  state.shared = writeSharedLaunchRecord(fixture.home);
  await journey.expectSharedRecord(request, state.developmentUrl);
  await journey.expectSharedRecord(request, state.served.url);
  // Two further checks of unchanged main complete.
  await watcher.waitForChecks(watcher.checks() + 1);
  expect(watcher.output()).not.toContain("Checked published main:");
  expect(processRunning(state.served.pid)).toBe(true);
  expect(watcher.output().match(/preview PID \d+/g)).toEqual([
    `preview PID ${state.served.pid}`,
  ]);
  expect(journey.count(/Preparing production dashboard/g)).toBe(1);
  expect(await journey.builds()).toHaveLength(1);
});

// B is held in its build while C reaches main; the next test observes C.
let c: string;
test("a commit held in its build is served exactly at the same URL while the next commit reaches main, completing an accepted start and keeping shared records", async ({
  request,
}) => {
  // Awaits a real deployment: npm ci, Vite build and preview start.
  test.setTimeout(realDeploymentTimeout);
  c = await replaceWhileStartDrains(journey, request);
});

// The watcher first retires the checkout B replaced, then a later check
// prepares C, whose build stays held; the next test releases it.
test("a later check prepares the next commit while the held commit stays served", async () => {
  const state = journey.started();
  const { page, watcher } = state;
  await waitForWatcherOutput(
    watcher,
    new RegExp(`Preparing production dashboard ${c}\\.`),
  );
  expect(watcher.output()).not.toMatch(
    new RegExp(`Production dashboard ${c} at`),
  );
  await page.reload();
  await expect(page).toHaveTitle("MAIN B");
});

test("the next commit, released from its build, replaces the held commit at the same URL, keeping shared records and configuration", async ({
  request,
}) => {
  // Awaits a real deployment: npm ci, Vite build and preview start.
  test.setTimeout(realDeploymentTimeout);
  const state = journey.started();
  const { fixture, page } = state;
  const switched = state.served;
  const switchedServer = previewServer(fixture.root, switched.pid);
  const runner = readCursorRunnerAddress(fixture.home);
  expect(runner).toBeDefined();
  await test.step("Given the live user has left the old deployment", () =>
    stopProcess(held));
  await rm(holdBuildPath(fixture.home, 3));
  await journey.replacedBy(c);
  expect(processRunning(switched.pid)).toBe(false);
  // The replaced preview, stopped under npm, closed its incident record
  // cleanly, and the replacement left the Cursor runner in place.
  expect(processRecord(fixture.root, switchedServer)).toEqual(cleanClose);
  expect(readCursorRunnerAddress(fixture.home)).toEqual(runner);
  const outdated = await pageLeftOpen(page).isOfferedRefreshAt("MAIN B");
  const refreshed = await outdated.refresh();
  await refreshed.isCurrentAt("MAIN C");
  expect(await builtCommitPrefixes(fixture.home)).toEqual(
    prefixesOf(state.built),
  );
  await journey.expectSharedRecord(request, state.served.url);
  await journey.expectSharedRecord(request, state.developmentUrl);
  expect(await readFile(journey.shared().store, "utf8")).toBe(
    journey.shared().stored,
  );
  expect(await readFile(state.configuration, "utf8")).toBe(state.configured);
});

test("the replacement serves the production read and launch boundaries", async ({
  request,
}) => {
  const { served } = journey.started();
  const read = await request.get(
    `${served.url}/__authenticated-read?source=not-a-real-project`,
    {
      headers: { Origin: served.url },
    },
  );
  expect(read.status()).toBe(404);
  expect(await read.json()).toHaveProperty("error");
  const refused = await request.post(`${served.url}/__agent-launch/accept`, {
    headers: { Origin: served.url },
    data: { ...launchRequest, source: "not-a-real-project" },
  });
  expect(refused.status()).toBe(404);
  expect(await refused.json()).toHaveProperty("error");
});

test("the watcher removes unused deployments at startup and after a successful switch", async () => {
  await test.step("Then startup removed only the unused deployments", () => {
    const { a } = journey.started();
    expect(startupEntries).toHaveLength(2);
    expect(startupEntries).toEqual(
      expect.arrayContaining([heldDeployment, deploymentCheckout(a)]),
    );
  });
  await test.step("Then the switch removed the old live user's checkout too", async () => {
    const { fixture, watcher } = journey.started();
    await checkedAfterActivation(watcher, c);
    expect(await readdir(productionDeployments(fixture.home))).toEqual([
      deploymentCheckout(c),
    ]);
    expect(watcher.output()).not.toContain(
      "Could not remove dashboard deployment",
    );
  });
});

test("SIGTERM while a commit is in its real build ends that build, the served preview and every deployment checkout, and leaves shared records and configuration untouched", async ({
  request,
}) => {
  // Awaits a real deployment's fetch and npm ci until its build starts.
  test.setTimeout(realDeploymentTimeout);
  const state = journey.started();
  const { fixture, watcher: running } = state;
  const store = launchStoreFile(fixture.home);
  const stored = await readFile(store, "utf8");
  const storeIdentity = (await stat(store)).ino;
  const ordinal = (await journey.builds()).length + 1;
  await writeFile(holdBuildPath(fixture.home, ordinal), "");
  await fixture.publish(
    {
      ...fixture.markerChanges("MAIN X"),
      [ciWorkflowPath]: state.workflow,
      // X is ended at its build gate, so it publishes nothing to install.
      ...(await packageFreeChanges(fixture.development)),
    },
    "Main X with a valid policy",
  );
  const heldBuild = (await waitForBuild(running, fixture.home, ordinal)).pid;
  expect(await journey.builds()).toHaveLength(ordinal);
  expect(processRunning(heldBuild)).toBe(true);
  makeMe
    .theWorkspace(productionDeployments(fixture.home))
    .withDirectory("dddddddddddd-after-activation")
    .please();
  await running.stop();
  expect(running.output()).not.toContain("could not run");
  journey.stopped();
  expect(processRunning(heldBuild)).toBe(false);
  await expectProductionEnded(request, state.served, fixture.home);
  expect(await readdir(productionInspections(fixture.home))).toEqual([]);
  expect(await readFile(store, "utf8")).toBe(stored);
  expect((await stat(store)).ino).toBe(storeIdentity);
  expect(await readFile(state.configuration, "utf8")).toBe(state.configured);
  expect((await stat(state.configuration)).ino).toBe(
    state.configurationIdentity,
  );
  expect((await request.get(state.developmentUrl)).status()).toBe(200);
});
