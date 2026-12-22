// A blank Automatically land Start hands its landing to the Codex thread
// that owns it, through the installed handoff program; review and non-blank
// Starts keep no ready handoff. The managed delivery of an isolated blank
// Start is in ./agent-launch-start-session-landing-policy.spec.ts and the
// Cursor Shell hook in ./agent-launch-start-session-handoff-cursor.spec.ts.
import { renameSync } from "node:fs";
import { beforeEach, expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import type { LaunchRecord } from "../../src/agentLaunch.ts";
import { markDoneAnswerSchema } from "../../src/doneMark.ts";
import { launch, markDone } from "../../test-support/agentLaunchBoundary.ts";
import {
  startDashboardServer,
  type DashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import { launchWaitMs } from "../../test-support/support/launchWait.ts";
import {
  keptLaunchRecords,
  launchStoreFile,
} from "../../test-support/support/launchStore.ts";
import { startOrigin } from "../../test-support/support/startOrigin.ts";
import {
  landingHandoff,
  readCodexHandoff as readHandoff,
} from "../../test-support/support/startSessionLandingContext.ts";
import { launchStoryIdentity } from "../../test-support/support/unattachedLaunchAssertions.ts";

// The boundary server on a private Codex start origin; only the Codex
// transport is a fake.
let dashboard: DashboardServer;

beforeEach(async ({ onTestFinished }) => {
  const origin = await startOrigin(queuedReadyRepository().please(), {
    host: "codex",
  });
  onTestFinished(() => {
    origin.cleanup();
  });
  dashboard = await startDashboardServer({
    mode: "boundary",
    machine: origin.machine,
    projectFolders: ["open-dough"],
    launchTimeoutMs: launchWaitMs,
    codex: true,
  });
  onTestFinished(() => dashboard.close());
});

const bound = () => keptLaunchRecords(dashboard)[0] as LaunchRecord | undefined;

test("a blank Start hands Automatically land to its native conversation alone", async () => {
  const native = dashboard.codex;
  await launch(dashboard, {
    ...makeMe.aLaunchRequest.adHoc({ host: "codex" }).please(),
    policy: { workspace: "default-checkout", landing: "auto-land" },
  });
  const record = bound();
  if (!record) throw new Error("No bound launch");
  const { session, file, reporting } = landingHandoff(record);
  expect(native.calls.some(({ method }) => method === "turn/start")).toBe(
    false,
  );
  const handoff = (id?: string, ...args: string[]) =>
    readHandoff(dashboard.home, session.workspace, id, ...args);

  // The owning thread alone is handed the bound story and its reporting.
  const ready = handoff(native.threadId);
  expect(ready).toContain("- landing: auto-land");
  expect(ready).toContain(`Taken story: ${launchStoryIdentity(record)}`);
  expect(ready).toContain(`Landing context: ${file}`);
  expect(ready).toContain(
    `Dashboard reporting context:\n- project: ${record.request.source}\n- host: codex\n- launch reference: ${reporting.reference}\n- reporting command: ${reporting.command}`,
  );
  expect(handoff("other-conversation")).toBe("");
  expect(handoff()).toBe("");
  expect(handoff("other-conversation", native.threadId)).toBe("");

  // The handoff survives a parked launch store.
  const launches = launchStoreFile(dashboard);
  const parked = `${launches}.parked`;
  renameSync(launches, parked);
  try {
    expect(handoff(native.threadId)).toBe(ready);
  } finally {
    renameSync(parked, launches);
  }

  // Done revokes it.
  const done = await markDone(dashboard, {
    source: record.request.source,
    host: "codex",
    session: native.threadId,
  });
  expect(
    markDoneAnswerSchema.parse(JSON.parse(done.body)).record.doneAt,
  ).toBeDefined();
  expect(handoff(native.threadId)).toBe("");
});

const onCodex = () => makeMe.aLaunchRequest.adHoc({ host: "codex" });
for (const [start, request] of [
  [
    "a non-blank auto-land",
    onCodex()
      .withInstruction("Summarize the project")
      .withPolicy({ workspace: "isolated", landing: "auto-land" }),
  ],
  [
    "a blank review",
    onCodex().withPolicy({ workspace: "isolated", landing: "review" }),
  ],
  ["a reorder conflict", onCodex().resolvingReorderConflict()],
] as const) {
  test(`${start} Start keeps no ready handoff`, async () => {
    await launch(dashboard, request.please());
    const { session, establishedSession } = bound() ?? {};
    if (!session || !establishedSession) throw new Error("No settled Start");
    expect(
      readHandoff(
        dashboard.home,
        establishedSession.workspace,
        session.sessionId,
      ),
    ).toBe("");
  });
}
