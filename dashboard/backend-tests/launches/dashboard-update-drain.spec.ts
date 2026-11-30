// An update drain closes launch admission and waits for the accepted launch's
// published start, native confirmation and durable outcome.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { setImmediate } from "node:timers/promises";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { AgentLaunches } from "../../server/agentLaunches.ts";
import * as baseCi from "../../server/baseCiJudgment.ts";
import * as completionReporting from "../../server/completionReporting.ts";
import { NativeDoneMarks } from "../../server/doneMarks.ts";
import { launchHost } from "../../server/launchHosts.ts";
import type { started } from "../../server/launchStart.ts";
import { localFolder, machineFolder } from "../../server/localFolder.ts";
import { startOf } from "../../server/startWorkflows.ts";
import { defaultSessionPolicy } from "../../src/agentLaunch.ts";

type Hold = {
  readonly reached: Promise<void>;
  readonly reach: () => void;
  readonly released: Promise<void>;
  readonly release: () => void;
};

function hold(): Hold {
  let reach = () => {};
  let release = () => {};
  const reached = new Promise<void>((resolve) => {
    reach = resolve;
  });
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { reached, reach, released, release };
}

test("update drain closes admission and waits through published start and durable native confirmation", async () => {
  const story = { identity: "SEED-001#update-drain", title: "Drain a launch" };
  const source = makeMe.aPublishedSource.openDough.please();
  const request = makeMe.aLaunchRequest
    .executing({ ...story, source: source.id })
    .please();
  const folder = mkdtempSync(path.join(tmpdir(), "dough-update-drain-"));
  const admission = hold();
  const publication = hold();
  const confirmation = hold();
  const outcomeWrite = hold();
  const machine = (await makeMe.aLaunchMachine)
    .checkingOut(folder)
    .attachingIn(folder)
    .holdingKeeps(admission, { ...outcomeWrite, carrying: "outcome" })
    .please();
  const marks = new NativeDoneMarks({
    terminals: { withAttachment: vi.fn(), endAttachments: vi.fn() },
    hostFor: () => undefined,
    reportingFolder: machineFolder,
  });
  const workspace = localFolder(folder);
  const workflow = startOf("execution");
  const { start, session } = makeMe.aLaunchRecord
    .executing(story)
    .onStoryBranch({ workspace: workspace.shown, branch: "claude/drain" })
    .inClaudeSession({ sessionId: "drain-session" })
    .please();
  assert(start !== undefined && "publishedSha" in start);
  assert(workflow !== undefined);
  vi.spyOn(baseCi, "judgeBranchCi").mockResolvedValue({
    state: "pass",
    revision: start.publishedSha,
    subject: "Drained base",
    laterWithoutResult: 0,
  });
  const establish = vi.fn<typeof started>(async () => {
    publication.reach();
    await publication.released;
    return {
      kind: "established",
      workflow,
      policy: defaultSessionPolicy,
      handoff: { established: { start } },
      workspace,
    };
  });
  const launches = new AgentLaunches(
    marks,
    undefined,
    undefined,
    machine,
    establish,
  );
  onTestFinished(async () => {
    for (const each of [admission, publication, confirmation, outcomeWrite])
      each.release();
    launches.close();
    try {
      await launches.drain();
      await marks.close();
    } finally {
      vi.restoreAllMocks();
      rmSync(folder, { recursive: true, force: true });
    }
  });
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
  const host = launchHost("claude");
  assert(host !== undefined);
  const launchNative = vi.spyOn(host, "launch").mockImplementation(async () => {
    confirmation.reach();
    await confirmation.released;
    return { kind: "launched", session, sessionState: { kind: "unknown" } };
  });

  const acceptance = launches.accept(source, request, "http://127.0.0.1:4173");
  await admission.reached;
  let drained = false;
  const drain = launches.drain().then(() => {
    drained = true;
  });
  await expect(launches.accept(source, request)).rejects.toMatchObject({
    status: 503,
  });
  expect(drained).toBe(false);
  expect(await machine.attempts.keptAttempts()).toEqual([]);
  expect(establish).not.toHaveBeenCalled();
  admission.release();
  const accepted = await acceptance;
  assert.equal(accepted.kind, "accepted");
  const { id } = accepted.attempt;
  await expect(launches.continueAttempt(source, id)).rejects.toMatchObject({
    status: 503,
  });

  await publication.reached;
  expect(drained).toBe(false);
  expect(await machine.attempts.keptAttempts()).toMatchObject([
    { id, publication: { kind: "unknown" } },
  ]);
  expect(launchNative).not.toHaveBeenCalled();
  publication.release();
  await confirmation.reached;
  expect(drained).toBe(false);
  expect(await machine.attempts.keptAttempts()).toMatchObject([
    { id, publication: { kind: "published", revision: start.publishedSha } },
  ]);
  expect(await machine.attempts.keptRecords(source.id)).toEqual([]);
  confirmation.release();
  await outcomeWrite.reached;
  await setImmediate();
  expect(drained).toBe(false);
  expect((await machine.attempts.keptAttempts())?.[0]?.outcome).toBeUndefined();
  expect(await machine.attempts.keptRecords(source.id)).toMatchObject([
    { session },
  ]);
  outcomeWrite.release();

  await drain;
  expect(await machine.attempts.keptAttempts()).toMatchObject([
    {
      id,
      outcome: {
        kind: "launched",
        session: { host: "claude", sessionId: session.sessionId },
      },
    },
  ]);
  expect(await machine.attempts.keptRecords(source.id)).toMatchObject([
    { session },
  ]);
  expect(establish).toHaveBeenCalledTimes(1);
  expect(launchNative).toHaveBeenCalledTimes(1);
});
