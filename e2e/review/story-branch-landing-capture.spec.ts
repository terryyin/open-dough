import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../Distribution/tests/support/queued-repository.mjs";
import path from "node:path";
import { z } from "zod";
import { expect, test } from "../../dashboard/test-support/support/pageTest.ts";
import { keptAttempts } from "../../dashboard/test-support/acceptedAttempts.ts";
import { landingReceiptSchema } from "../../dashboard/src/launchLanding.ts";
import {
  quote,
  reportingChild,
} from "../../dashboard/test-support/support/completionRecovery.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";
import {
  capturedPublicationSchema,
  commonGitDir,
  git,
  refs,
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
} from "../../dashboard/test-support/support/storyBranchIntegration.ts";
import { openFirstLandingExpectation } from "../../Distribution/src/skills/dough-execute-plan/scripts/first-landing-expectation.mjs";

const trunkAdvance = () =>
  makeMe.aCheckoutWork
    .publishingTrunkWork("trunkTip", {
      at: new Date().toISOString(),
      files: { "trunk-only.txt": "trunk-only.txt\n" },
    })
    .please();

test.describe("a claimed Story Branch Mode launch's trunk integration", () => {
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

  test("records the fetched trunk tip and the accepted merge without an explicit landing-context flag, and refuses a candidate that is not the workspace HEAD", async () => {
    const story = await claimedLaunchWithStoryCommit(origin, server, true, {
      trunkWork: trunkAdvance(),
    });
    const { record, reporting, storyTip, trunkTip } = story;
    const { workspace, branch, identity, publishedSha } = story.start;

    const authority = keptAttempts(server).find(
      (entry) => entry.id === reporting.reference,
    )?.landingRepository;
    expect(authority).toMatchObject({ workspace, branch, identity });
    expect(record.landingReporting).toMatchObject({
      origin: server.origin,
      authority,
      preparations: [],
    });
    expect(record.landing).toBeUndefined();

    git(workspace, "fetch", "origin");
    const refused = await reportingChild(
      `${reporting.command} --operation landing-prepare --identity ${quote(identity)} --remote origin --target refs/heads/main --base ${publishedSha} --revision ${trunkTip}`,
      origin.machine,
    );
    expect(refused.ok).toBe(false);
    expect(refused.stderr).toContain(
      "This is not the established launch's workspace candidate and commit comparison.",
    );
    expect(
      (await claimedRecord(server)).landingReporting?.preparations,
    ).toEqual([]);

    const integrated = capturedPublicationSchema.parse(
      await story.integrated(),
    );
    const accepted = (await origin.originGit("rev-parse", "main")).trim();
    expect(integrated).toMatchObject({
      classification: "published",
      pushCount: 1,
      receipt: { sha: accepted, target: "refs/heads/main" },
      landing: { state: "recorded" },
    });
    expect(accepted).not.toBe(storyTip);
    expect(git(workspace, "rev-parse", `${accepted}^1`)).toBe(trunkTip);
    expect(git(workspace, "rev-parse", `${accepted}^2`)).toBe(storyTip);
    expect(git(workspace, "branch", "--show-current")).toBe(branch);

    const receipt = integrated.landing.receipt;
    expect(receipt).toMatchObject({
      state: "recorded",
      reference: reporting.reference,
      identity,
      remote: "origin",
      target: "refs/heads/main",
      base: trunkTip,
      revision: accepted,
    });
    const landed = await claimedRecord(server);
    const repository = commonGitDir(origin.project);
    expect(landed.landing).toMatchObject({
      repository,
      reference: reporting.reference,
      identity,
      remote: "origin",
      target: "refs/heads/main",
      base: trunkTip,
      revision: accepted,
      receipt: receipt.receipt,
    });
    expect(landed.landingReporting?.authority).toEqual(authority);
    expect(landed.landingReporting?.preparations).toHaveLength(1);
    expect(landed.landingReporting?.preparations[0]).toMatchObject({
      delivery: receipt.delivery,
      base: trunkTip,
      revision: accepted,
    });
    expect(landed.completion).toBeUndefined();
    expect(landed.doneAt).toBeUndefined();
    await expect(
      openFirstLandingExpectation({ repository, workspace, branch }),
    ).resolves.toBeUndefined();

    const pin = `refs/open-dough/one-shot/${reporting.reference}/${receipt.delivery}`;
    const pinned = refs(repository).split("\n");
    expect(pinned).toContain(`${pin}/base ${trunkTip}`);
    expect(pinned).toContain(`${pin}/revision ${accepted}`);
    expect(git(repository, "diff", "--name-only", trunkTip, accepted)).toBe(
      "story.txt",
    );

    // Once the expectation closes, only explicit context returns the receipt.
    const againWithout = await story.integrate();
    expect(againWithout.ok, againWithout.stderr).toBe(true);
    const replay: unknown = JSON.parse(againWithout.stdout);
    expect(replay).toMatchObject({
      classification: "already-accepted",
      pushCount: 0,
    });
    expect(replay).not.toHaveProperty("landing");
    const againWith = await story.integrateWithContext();
    expect(againWith.ok, againWith.stderr).toBe(true);
    expect(
      capturedPublicationSchema.parse(JSON.parse(againWith.stdout)),
    ).toMatchObject({
      classification: "already-accepted",
      pushCount: 0,
      landing: { state: "recorded", receipt },
    });
    expect((await origin.originGit("rev-parse", "main")).trim()).toBe(accepted);
    expect((await claimedRecord(server)).landing).toEqual(landed.landing);
  });

  test("a fast-forward integration records the comparison from fetched trunk to the story tip", async () => {
    const { reporting, trunkTip, storyTip, workspace, ...story } =
      await claimedLaunchWithStoryCommit(origin, server, false);
    const integrated = capturedPublicationSchema.parse(
      await story.integrated(),
    );
    expect(integrated).toMatchObject({
      classification: "published",
      receipt: { sha: storyTip, target: "refs/heads/main" },
      landing: { state: "recorded" },
    });
    expect((await origin.originGit("rev-parse", "main")).trim()).toBe(storyTip);
    expect((await claimedRecord(server)).landing).toMatchObject({
      reference: reporting.reference,
      base: trunkTip,
      revision: storyTip,
      receipt: integrated.landing.receipt.receipt,
    });
    expect(git(workspace, "diff", "--name-only", trunkTip, storyTip)).toBe(
      "story.txt",
    );
  });

  test("an accepted integration whose landing record fails keeps Git acceptance and names the reporting-only retry", async () => {
    const { landingContext, trunkTip, storyTip, workspace, branch, integrate } =
      await claimedLaunchWithStoryCommit(origin, server, true, {
        trunkWork: trunkAdvance(),
      });
    const fault = landingGitFault(origin.machine);
    fault.losePush();
    const lost = await integrate(fault.env);
    expect(lost.ok).toBe(false);
    expect(lost.stderr).toContain("Accepted push response lost");
    const accepted = (await origin.originGit("rev-parse", "main")).trim();
    expect(git(workspace, "rev-parse", `${accepted}^1`)).toBe(trunkTip);
    expect(git(workspace, "rev-parse", `${accepted}^2`)).toBe(storyTip);
    expect((await claimedRecord(server)).landing).toBeUndefined();

    // With the receiver away, the rerun reports the accepted integration and
    // an unacknowledged landing with its retry.
    const dashboard = server.origin;
    await server.close();
    const rerun = await integrate(fault.env);
    expect(rerun.ok, rerun.stderr).toBe(true);
    const unacknowledged = z
      .looseObject({ landing: z.looseObject({ error: z.string() }) })
      .parse(JSON.parse(rerun.stdout));
    expect(unacknowledged).toMatchObject({
      classification: "already-accepted",
      pushCount: 0,
      acceptedSha: accepted,
      landing: { state: "unacknowledged" },
    });
    expect(fault.pushes()).toBe(1);
    expect(git(workspace, "branch", "--show-current")).toBe(branch);
    const retry = /^Retry reporting only: (.+)$/m.exec(
      unacknowledged.landing.error,
    )?.[1];
    if (retry === undefined) throw new Error("No printed reporting-only retry");
    expect(retry).toContain(path.dirname(landingContext));
    expect(retry).not.toContain(workspace);

    server = await restartBoundary(origin, dashboard);
    const retried = await reportingChild(retry, origin.machine);
    expect(retried.ok, retried.stderr).toBe(true);
    const receipt = landingReceiptSchema.parse(JSON.parse(retried.stdout));
    expect(receipt).toMatchObject({
      state: "recorded",
      base: trunkTip,
      revision: accepted,
    });
    expect((await claimedRecord(server)).landing).toMatchObject({
      base: trunkTip,
      revision: accepted,
      receipt: receipt.receipt,
    });
    expect((await origin.originGit("rev-parse", "main")).trim()).toBe(accepted);
    expect(fault.pushes()).toBe(1);
  });
});
