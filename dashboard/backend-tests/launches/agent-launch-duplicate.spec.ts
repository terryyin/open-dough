// Competing starts at the Claude startup boundary.
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  queuedReadyRepository,
  storyA,
} from "../../../Distribution/tests/support/queued-repository.mjs";
import { AgentLaunches } from "../../server/agentLaunches.ts";
import { claudeHost } from "../../server/claudeHost.ts";
import { admitLaunchSettings } from "../../server/launchSettingsAdmission.ts";
import { NativeDoneMarks } from "../../server/doneMarks.ts";
import { installedSkillPath } from "../../server/launchHosts.ts";
import { withSelectedOptions } from "../../server/launchOptions.ts";
import { localFolder } from "../../server/localFolder.ts";
import type { LaunchMachine } from "../../server/launchPreAcceptance.ts";
import type { Started } from "../../server/launchStart.ts";
import { startStore } from "../../server/startStore.ts";
import type { AgentLaunchRequest } from "../../src/agentLaunch.ts";
import {
  installFakeClaude,
  type FakeClaudeControls,
} from "../../test-support/support/fakeClaude.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";

const repository = queuedReadyRepository().please();
const source = makeMe.aPublishedSource.openDough.please();
const duplicate = {
  kind: "uncertain",
  reason: "unconfirmed",
  explanation:
    "This launch is already being reconciled or submitted. Wait for its result; no duplicate input or conversation was created.",
};
const adHoc = (instruction: string) =>
  makeMe.aLaunchRequest.adHoc({ instruction }).please();
const instructed = adHoc("Investigate.");

let origin: StartOrigin;
let native: FakeClaudeControls;
let launches: AgentLaunches;
let marks: NativeDoneMarks;
let machine: LaunchMachine;
let enterStart: () => void;
let releaseStart: ReturnType<typeof cue>;

function cue() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(async () => {
  origin = await startOrigin(repository);
  const wiring = { binDir: origin.machine, path: process.env.PATH ?? "" };
  const fixture = installFakeClaude(origin.machine, wiring, {});
  native = fixture.controls;
  for (const [key, value] of Object.entries(fixture.env))
    if (key !== "HOME") vi.stubEnv(key, value);
  machine = (await makeMe.aLaunchMachine)
    .checkingOut(origin.project)
    .attachingIn(origin.machine)
    .please();
  const refinement = startStore("refinement", native.home);
  machine.keptStart = vi.fn((project: string, id: string) =>
    refinement.kept(project, id),
  );
  machine.startStore = vi.fn(() => refinement);
  enterStart = () => {};
  releaseStart = cue();
  marks = new NativeDoneMarks({
    terminals: { withAttachment: vi.fn(), endAttachments: vi.fn() },
    hostFor: () => undefined,
    reportingFolder: () => localFolder(origin.machine),
  });
  launches = new AgentLaunches(marks, undefined, undefined, machine, holdStart);
});

async function holdStart(): Promise<Started> {
  enterStart();
  await releaseStart.promise;
  const { identity } = storyA;
  const revision = origin.revision("base");
  return {
    kind: "session",
    handoff: { established: {} },
    workspace: localFolder(origin.project),
    publication: { kind: "published", identity, revision },
  };
}

afterEach(async () => {
  releaseStart.resolve();
  native.releaseHeldClaude();
  launches.close();
  await launches.drain();
  await marks.close();
  vi.unstubAllEnvs();
  origin.cleanup();
});

const accept = (request: AgentLaunchRequest) =>
  launches.accept(source, request, "http://127.0.0.1:4173");
const records = () => machine.attempts.keptRecords(source.id);

async function started(request: AgentLaunchRequest) {
  const accepted = await accept(request);
  assert(accepted.kind === "accepted");
  return accepted.attempt.id;
}

async function settled(id: string) {
  for (let seen: number | undefined; ;) {
    const { attempt } = await launches.changed(id, 4_000, seen);
    if (!attempt?.running) return attempt?.outcome;
    assert(attempt.changes !== seen, "The accepted launch did not settle.");
    seen = attempt.changes;
  }
}

async function held(request: AgentLaunchRequest) {
  const entered = cue();
  enterStart = entered.resolve;
  const id = await started(request);
  await entered.promise;
  return id;
}

async function expectLaunched(id: string) {
  expect(await settled(id)).toMatchObject({ kind: "launched" });
}

