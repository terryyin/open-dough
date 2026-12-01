// Competing starts at the Codex startup boundary.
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
import { NativeDoneMarks } from "../../server/doneMarks.ts";
import { installedSkillPath } from "../../server/launchHosts.ts";
import { withSelectedOptions } from "../../server/launchOptions.ts";
import { localFolder } from "../../server/localFolder.ts";
import type { LaunchMachine } from "../../server/launchPreAcceptance.ts";
import type { Started } from "../../server/launchStart.ts";
import { startStore } from "../../server/startStore.ts";
import type { AgentLaunchRequest } from "../../src/agentLaunch.ts";
import {
  installFakeCodex,
  type FakeCodex,
} from "../../test-support/support/fakeCodex.ts";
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
const launched = { kind: "launched" };
const adHoc = (instruction: string) =>
  makeMe.aLaunchRequest.adHoc({ host: "codex", instruction }).please();
const instructed = adHoc("Investigate.");
const story = { ...storyA, host: "codex" as const };

let origin: StartOrigin;
let native: FakeCodex;
let launches: AgentLaunches;
let marks: NativeDoneMarks;
let machine: LaunchMachine;
let entered: ReturnType<typeof cue>;
let releaseStart: ReturnType<typeof cue>;

function cue() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(async () => {
  origin = await startOrigin(repository, { host: "codex" });
  native = await installFakeCodex(origin.machine, process.env.PATH ?? "", true);
  for (const [key, value] of Object.entries(native.env)) vi.stubEnv(key, value);
  machine = (await makeMe.aLaunchMachine)
    .checkingOut(origin.project)
    .attachingIn(origin.machine)
    .please();
  const home = path.join(origin.machine, "home");
  const refinement = startStore("refinement", home);
  machine.keptStart = vi.fn((project: string, id: string) =>
    refinement.kept(project, id),
  );
  machine.startStore = vi.fn(() => refinement);
  entered = cue();
  releaseStart = cue();
  marks = new NativeDoneMarks({
    terminals: { withAttachment: vi.fn(), endAttachments: vi.fn() },
    hostFor: () => undefined,
    reportingFolder: () => localFolder(origin.machine),
  });
  launches = new AgentLaunches(marks, undefined, undefined, machine, holdStart);
});

async function holdStart(): Promise<Started> {
  entered.resolve();
  await releaseStart.promise;
  const { identity } = story;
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
  native.hold = false;
  native.release();
  launches.close();
  await launches.drain();
  await marks.close();
  await native.close();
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

const creations = () =>
  native.calls.filter(({ method }) => method === "thread/start");
const turns = () =>
  native.calls.filter(({ method }) => method === "turn/start");

async function held(request: AgentLaunchRequest) {
  const id = await started(request);
  await entered.promise;
  return id;
}

function holdNativeInput() {
  const dispatched = cue();
  native.hold = true;
  native.beforeInput = dispatched.resolve;
  return dispatched.promise;
}

async function launchedOnce(id: string, turnCount = 1) {
  expect(await settled(id)).toMatchObject(launched);
  expect(creations()).toHaveLength(1);
  expect(turns()).toHaveLength(turnCount);
  const kept = await records();
  expect(kept).toHaveLength(1);
  expect(kept[0]).not.toHaveProperty("preparation");
  return kept[0];
}

async function rejectDuplicateWhileHeld(request: AgentLaunchRequest) {
  const id = await held(request);
  expect(await accept(request)).toEqual(duplicate);
  expect(creations()).toHaveLength(0);
  expect(turns()).toHaveLength(0);
  releaseStart.resolve();
  return id;
}

async function expectNativeDuplicate(id: string, request: AgentLaunchRequest) {
  expect(await accept(request)).toEqual(duplicate);
  native.release();
  return launchedOnce(id);
}

test.each([
  { subject: "instruction", request: instructed, turnCount: 1 },
  { subject: "blank", request: adHoc(""), turnCount: 0 },
])(
  "overlapping Codex $subject starts dispatch only once",
  async ({ request, turnCount }) => {
    await launchedOnce(await rejectDuplicateWhileHeld(request), turnCount);
  },
);

test("an overlapping start-less Codex story dispatches only once", async () => {
  const folder = localFolder(origin.project);
  const skill = "dough-story-refinement";
  const scripts = installedSkillPath("codex", folder, skill, "scripts");
  rmSync(path.join(scripts, "preparation-assignment.mjs"));
  launches.close();
  launches = new AgentLaunches(marks, undefined, undefined, machine);
  const request = makeMe.aLaunchRequest.refining(story).please();
  const dispatched = holdNativeInput();
  const first = await started(request);
  await dispatched;
  await expectNativeDuplicate(first, request);
  expect(machine.startStore).toHaveBeenCalledExactlyOnceWith("refinement");
});

test("changed Codex choices cannot bypass an in-flight launch", async () => {
  const instruction = "Original intent.";
  const request = makeMe.aLaunchRequest
    .refining(story)
    .withInstruction(instruction)
    .please();
  const changed = makeMe.aLaunchRequest
    .refining({ ...story, title: "Changed title" })
    .withInstruction("Changed intent.")
    .withOptions(["--explore"])
    .please();
  const folder = localFolder(origin.project);
  const selected = await withSelectedOptions(changed, folder);
  const dispatched = holdNativeInput();
  const first = await held(request);
  const { id } = source;
  const { identity } = story;
  expect(machine.keptStart).toHaveBeenCalledWith(id, identity, "refinement");
  releaseStart.resolve();
  await dispatched;
  const record = await expectNativeDuplicate(first, selected);
  expect(record).toMatchObject({ request });
  expect(turns()[0]?.params.input).toContainEqual(
    expect.objectContaining({
      text: expect.stringContaining(instruction) as unknown,
    }),
  );
});

test("Codex releases the gate while native work continues", async () => {
  const first = await rejectDuplicateWhileHeld(instructed);
  const session = { host: "codex" };
  const firstInput = { state: "confirmed" };
  expect(await settled(first)).toMatchObject({ ...launched, session });
  expect(await records()).toMatchObject([{ firstInput }]);
  expect(native.sockets.size).toBeGreaterThan(0);
  native.threadId = "second-native-thread";
  expect(await settled(await started(instructed))).toMatchObject(launched);
  expect(await records()).toHaveLength(2);
  expect(creations()).toHaveLength(2);
  expect(turns()).toHaveLength(2);
});

test("Codex native refusal releases the gate for a retry", async () => {
  native.refuseCreation = true;
  releaseStart.resolve();
  expect(await settled(await started(instructed))).toMatchObject({
    kind: "failed",
    reason: "refused",
  });
  native.refuseCreation = false;
  expect(await settled(await started(instructed))).toMatchObject(launched);
  expect(await records()).toHaveLength(1);
  expect(creations()).toHaveLength(2);
  expect(turns()).toHaveLength(1);
});
