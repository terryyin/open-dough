// Accepted reconciled publication survives real response, write and acknowledgment loss.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { performCheckoutWork } from "../../Distribution/tests/support/repository-checkout-work.mjs";
import {
  test,
  expect,
  stored,
} from "../../dashboard/test-support/support/codexStart.ts";
import { launch } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { oneShot } from "../../dashboard/test-support/support/oneShotLaunch.ts";
import { requestFor } from "../../dashboard/test-support/support/launchDashboard.ts";
import { git } from "../../dashboard/test-support/support/launchLanding.ts";
import { landingGitFault } from "../../dashboard/test-support/support/launchLandingFault.ts";
import { context } from "../../dashboard/test-support/support/oneShotLanding.ts";
import { retireReviewRun } from "../../dashboard/test-support/support/oneShotReview.ts";
import { keptAttempts } from "../../dashboard/test-support/acceptedAttempts.ts";
import {
  sharedDashboardBuild,
  startDashboardServer,
} from "../../dashboard/test-support/support/dashboardServer.ts";
import {
  reportingChild,
  recordOperation,
  completionWriteFault,
  completionProxy,
} from "../../dashboard/test-support/support/completionRecovery.ts";
import {
  publishLanding,
  resumeLanding,
  retainedLanding,
} from "../../dashboard/test-support/support/oneShotLandingRecovery.ts";
import { landingReceiptSchema } from "../../dashboard/src/launchLanding.ts";
import { observeLandingRecoveryIntent } from "../../dashboard/test-support/support/landingRecoveryIntent.ts";

