// A follow-up still running on one server is answered by a second server
// after its source record is gone. The second server starts nothing.
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { acceptLaunchRequest } from "../../server/agentLaunchAccept.ts";
import { admittedLaunchRequest } from "../../server/agentLaunchAdmission.ts";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";
import { keptSession } from "../../server/launchRecordStore.ts";
import {
  preContinuationAnswer,
  type LaunchMachine,
} from "../../server/launchPreAcceptance.ts";
import { StartProgress } from "../../server/startProgress.ts";
import type { AgentLaunchRequest } from "../../src/agentLaunch.ts";
import type { PublishedSource } from "../../src/publishedSource.ts";
import {
  doneFollowUpSession,
  followUpStart,
  sessionContextInput,
} from "./followUpAttemptIdentity.ts";
import { runUntilOwnerCloses } from "./runUntilOwnerCloses.ts";

const storyIdentity = "SEED-A#running";
const runningExplanation =
  "This start is already running on this machine. Wait for its result; nothing new was started.";

// One server's Start: its follow-up reads its session from the machine.
function serverOn(machine: LaunchMachine, project: PublishedSource) {
  const owner = new LaunchAttemptOwner();
  const run = vi.fn<AttemptRun>(runUntilOwnerCloses);
  const progress = new StartProgress();
  const refresh = new ProjectRefresh();
  const accept = (request: AgentLaunchRequest) =>
    acceptLaunchRequest(
      owner,
      project,
      admittedLaunchRequest(request),
      run,
      (id) =>
        owner.continueAttempt(
          project.id,
          id,
          (kept) =>
            preContinuationAnswer(
              project,
              id,
              kept,
              progress,
              refresh,
              machine,
            ),
          run,
          machine,
        ),
      refresh,
      undefined,
      machine,
      {
        ...sessionContextInput(project.id, [], storyIdentity),
        keptSession: (sourceId, session) =>
          keptSession(sourceId, session, machine.attempts),
      },
    );
  onTestFinished(async () => {
    owner.close();
    await owner.drain();
    await refresh.close();
  });
  return { accept, effects: () => run.mock.calls.length };
}

test("answers uncertain for a follow-up still running on another server after its source record is gone", async () => {
  const checkout = mkdtempSync(path.join(tmpdir(), "dough-follow-up-cross-"));
  onTestFinished(() => {
    rmSync(checkout, { recursive: true, force: true });
  });
  const project = makeMe.aPublishedSource.openDough.please();
  const source = doneFollowUpSession(
    project.id,
    "Check the cache again",
    "running-source",
    { message: "Restored the cache key." },
    storyIdentity,
  );
  const request = followUpStart(
    project.id,
    makeMe.aFollowUp.ofSession(source).please(),
  );
  const records = { text: JSON.stringify({ [project.id]: [source] }) };
  const machine = (await makeMe.aLaunchMachine)
    .checkingOut(checkout)
    .attachingIn(checkout)
    .withRecordDocument(records)
    .please();
  const running = serverOn(machine, project);
  const second = serverOn(machine, project);

  const started = await running.accept(request);
  assert(started.kind === "accepted");
  expect(running.effects()).toBe(1);

  records.text = JSON.stringify({ [project.id]: [] });
  expect(await machine.attempts.keptRecords(project.id)).toEqual([]);

  expect(await second.accept(request)).toMatchObject({
    kind: "uncertain",
    reason: "unconfirmed",
    explanation: runningExplanation,
  });
  expect(second.effects()).toBe(0);
  expect(running.effects()).toBe(1);
  const kept = await machine.attempts.keptAttempts();
  expect(kept?.map((attempt) => attempt.id)).toEqual([started.attempt.id]);
});
