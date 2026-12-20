// An isolated blank Automatically land Start lands its own checkout through
// the installed managed delivery and reports its outcome to the bound native
// record. The native handoff policy is in
// ./agent-launch-start-session-handoff-codex.spec.ts.
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import type { LaunchRecord } from "../../src/agentLaunch.ts";
import { completionReceiptSchema } from "../../src/completionReport.ts";
import { acceptanceSchema } from "../../src/launchOutcome.ts";
import { settledOutcome } from "../../test-support/acceptedAttempts.ts";
import {
  accept,
  deleteRecord,
} from "../../test-support/agentLaunchBoundary.ts";
import {
  quote,
  reportingChild,
} from "../../test-support/support/completionRecovery.ts";
import {
  startDashboardServer,
  type DashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import {
  capturedPublicationSchema,
  commit,
  git,
  scripts,
} from "../../test-support/support/launchLanding.ts";
import { keptLaunchRecords } from "../../test-support/support/launchStore.ts";
import { launchWaitMs } from "../../test-support/support/launchWait.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import { keptRecord } from "../../test-support/support/startSessionLandingCapture.ts";
import {
  landingHandoff,
  readCodexHandoff as readHandoff,
} from "../../test-support/support/startSessionLandingContext.ts";
import { launchStoryIdentity } from "../../test-support/support/unattachedLaunchAssertions.ts";

// The boundary server, in its own process so the synchronous delivery child
// can reach it, on a private Codex start origin; only the Codex transport is
// a fake.
let origin: StartOrigin;
let dashboard: DashboardServer;

beforeEach(async ({ onTestFinished }) => {
  origin = await startOrigin(queuedReadyRepository().please(), {
    host: "codex",
  });
  onTestFinished(() => {
    origin.cleanup();
  });
  dashboard = await startDashboardServer({
    mode: "boundary",
    liveServer: "synchronous delivery child blocks the mounted receiver",
    machine: origin.machine,
    projectFolders: ["open-dough"],
    launchTimeoutMs: launchWaitMs,
    codex: true,
  });
  onTestFinished(() => dashboard.close());
});

const originMain = () => git(origin.origin, "rev-parse", "main");

test("an isolated blank Start can land its published story through managed delivery", async () => {
  const native = dashboard.codex;
  const response = await accept(dashboard, {
    ...makeMe.aLaunchRequest.adHoc({ host: "codex" }).please(),
    policy: { workspace: "isolated", landing: "auto-land" },
  });
  expect(response.status).toBe(200);
  const accepted = acceptanceSchema.parse(JSON.parse(response.body));
  if (accepted.kind !== "accepted")
    throw new Error(`Expected Start acceptance, got ${accepted.kind}`);
  expect(await settledOutcome(dashboard, accepted.attempt.id)).toMatchObject({
    kind: "launched",
  });
  const record = keptLaunchRecords(dashboard)[0] as LaunchRecord | undefined;
  if (!record) throw new Error("No bound launch");
  const { session, file, reporting } = landingHandoff(record);
  const { workspace, branch, startingRevision: base } = session;
  const identity = launchStoryIdentity(record);
  expect(workspace).not.toBe(origin.project);
  expect(native.calls.some(({ method }) => method === "turn/start")).toBe(
    false,
  );
  const probeHandoff = () =>
    readHandoff(dashboard.home, workspace, native.threadId);

  // The actual handoff names the landing context and reporting command.
  const handoff = probeHandoff();
  expect(handoff).toContain("- landing: auto-land");
  expect(handoff).toContain(`Taken story: ${identity}`);
  expect(handoff).toContain(`- startingRevision: ${base}`);
  const landingContext = handoff.match(/^Landing context: (.+)$/m)?.[1];
  const command = handoff.match(/^- reporting command: (.+)$/m)?.[1];
  if (!landingContext || !base || !command)
    throw new Error("Missing landing or reporting handoff");
  expect(landingContext).toBe(file);
  expect(command).toBe(reporting.command);
  expect(originMain()).toBe(base);

  // A replacement Git directory with the same visible path and branch gets
  // no handoff; the owned one gets it back.
  const replacement = join(origin.machine, "replacement");
  git(origin.machine, "init", "--initial-branch", branch, replacement);
  const gitFile = join(workspace, ".git");
  const ownedGit = readFileSync(gitFile, "utf8");
  writeFileSync(gitFile, `gitdir: ${join(replacement, ".git")}\n`);
  try {
    expect(git(workspace, "rev-parse", "--show-toplevel")).toBe(
      realpathSync(workspace),
    );
    expect(git(workspace, "symbolic-ref", "--short", "HEAD")).toBe(branch);
    expect(probeHandoff()).toBe("");
  } finally {
    writeFileSync(gitFile, ownedGit);
  }
  expect(probeHandoff()).toBe(handoff);

  // The installed delivery lands the checkout and the record keeps the
  // accepted comparison.
  const candidate = commit(workspace, "verified-isolated-session.txt");
  const publication = capturedPublicationSchema.parse(
    JSON.parse(
      execFileSync(
        process.execPath,
        [
          join(scripts(workspace), "execution-increment-delivery.mjs"),
          "deliver",
          "--mode",
          "trunk",
          "--authority",
          "publish",
          "--workspace",
          workspace,
          "--branch",
          branch,
          "--previously-published-base",
          base,
          "--target-ref",
          `refs/heads/${session.target}`,
          "--remote",
          session.remote,
          "--repo",
          "terryyin/open-dough",
          "--host",
          "codex",
          "--landing-context",
          landingContext,
        ],
        {
          cwd: workspace,
          encoding: "utf8",
          env: {
            ...process.env,
            DOUGH_CI_MAILBOX_ROOT: join(origin.machine, "mailboxes"),
          },
        },
      ),
    ),
  );
  expect(publication).toMatchObject({
    ok: true,
    suffixBase: base,
    receipt: { sha: candidate },
  });
  expect(originMain()).toBe(candidate);
  expect(
    (await keptRecord(dashboard, reporting.reference))?.landing,
  ).toMatchObject({
    identity,
    reference: reporting.reference,
    base,
    revision: candidate,
  });

  // The unfinished report reaches the bound native record.
  const message = "Story wrap-up is pending.";
  const messageFile = join(origin.machine, "pending-wrap-up.txt");
  writeFileSync(messageFile, message);
  const result = await reportingChild(
    `${command} --outcome unfinished --message-file ${quote(messageFile)}`,
    origin.machine,
  );
  expect(result.ok, result.stderr).toBe(true);
  expect(
    completionReceiptSchema.parse(JSON.parse(result.stdout)),
  ).toMatchObject({
    state: "recorded",
    session: { host: "codex", sessionId: native.threadId },
    reference: reporting.reference,
    outcome: "unfinished",
    message,
  });

  // Deletion revokes the handoff.
  Object.assign(native, { readError: true });
  const deleted = await deleteRecord(dashboard, {
    source: record.request.source,
    host: "codex",
    session: native.threadId,
  });
  expect(JSON.parse(deleted.body)).toEqual({ kind: "deleted" });
  expect(probeHandoff()).toBe("");
});
