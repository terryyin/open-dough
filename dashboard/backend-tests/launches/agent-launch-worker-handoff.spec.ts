// The persisted worker keeps a second owner out before the start script's note
// and between the script's exit and the native worker's replacement.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import * as completionReporting from "../../server/completionReporting.ts";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";
import type { LaunchHost } from "../../server/launchHosts.ts";
import { attemptRun } from "../../server/launchRun.ts";
import type { started } from "../../server/launchStart.ts";
import { localFolder } from "../../server/localFolder.ts";
import { StartProgress } from "../../server/startProgress.ts";
import { startOf } from "../../server/startWorkflows.ts";
import { defaultSessionPolicy } from "../../src/agentLaunch.ts";

function held() {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { released, release };
}

test("a live recorded server refuses a second owner before the script note and after the script exits", async () => {
  const story = { identity: "SEED-001#handoff", title: "Hand off a worker" };
  const source = makeMe.aPublishedSource.openDough.please();
  const request = makeMe.aLaunchRequest
    .executing({ ...story, source: source.id })
    .please();
  const folder = mkdtempSync(path.join(tmpdir(), "dough-worker-handoff-"));
  const first = new LaunchAttemptOwner();
  const second = new LaunchAttemptOwner();
  const scriptReady = held();
  const beforeScript = held();
  const nativeKeepReady = held();
  const afterExit = held();
  onTestFinished(async () => {
    beforeScript.release();
    afterExit.release();
    first.close();
    second.close();
    try {
      await first.drain();
    } finally {
      vi.restoreAllMocks();
      rmSync(folder, { recursive: true, force: true });
    }
  });
  const machine = (await makeMe.aLaunchMachine)
    .checkingOut(folder)
    .attachingIn(folder)
    .holdingKeeps({
      matching: (attempt) => attempt.worker?.step === "launch",
      reach: nativeKeepReady.release,
      released: afterExit.released,
    })
    .please();

  const workspace = localFolder(folder);
  const workflow = startOf("execution");
  const { start, session } = makeMe.aLaunchRecord
    .executing(story)
    .onStoryBranch({ workspace: workspace.shown, branch: "claude/handoff" })
    .inClaudeSession({ sessionId: "handoff-session" })
    .please();
  assert(start !== undefined && "publishedSha" in start);
  assert(workflow !== undefined);
  let scriptPid: number | undefined;
  const startWorkflow: typeof started = async (
    ...[, , , , , , , noteWorker]
  ) => {
    scriptReady.release();
    await beforeScript.released;
    const script = spawn(process.execPath, ["-e", ""], { stdio: "ignore" });
    const exited = once(script, "exit");
    assert(script.pid !== undefined);
    scriptPid = script.pid;
    await noteWorker?.(script.pid);
    await exited;
    return {
      kind: "established",
      workflow,
      policy: defaultSessionPolicy,
      handoff: { established: { start } },
      workspace,
    };
  };
  vi.spyOn(completionReporting, "reportingContext").mockImplementation(
    (attempt) =>
      Promise.resolve({
        reporting: {
          origin: "http://127.0.0.1:4173",
          reference: attempt.id,
          command: "report completion",
        },
      }),
  );
  const launch = vi.fn<LaunchHost["launch"]>(() =>
    Promise.resolve({
      kind: "launched",
      session,
      sessionState: makeMe.aSessionState.unknown().please(),
    }),
  );
  const recover = vi.fn<NonNullable<LaunchHost["recover"]>>(() => {
    throw new Error("Unexpected recovery.");
  });
  const progress = new StartProgress();
  const run: AttemptRun = (own, notes) =>
    attemptRun(source, own, {
      progress,
      notes,
      doneMarks: { reported: vi.fn() },
      native: () => ({ launch, recover }),
      machine,
      start: startWorkflow,
    });
  const competitor = vi.fn<AttemptRun>(() => {
    throw new Error("Unexpected competing dispatch.");
  });

  const accepted = await first.accept(request, run, undefined, machine);
  assert.equal(accepted.kind, "accepted");
  const { id } = accepted.attempt;
  const refusesBoth = async (pid: number) => {
    expect((await second.attempts(machine)).attempts).toMatchObject([
      {
        id,
        owned: false,
        running: true,
        worker: { pid, serverPid: process.pid, step: "start" },
      },
    ]);
    expect(
      await second.continueAttempt(
        source.id,
        id,
        () => Promise.resolve(undefined),
        competitor,
        machine,
      ),
    ).toMatchObject({
      kind: "uncertain",
      explanation: expect.stringContaining("already running") as unknown,
    });
    expect(
      await second.accept(request, competitor, undefined, machine),
    ).toMatchObject({ kind: "failed", reason: "already-starting" });
  };

  await scriptReady.released;
  await refusesBoth(process.pid);
  beforeScript.release();

  await nativeKeepReady.released;
  const exitedPid = scriptPid;
  assert(exitedPid !== undefined);
  expect(() => process.kill(exitedPid, 0)).toThrow();
  await refusesBoth(exitedPid);
  expect(launch).not.toHaveBeenCalled();
  afterExit.release();

  await first.drain();
  expect(launch).toHaveBeenCalledTimes(1);
  expect(competitor).not.toHaveBeenCalled();
  const [settled] = (await second.attempts(machine)).attempts;
  expect(settled).toMatchObject({
    id,
    running: false,
    outcome: { kind: "launched" },
  });
  expect(settled?.worker).toBeUndefined();
});
