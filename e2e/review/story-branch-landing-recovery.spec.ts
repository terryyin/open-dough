// Installed integration preserves a real stopped merge and records the
// resolved comparison through the real dashboard receiver.

import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { performCheckoutWork } from "../../Distribution/tests/support/repository-checkout-work.mjs";
import { cloneAsAnotherWriter } from "../../Distribution/tests/skills/dough-execute-plan/publication-test-fixtures.mjs";
import { queuedReadyRepository } from "../../Distribution/tests/support/queued-repository.mjs";
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { expect, test } from "../../dashboard/test-support/support/pageTest.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";
import {
  capturedPublicationSchema,
  git,
} from "../../dashboard/test-support/support/launchLanding.ts";
import { landingGitFault } from "../../dashboard/test-support/support/launchLandingFault.ts";
import {
  restartBoundary,
  startBoundary,
} from "../../dashboard/test-support/support/launchDashboard.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../dashboard/test-support/support/startOrigin.ts";
import {
  claimedLaunchWithStoryCommit,
  claimedRecord,
  resolveMerge,
} from "../../dashboard/test-support/support/storyBranchIntegration.ts";

let origin: StartOrigin;
let server: DashboardServer;

test.beforeEach(async () => {
  origin = await startOrigin(queuedReadyRepository().please());
  server = await startBoundary(origin);
});

test.afterEach(async () => {
  await server.close();
  origin.cleanup();
});

function conflictingStoryWork(at: string) {
  return makeMe.aCheckoutWork
    .committing("story", { at, files: { "story.txt": "story.txt\n" } })
    .committing("storyShared", {
      at,
      files: { "shared.txt": "story\n" },
    })
    .please();
}

function conflictedLaunch() {
  const at = new Date().toISOString();
  return claimedLaunchWithStoryCommit(origin, server, {
    storyWork: conflictingStoryWork(at),
    trunkWork: makeMe.aCheckoutWork
      .publishingTrunkWork("trunkTip", {
        at,
        files: {
          "shared.txt": "trunk\n",
          "trunk-only.txt": "trunk-only.txt\n",
        },
      })
      .please(),
  });
}

// This writer's commit is published by the next-push fault.
async function racingTrunkWriter(origin: StartOrigin) {
  const writer = path.join(origin.machine, "racing-writer");
  await cloneAsAnotherWriter(origin.origin, writer);
  const { tip } = await performCheckoutWork(
    { integration: writer, fixture: origin.machine },
    makeMe.aCheckoutWork
      .committing("tip", {
        at: new Date().toISOString(),
        files: { "shared.txt": "trunk\n" },
      })
      .please(),
  );
  const fault = landingGitFault(origin.machine);
  fault.raceNextPush(writer);
  return { tip, env: fault.env };
}

test("a conflicted trunk integration is preserved, and its resolved merge is published and recorded as the launch's landing", async () => {
  const { reporting, workspace, branch, trunkTip, ...story } =
    await conflictedLaunch();

  const stopped = await story.integrate();
  expect((stopped as { code?: unknown }).code, stopped.stderr).toBe(1);
  expect(JSON.parse(stopped.stdout)).toMatchObject({
    classification: "preserved",
    reason: "conflict",
    conflictedPaths: ["shared.txt"],
    pushCount: 0,
    receipt: null,
  });
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(trunkTip);
  const untouched = await claimedRecord(server);
  expect(untouched.landing).toBeUndefined();
  expect(untouched.landingReporting?.preparations).toEqual([]);

  const resolved = resolveMerge(workspace);
  const integrated = capturedPublicationSchema.parse(await story.integrated());
  expect(integrated).toMatchObject({
    classification: "published",
    pushCount: 1,
    receipt: { sha: resolved, target: "refs/heads/main" },
    landing: { state: "recorded" },
  });
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(resolved);
  expect(git(workspace, "branch", "--show-current")).toBe(branch);

  const receipt = integrated.landing.receipt;
  expect(receipt).toMatchObject({
    state: "recorded",
    reference: reporting.reference,
    base: trunkTip,
    revision: resolved,
  });
  const landed = await claimedRecord(server);
  expect(landed.landing).toMatchObject({
    reference: reporting.reference,
    remote: "origin",
    target: "refs/heads/main",
    base: trunkTip,
    revision: resolved,
    receipt: receipt.receipt,
  });
  expect(landed.landingReporting?.preparations).toHaveLength(1);
  expect(landed.landingReporting?.preparations[0]).toMatchObject({
    delivery: receipt.delivery,
    base: trunkTip,
    revision: resolved,
  });
});