async function launchedOnce(id: string) {
  await expectLaunched(id);
  expect(native.claudeLaunches()).toHaveLength(1);
  const kept = await records();
  expect(kept).toHaveLength(1);
  expect(kept[0]).not.toHaveProperty("preparation");
  return kept[0];
}

async function rejectDuplicateWhileHeld(request: AgentLaunchRequest) {
  const id = await held(request);
  expect(await accept(request)).toEqual(duplicate);
  expect(native.claudeLaunches()).toHaveLength(0);
  releaseStart.resolve();
  return id;
}

async function expectNativeDuplicate(id: string, request: AgentLaunchRequest) {
  await expect.poll(() => native.claudeLaunches()).toHaveLength(1);
  expect(await accept(request)).toEqual(duplicate);
  native.releaseHeldClaude();
  return launchedOnce(id);
}

test("overlapping Claude instruction starts dispatch only once", async () => {
  await launchedOnce(await rejectDuplicateWhileHeld(instructed));
  expect(native.claudeLaunches()[0]?.instruction).toContain("Investigate.");
});

test("overlapping Claude blanks dispatch once without input", async () => {
  await launchedOnce(await rejectDuplicateWhileHeld(adHoc("")));
  expect(native.claudeLaunches()[0]).not.toHaveProperty("instruction");
});

test("a start-less Claude story still dispatches only once", async () => {
  const folder = localFolder(origin.project);
  const skill = "dough-story-refinement";
  const scripts = installedSkillPath("claude", folder, skill, "scripts");
  rmSync(path.join(scripts, "preparation-assignment.mjs"));
  launches.close();
  launches = new AgentLaunches(marks, undefined, undefined, machine);
  native.claudeScenario("held");
  const request = makeMe.aLaunchRequest.refining(storyA).please();
  await expectNativeDuplicate(await started(request), request);
  expect(machine.startStore).toHaveBeenCalledExactlyOnceWith("refinement");
});

test("changed Claude choices cannot bypass an in-flight launch", async () => {
  const instruction = "Original intent.";
  const request = makeMe.aLaunchRequest
    .refining(storyA)
    .withInstruction(instruction)
    .please();
  const changed = makeMe.aLaunchRequest
    .refining({ ...storyA, title: "Changed title" })
    .withInstruction("Changed intent.")
    .withOptions(["--explore"])
    .requestingModel("opus")
    .please();
  await admitLaunchSettings(changed, claudeHost);
  native.claudeScenario("held");
  const folder = localFolder(origin.project);
  const selected = await withSelectedOptions(changed, folder);
  const first = await held(request);
  const { identity: id } = storyA;
  expect(machine.keptStart).toHaveBeenCalledWith(source.id, id, "refinement");
  releaseStart.resolve();
  const record = await expectNativeDuplicate(first, selected);
  expect(record).toMatchObject({ request });
  expect(native.claudeLaunches()[0]?.instruction).toContain(instruction);
});

test("Claude releases the gate while native work continues", async () => {
  const first = await rejectDuplicateWhileHeld(instructed);
  const session = { host: "claude" };
  expect(await settled(first)).toMatchObject({ kind: "launched", session });
  expect(await records()).toMatchObject([{ session }]);
  expect(native.claudeListing()[0]).toMatchObject({ state: "working" });
  await expectLaunched(await started(instructed));
  expect(await records()).toHaveLength(2);
  expect(native.claudeLaunches()).toHaveLength(2);
});

test("Claude native refusal releases the gate for a retry", async () => {
  native.claudeScenario("refused");
  releaseStart.resolve();
  expect(await settled(await started(instructed))).toMatchObject({
    kind: "failed",
    reason: "refused",
  });
  native.claudeScenario("launched");
  await expectLaunched(await started(instructed));
  expect(await records()).toHaveLength(1);
  expect(native.claudeLaunches()).toHaveLength(2);
});

test("Claude holds two distinct instructions independently", async () => {
  const subjects = ["First subject.", "Second subject."];
  const attempts: string[] = [];
  for (const instruction of subjects) {
    attempts.push(await held(adHoc(instruction)));
  }
  expect(native.claudeLaunches()).toHaveLength(0);
  releaseStart.resolve();

  for (const id of attempts) await expectLaunched(id);
  const instructions = native.claudeLaunches().map((call) => call.instruction);
  expect(instructions).toHaveLength(2);
  for (const subject of subjects)
    expect(instructions.some((input) => input?.includes(subject))).toBe(true);
  expect(await records()).toHaveLength(2);
});
