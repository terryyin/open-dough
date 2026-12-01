// Installed managed commands preserve their launch-bound comparison on resume.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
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
import {
  scripts,
  capturedPublicationSchema,
} from "../../dashboard/test-support/support/launchLanding.ts";
import { context } from "../../dashboard/test-support/support/oneShotLanding.ts";

// No page: the local boundaries alone answer these requests.
test.use({
  serverMode: "boundary",
  liveServer: "synchronous delivery child blocks the mounted receiver",
});
test("the installed managed delivery and resume CLIs carry --landing-context without a second push or observer", async ({
  dashboard,
  origin,
}) => {
  await launch(dashboard, {
    ...requestFor("execution", oneShot("isolated", "auto-land")),
    host: "codex",
  });
  const record = stored(dashboard.home)[0];
  if (record === undefined) throw new Error("No execution launch");
  const { established, reporting } = context(record);
  const { managed: revision } = await performCheckoutWork(
    { integration: established.workspace, fixture: origin.machine },
    makeMe.aCheckoutWork
      .committing("managed", { at: new Date().toISOString() })
      .please(),
  );
  const common = [
    "--workspace",
    established.workspace,
    "--host",
    "codex",
    "--repo",
    "terryyin/open-dough",
    "--target-ref",
    "refs/heads/main",
    "--landing-context",
    reporting.landingContext ?? "",
  ];
  const env = {
    ...process.env,
    DOUGH_CI_MAILBOX_ROOT: path.join(origin.machine, "managed-mailboxes"),
  };
  const delivered = capturedPublicationSchema.parse(
    JSON.parse(
      execFileSync(
        process.execPath,
        [
          path.join(
            scripts(established.workspace),
            "execution-increment-delivery.mjs",
          ),
          "deliver",
          "--mode",
          "story-branch",
          "--tracking",
          "one-shot",
          "--branch",
          established.branch,
          "--previously-published-base",
          established.startingRevision ?? "",
          "--one-shot-identity",
          established.identity,
          ...common,
        ],
        { cwd: origin.machine, env, encoding: "utf8" },
      ),
    ),
  );
  expect(delivered).toMatchObject({
    ok: true,
    publication: "accepted",
    suffixBase: established.startingRevision,
    receipt: { sha: revision },
    observation: { state: "unobserved" },
    landing: { state: "recorded" },
  });
  const resumed = capturedPublicationSchema.parse(
    JSON.parse(
      execFileSync(
        process.execPath,
        [
          path.join(
            scripts(established.workspace),
            "execution-increment-resume.mjs",
          ),
          "resume",
          "--candidate-sha",
          revision,
          "--suffix-base",
          established.startingRevision ?? "",
          ...common,
        ],
        { cwd: origin.machine, env, encoding: "utf8" },
      ),
    ),
  );
  expect(resumed).toMatchObject({
    ok: true,
    publication: "accepted",
    pushCount: 0,
    suffixBase: established.startingRevision,
    landing: { state: "recorded", receipt: delivered.landing.receipt },
  });
  expect(stored(dashboard.home)[0]?.landing?.receipt).toBe(
    delivered.landing.receipt.receipt,
  );
  expect(existsSync(path.join(origin.machine, "managed-mailboxes"))).toBe(
    false,
  );
  expect(stored(dashboard.home)[0]?.completion).toBeUndefined();
  expect(stored(dashboard.home)[0]?.doneAt).toBeUndefined();
});