test("a resolved merge stays checked out when the dashboard is closed, and the run after its restart publishes and records it", async () => {
  const { reporting, landingContext, workspace, branch, trunkTip, ...story } =
    await conflictedLaunch();
  const context = readFileSync(landingContext, "utf8");
  const launched = await claimedRecord(server);
  expect((await story.integrate()).ok).toBe(false);
  const resolved = resolveMerge(workspace);

  const dashboard = server.origin;
  await server.close();
  const failed = await story.integrate();
  expect((failed as { code?: unknown }).code, failed.stdout).toBe(2);
  expect(failed.stderr).toContain("fetch failed");
  expect(failed.stderr).toContain("Retry reporting only: ");
  expect(git(workspace, "rev-parse", "HEAD")).toBe(resolved);
  expect(git(workspace, "branch", "--show-current")).toBe("");
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(trunkTip);

  // The dashboard is back on its address with the same launch, session and
  // landing context.
  server = await restartBoundary(origin, dashboard);
  expect(server.origin).toBe(dashboard);
  const restarted = await claimedRecord(server);
  expect(restarted.start).toEqual(launched.start);
  expect(restarted.session).toEqual(launched.session);
  expect(restarted.request.reporting).toEqual(reporting);
  expect(restarted.landing).toBeUndefined();
  expect(readFileSync(landingContext, "utf8")).toBe(context);
  expect(git(workspace, "rev-parse", "HEAD")).toBe(resolved);

  const integrated = capturedPublicationSchema.parse(await story.integrated());
  expect(integrated).toMatchObject({
    classification: "published",
    pushCount: 1,
    receipt: { sha: resolved, target: "refs/heads/main" },
    landing: { state: "recorded" },
  });
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(resolved);
  expect(git(workspace, "branch", "--show-current")).toBe(branch);
  const landed = await claimedRecord(server);
  expect(landed.landing).toMatchObject({
    reference: reporting.reference,
    base: trunkTip,
    revision: resolved,
    receipt: integrated.landing.receipt.receipt,
  });
  expect(landed.landingReporting?.preparations).toMatchObject([
    { base: trunkTip, revision: resolved },
  ]);
});

test("a pair retained before a rejected push gives way to the resolved merge's pair, which is the one recorded", async () => {
  const at = new Date().toISOString();
  const { workspace, trunkTip, ...story } = await claimedLaunchWithStoryCommit(
    origin,
    server,
    {
      storyWork: conflictingStoryWork(at),
      trunkWork: makeMe.aCheckoutWork
        .publishingTrunkWork("trunkTip", {
          at,
          files: { "trunk-only.txt": "trunk-only.txt\n" },
        })
        .please(),
    },
  );
  const racing = await racingTrunkWriter(origin);

  // The clean merge is retained, its push is rejected, and the merge computed
  // again on the racing tip stops on the conflict.
  const stopped = await story.integrate(racing.env);
  expect((stopped as { code?: unknown }).code, stopped.stderr).toBe(1);
  const preserved = z
    .looseObject({ supersededSha: z.string() })
    .parse(JSON.parse(stopped.stdout));
  expect(preserved).toMatchObject({
    classification: "preserved",
    reason: "conflict",
    conflictedPaths: ["shared.txt"],
    rejectedPushCount: 1,
    pushCount: 0,
  });
  expect(git(workspace, "rev-parse", "HEAD")).toBe(racing.tip);
  expect((await origin.originGit("rev-parse", "main")).trim()).toBe(racing.tip);
  const retained = await claimedRecord(server);
  expect(retained.landing).toBeUndefined();
  expect(retained.landingReporting?.preparations).toMatchObject([
    { base: trunkTip, revision: preserved.supersededSha },
  ]);

  const resolved = resolveMerge(workspace);
  const integrated = capturedPublicationSchema.parse(await story.integrated());
  expect(integrated).toMatchObject({
    classification: "published",
    receipt: { sha: resolved },
    landing: { state: "recorded" },
  });
  const landed = await claimedRecord(server);
  expect(landed.landing).toMatchObject({
    base: racing.tip,
    revision: resolved,
    receipt: integrated.landing.receipt.receipt,
  });
  expect(landed.landingReporting?.preparations).toMatchObject([
    { base: trunkTip, revision: preserved.supersededSha },
    { base: racing.tip, revision: resolved },
  ]);
});
