// One published-main origin, native daemon and serial watcher chain. The tests
// advance it explicitly; setup never supplies a replacement or launch outcome.
import { test } from "../../dashboard/test-support/support/pageTest.ts";
import { observeLaunchAdmission } from "../../dashboard/test-support/support/launchAdmissionObservation.ts";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import type { APIRequestContext, Browser, Page } from "@playwright/test";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { developmentDashboard } from "../../dashboard/test-support/support/dashboardCommand.ts";
import { localPublishedMainFixture } from "../../dashboard/test-support/support/publishedMainFixture.ts";
import { startWatcherNativeCodex } from "../../dashboard/test-support/support/watcherNativeCodex.ts";
import {
  configureWatcherApplication,
  watcherHeldStartRepository,
} from "../../dashboard/test-support/support/productionWatcherFixture.ts";
import { initializeStartOrigin } from "../../dashboard/test-support/support/startOriginInitialization.ts";
import { serialFileResources } from "../../dashboard/test-support/support/serialFileResources.ts";
import {
  outputCount,
  productionReplacement,
  realDeploymentTimeout,
  shownActivation,
  startProductionWatcher,
  type ProductionActivation,
  type ProductionWatcher,
} from "../../dashboard/test-support/support/productionWatcher.ts";
import {
  buildGateChanges,
  recordedBuilds,
} from "../../dashboard/test-support/support/productionBuildGate.ts";
import { faultGateChanges } from "../../dashboard/test-support/support/productionFault.ts";
import {
  expectSharedLaunchRecord,
  writeSharedLaunchRecord,
} from "../../dashboard/test-support/support/sharedLaunchRecord.ts";
import { ciWorkflowPath } from "../../dashboard/server/productionQualification.mjs";

type PublishedMainFixture = Awaited<
  ReturnType<typeof localPublishedMainFixture>
>;
type Shared = Awaited<ReturnType<typeof writeSharedLaunchRecord>>;
type Started = {
  fixture: PublishedMainFixture;
  drainEvents: string;
  page: Page;
  watcher: ProductionWatcher;
  developmentUrl: string;
  workflow: string;
  configuration: string;
  configured: string;
  configurationIdentity: number;
  a: string;
  served: ProductionActivation;
  built: string[];
  shared?: Shared;
};

export const prefixesOf = (commits: string[]) =>
  commits.map((commit) => commit.slice(0, 12));
export type ProductionUpdateJourney = ReturnType<
  typeof productionUpdateJourney
>;

// The first activation's budget: the chain's preparation, then one real
// deployment. Preparation takes about 5 s locally and outgrew a 30 s budget
// at a contended CI shard start; 60 s doubles that bound.
export const firstActivationTimeout = 60_000 + realDeploymentTimeout;

