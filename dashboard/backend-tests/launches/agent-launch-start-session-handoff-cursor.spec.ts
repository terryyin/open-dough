// A blank Automatically land Cursor Start hands its landing to the Shell
// hook of the conversation that owns it, through the installed handoff
// program; only the cursor-agent transport is a fake.
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { beforeEach, expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import type { LaunchRecord } from "../../src/agentLaunch.ts";
import { launch } from "../../test-support/agentLaunchBoundary.ts";
import {
  startDashboardServer,
  type DashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import {
  installFakeCursor,
  type FakeCursor,
} from "../../test-support/support/fakeCursor.ts";
import { launchWaitMs } from "../../test-support/support/launchWait.ts";
import { keptLaunchRecords } from "../../test-support/support/launchStore.ts";
import { startOrigin } from "../../test-support/support/startOrigin.ts";
import { landingHandoff } from "../../test-support/support/startSessionLandingContext.ts";
import { launchStoryIdentity } from "../../test-support/support/unattachedLaunchAssertions.ts";

// The boundary server on a private Cursor start origin with the fake
// cursor-agent ahead on its PATH.
let dashboard: DashboardServer;
let cursor: FakeCursor;

beforeEach(async ({ onTestFinished }) => {
  const origin = await startOrigin(queuedReadyRepository().please(), {
    host: "cursor",
  });
  onTestFinished(() => {
    origin.cleanup();
  });
  cursor = installFakeCursor();
  onTestFinished(() => {
    cursor.cleanup();
  });
  dashboard = await startDashboardServer({
    mode: "boundary",
    machine: origin.machine,
    projectFolders: ["open-dough"],
    launchTimeoutMs: launchWaitMs,
    extraEnv: cursor.env,
    pathPrefix: [cursor.binDir],
  });
  onTestFinished(() => dashboard.close());
});

test("a blank Cursor Start gives the handoff only to its native Shell hook", async () => {
  await launch(
    dashboard,
    makeMe.aLaunchRequest
      .adHoc({ host: "cursor" })
      .withPolicy({ workspace: "isolated", landing: "auto-land" })
      .please(),
  );
  const record = keptLaunchRecords(dashboard)[0] as LaunchRecord | undefined;
  if (!record) throw new Error("No Cursor session was recorded.");
  const { session, file, reporting } = landingHandoff(record);
  const script =
    ".agents/skills/dough-execute-plan/scripts/session-landing-handoff.mjs";
  const hook = (conversationId: string) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [join(session.workspace, script), "--cursor-hook"],
        {
          cwd: session.workspace,
          env: { ...process.env, HOME: dashboard.home },
          encoding: "utf8",
          input: JSON.stringify({
            cursor_version: "test",
            hook_event_name: "postToolUse",
            tool_name: "Shell",
            tool_input: { command: `node ${script}` },
            conversation_id: conversationId,
            cwd: session.workspace,
          }),
        },
      ),
    ) as { additional_context?: string };
  if (record.session.host !== "cursor") {
    throw new Error("No Cursor session was recorded.");
  }
  const saved = hook(record.session.sessionId);
  expect(saved.additional_context).toContain("- landing: auto-land");
  expect(saved.additional_context).toContain(
    `Taken story: ${launchStoryIdentity(record)}`,
  );
  expect(saved.additional_context).toContain(`Landing context: ${file}`);
  expect(saved.additional_context).toContain(
    `- reporting command: ${reporting.command}`,
  );
  expect(hook("another-conversation")).toEqual({});
});