test("a lost reconciled push result and record write recover the exact original launch once after retirement", async ({
  dashboard,
  origin,
  codexProtocol: native,
}) => {
  if (native === undefined) throw new Error("No native fixture");
  await launch(dashboard, {
    ...requestFor("refinement", oneShot("isolated", "auto-land")),
    host: "codex",
  });
  const original = stored(dashboard.home)[0];
  if (original === undefined) throw new Error("No real launch");
  const { established, reporting } = context(original);
  const at = new Date().toISOString();
  const { "own-2": originalTip } = await performCheckoutWork(
    { integration: established.workspace, fixture: origin.machine },
    makeMe.aCheckoutWork
      .committing("own-1", { at })
      .committing("own-2", { at })
      .please(),
  );
  const projectCheckout = {
    integration: origin.project,
    fixture: origin.machine,
  };
  const { published: anotherWriter } = await performCheckoutWork(
    projectCheckout,
    makeMe.aCheckoutWork
      .committing("another-writer", { at })
      .pushingToTrunk("published", { at })
      .please(),
  );
  const gitFault = landingGitFault(origin.machine);
  gitFault.losePush();
  const lost = await publishLanding(original, origin.machine, gitFault.env, [
    "own-1.txt",
    "own-2.txt",
  ]);
  expect(lost.ok).toBe(false);
  expect(lost.stderr).toContain("Accepted push response lost");
  const input = retainedLanding(original);
  const retainedInputBytes = readFileSync(input.pending, "utf8");
  expect(input.submission["base"]).toBe(anotherWriter);
  expect(input.submission["revision"]).not.toBe(originalTip);
  expect(await origin.originGit("rev-parse", "main")).toContain(
    input.submission["revision"],
  );
  expect(
    git(
      established.workspace,
      "diff",
      "--name-only",
      input.submission["base"] ?? "",
      input.submission["revision"] ?? "",
    ).split("\n"),
  ).toEqual(["own-1.txt", "own-2.txt"]);
  expect(stored(dashboard.home)[0]?.landing).toBeUndefined();
  expect(gitFault.pushes()).toBe(1);
  git(origin.project, "fetch", "origin");
  git(origin.project, "reset", "--hard", "origin/main");
  const advancedAt = new Date().toISOString();
  const { published: newerTrunk } = await performCheckoutWork(
    projectCheckout,
    makeMe.aCheckoutWork
      .committing("newer-trunk", { at: advancedAt })
      .pushingToTrunk("published", { at: advancedAt })
      .please(),
  );
  await dashboard.close();
  const fault = completionWriteFault(origin.machine);
  const receiver = await startDashboardServer({
    mode: "preview",
    prebuilt: sharedDashboardBuild,
    machine: origin.machine,
    projectFolders: ["open-dough"],
    codexProtocol: native,
    extraEnv: fault.env,
  });
  const proxy = await completionProxy(
    dashboard.origin,
    receiver.origin,
    "/__agent-launch/landing",
  );
  try {
    fault.arm();
    const resume = await resumeLanding(original, origin.machine, gitFault.env);
    expect(resume.ok, resume.stderr).toBe(true);
    expect(JSON.parse(resume.stdout)).toMatchObject({
      publication: "accepted",
      pushCount: 0,
      suffixBase: anotherWriter,
      receipt: { sha: input.submission["revision"] },
      landing: { state: "unacknowledged" },
    });
    const failed = z
      .looseObject({ landing: z.object({ error: z.string() }) })
      .parse(JSON.parse(resume.stdout));
    const retry = /^Retry reporting only: (.+)$/m.exec(
      failed.landing.error,
    )?.[1];
    if (retry === undefined) throw new Error("No printed reporting-only retry");
    expect(retry).toContain(path.dirname(reporting.landingContext ?? ""));
    expect(retry).not.toContain(established.workspace);
    expect(await origin.originGit("rev-parse", "main")).toContain(newerTrunk);
    expect(stored(receiver.home)[0]?.landing).toBeUndefined();
    const reserved = keptAttempts(receiver).find(
      (entry) => entry.id === reporting.reference,
    )?.landing;
    expect(reserved).toMatchObject({
      base: anotherWriter,
      revision: input.submission["revision"],
      delivery: input.submission["delivery"],
    });
    retireReviewRun(
      { record: original, established, reporting },
      origin,
      input.submission["revision"] ?? "",
    );
    expect(existsSync(established.workspace)).toBe(false);
    const stale = {
      ...original,
      firstInput: {
        ...original.firstInput,
        state: "confirmed" as const,
        explanation: "Later native input evidence",
      },
    };
    await Promise.all([
      recordOperation(receiver, "bindRecord", ["open-dough", stale]),
      recordOperation(receiver, "updateRecord", ["open-dough", stale]),
    ]);
    expect(stored(receiver.home)[0]?.landing).toEqual(reserved);
    proxy.dropNext();
    const ackLost = await reportingChild(retry, origin.machine, gitFault.env);
    expect(ackLost.ok).toBe(false);
    expect(ackLost.stdout).toBe("");
    expect(proxy.lost()).toBe(1);
    const first = landingReceiptSchema.parse(
      JSON.parse(
        (await reportingChild(retry, origin.machine, gitFault.env)).stdout,
      ),
    );
    expect(first).toMatchObject({
      reference: reporting.reference,
      delivery: input.submission["delivery"],
      base: anotherWriter,
      revision: input.submission["revision"],
      state: "recorded",
    });
    expect(first.receipt).toBe(reserved?.receipt);
    const duplicates = await Promise.all([
      reportingChild(retry, origin.machine, gitFault.env),
      reportingChild(retry, origin.machine, gitFault.env),
    ]);
    for (const duplicate of duplicates)
      expect(JSON.parse(duplicate.stdout)).toEqual(first);
    await observeLandingRecoveryIntent({
      receiver,
      original,
      stale,
      native,
      cwd: origin.machine,
      retry,
      first,
      reserved,
      env: gitFault.env,
    });
    expect(readFileSync(input.pending, "utf8")).toBe(retainedInputBytes);
    expect(gitFault.pushes()).toBe(1);
  } finally {
    await proxy.close();
    await receiver.close();
  }
});