export function productionUpdateJourney() {
  // Each resource is released even when a later setup operation fails.
  const resources = serialFileResources();
  let watcher: ProductionWatcher | undefined;
  let inputs: { browser: Browser; pinnedWatcherCodex: string } | undefined;
  let state: Started | undefined;
  let preparation: Promise<Omit<Started, "served" | "built">> | undefined;
  function started(): Started {
    if (state === undefined)
      throw new Error("The watcher's first activation was not observed");
    return state;
  }
  function shared(): Shared {
    const record = started().shared;
    if (record === undefined)
      throw new Error("The shared record has not been supplied");
    return record;
  }
  // Publishes A and starts the watcher inside the first test, under that
  // test's budget, so each named step shows where a slow setup spends it.
  // The worker has already prepared the application source and the pinned
  // Codex executable (./publishedMainWorkerFixtures.ts).
  async function prepare(
    browser: Browser,
    pinnedWatcherCodex: string,
    beforeWatcher: (home: string) => Promise<void>,
  ) {
    const fixture = await test.step("Clone published main", () =>
      resources.acquire(
        () => localPublishedMainFixture(true, "application"),
        (owned) => owned.cleanup(),
      ));
    const launchCheckout = path.join(fixture.root, "held-start");
    // The isolated daemon shares no files with the origin or publication.
    const [host, published] = await Promise.allSettled([
      test.step("Start the isolated native daemon", async () => {
        const application = await configureWatcherApplication(
          fixture,
          launchCheckout,
        );
        const native = await resources.acquire(
          () => startWatcherNativeCodex(application.env, pinnedWatcherCodex),
          (owned) => owned.close(),
        );
        return { ...application, env: native.env };
      }),
      test.step("Publish fault-gated A", async () => {
        await initializeStartOrigin(
          path.join(fixture.root, "held-start.git"),
          fixture.home,
          launchCheckout,
          watcherHeldStartRepository,
          "codex",
          makeMe.aRepository.please(),
        );
        const workflow = await readFile(
          path.join(fixture.development, ciWorkflowPath),
          "utf8",
        );
        // A passes the fault gate, then the counting build gate.
        await fixture.commit(
          {
            ...fixture.markerChanges("MAIN A"),
            ...(await buildGateChanges(fixture.development, fixture.home)),
          },
          "Main A",
        );
        const a = await fixture.publish(
          await faultGateChanges(fixture.development),
          "Fault-gated A",
        );
        return { workflow, a };
      }),
    ]);
    if (host.status === "rejected") throw host.reason;
    if (published.status === "rejected") throw published.reason;
    resources.ensureOpen();
    const { configuration, configured } = host.value;
    // Installation reads package.json, which A's commit changes.
    await test.step("Install development", () => fixture.installDevelopment());
    const { env, drainEvents } =
      await test.step("Observe launch admission", () =>
        observeLaunchAdmission(fixture.home, host.value.env));
    const configurationIdentity = (await stat(configuration)).ino;
    const dev = await test.step("Start development", () =>
      resources.acquire(
        () => developmentDashboard(fixture.development, env),
        (development) => development.command.stop(),
      ));
    await beforeWatcher(fixture.home);
    watcher = await test.step("Start the production watcher", () =>
      resources.acquire(
        () => startProductionWatcher(fixture.development, env),
        (running) => running.stop(),
      ));
    return {
      fixture,
      drainEvents,
      page: await resources.acquire(
        () => browser.newPage(),
        (page) => page.close(),
      ),
      watcher,
      developmentUrl: dev.url,
      configuration,
      configured,
      configurationIdentity,
      ...published.value,
    };
  }
  test.beforeAll(
    async ({
      browser,
      publishedApplicationSourceReady,
      pinnedWatcherCodex,
    }) => {
      await Promise.resolve(publishedApplicationSourceReady);
      inputs = { browser, pinnedWatcherCodex };
    },
  );
  test.afterAll(async () => {
    try {
      await preparation;
    } finally {
      await resources.release();
    }
  });
  return {
    // Prepares the chain, waits for the watcher to serve A and shows A's
    // page. The first test calls it under `firstActivationTimeout`.
    activated: async (beforeWatcher: (home: string) => Promise<void>) => {
      if (inputs === undefined)
        throw new Error("The file's worker inputs were not supplied");
      preparation = prepare(
        inputs.browser,
        inputs.pinnedWatcherCodex,
        beforeWatcher,
      );
      const prepared = await preparation;
      const served = await shownActivation(
        prepared.watcher,
        prepared.a,
        prepared.page,
        "MAIN A",
      );
      state = { ...prepared, served, built: [prepared.a] };
      return state;
    },
    started,
    shared,
    stopped: () => {
      watcher = undefined;
    },
    builds: () => recordedBuilds(started().fixture.home),
    count: (expression: RegExp) => outputCount(watcher, expression),
    expectSharedRecord: (request: APIRequestContext, url: string) =>
      expectSharedLaunchRecord(request, url, shared().record),
    replacedBy: async (commit: string) => {
      const current = started();
      current.served = await productionReplacement(
        watcher,
        current.served,
        commit,
      );
      current.built.push(commit);
      return current.served;
    },
  };
}
