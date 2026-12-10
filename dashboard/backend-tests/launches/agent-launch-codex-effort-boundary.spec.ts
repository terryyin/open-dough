import { mkdirSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { storyA } from "../../../Distribution/tests/support/queued-repository.mjs";
import { AgentLaunches } from "../../server/agentLaunches.ts";
import { NativeDoneMarks } from "../../server/doneMarks.ts";
import { codexHost } from "../../server/codexHost.ts";
import { machineLaunch } from "../../server/launchPreAcceptance.ts";
import { admitLaunchSettings } from "../../server/launchSettingsAdmission.ts";
import { localFolder, machineFolder } from "../../server/localFolder.ts";
import type {
  AgentLaunchRequest,
  LaunchRecord,
} from "../../src/agentLaunch.ts";
import type { FakeCodex } from "../../test-support/support/fakeCodex.ts";
import { keptLaunchRecords } from "../../test-support/support/launchStore.ts";
import { expectCodexAdHocInput } from "../../test-support/support/codexLaunch.ts";
import { installInProcessCodex } from "../support/inProcessCodex.ts";
import { reportingHome } from "../support/installedReporting.ts";

const source = makeMe.aPublishedSource.openDough.please();
const reportingOrigin = "http://127.0.0.1:4173";
const request = makeMe.aLaunchRequest.adHoc({ host: "codex" }).please();

let native: FakeCodex;
let home: string;
let marks: NativeDoneMarks;
let launches: AgentLaunches;

beforeEach(async () => {
  const { root, workspace } = reportingHome("dough-codex-effort");
  home = path.join(root, "home");
  mkdirSync(home, { recursive: true });
  native = await installInProcessCodex(root, process.env["PATH"] ?? "", true);
  for (const [key, value] of Object.entries(native.env)) vi.stubEnv(key, value);
  marks = new NativeDoneMarks({
    terminals: { withAttachment: vi.fn(), endAttachments: vi.fn() },
    hostFor: () => undefined,
    reportingFolder: machineFolder,
  });
  const checkout = localFolder(workspace);
  // The native policy cases start from an admitted story. Model-boundary
  // and installed start tests own the separate borrowed workspace guard.
  launches = new AgentLaunches(
    marks,
    undefined,
    undefined,
    { ...machineLaunch, checkout: () => checkout },
    () =>
      Promise.resolve({
        kind: "session",
        workspace: checkout,
        handoff: { established: {} },
        publication: { kind: "published", identity: storyA.identity },
      }),
  );
});

afterEach(async () => {
  launches.close();
  await launches.drain();
  await marks.close();
  await native.close();
});

async function launch(request: AgentLaunchRequest) {
  const accepted = await launches.accept(source, request, reportingOrigin);
  if (accepted.kind !== "accepted") return accepted;
  let seen = accepted.attempt.changes;
  for (;;) {
    const { attempt } = await launches.changed(
      accepted.attempt.id,
      4_500,
      seen,
    );
    if (attempt?.running === false) return attempt.outcome;
    if (attempt === undefined || attempt.changes === seen)
      throw new Error("The Codex attempt did not settle.");
    seen = attempt.changes;
  }
}

const record = () =>
  keptLaunchRecords(home).find((record) => "session" in record);

const paramsFor = (method: string) =>
  native.calls
    .filter((call) => call.method === method)
    .map(({ params }) => params);

for (const [settings, instruction] of [
  [{ model: "native-sol", effort: "ultra" }, undefined],
  [{ effort: "low" }, "Explain the build"],
  [{}, undefined],
] as const) {
  test(`independent startup ${JSON.stringify(settings)} ${instruction ?? "blank"} verifies configuration and identity before input`, async () => {
    let identityBeforeInput: LaunchRecord | undefined;
    native.beforeInput = () => {
      identityBeforeInput = record();
    };
    const response = await launch({ ...request, ...settings, instruction });
    expect(response).toMatchObject({ kind: "launched" });
    if (instruction !== undefined)
      expect(identityBeforeInput).toMatchObject({
        request: settings,
        session: { sessionId: native.threadId },
        firstInput: { state: "uncertain" },
      });
    expect(paramsFor("thread/start")).toEqual([
      {
        cwd: native.cwd,
        ...("model" in settings ? { model: settings.model } : {}),
        ...("effort" in settings
          ? { config: { model_reasoning_effort: settings.effort } }
          : {}),
      },
    ]);
    expect(record()?.request).toMatchObject(settings);
    expectCodexAdHocInput(native, instruction ?? "", record(), {
      home,
      origin: reportingOrigin,
    });
    if ("effort" in settings && !("model" in settings)) {
      expect(paramsFor("config/read")).toContainEqual({
        cwd: native.cwd,
        includeLayers: false,
      });
      expect(record()?.request).not.toHaveProperty("model");
      expect(record()?.firstInput?.state).toBe("confirmed");
    }
  });
}

for (const instruction of ["Do work", undefined]) {
  test(`effort mismatch retains identity without sendable ${instruction ?? "blank"} evidence`, async () => {
    native.effectiveEffort = "low";
    const response = await launch({
      ...request,
      model: "native-sol",
      effort: "ultra",
      instruction,
    });
    expect(response).toMatchObject({
      kind: "uncertain",
      explanation: expect.stringContaining(
        "did not confirm the requested reasoning effort",
      ) as unknown,
    });
    expect(native.calls.filter((c) => c.method === "turn/start")).toEqual([]);
    const saved = record();
    expect(saved).toMatchObject({
      request: { effort: "ultra" },
      session: { sessionId: native.threadId },
      firstInput: { state: "awaiting" },
    });
    expect(saved?.firstInput).not.toHaveProperty("instruction");
    expect(saved?.firstInput).not.toHaveProperty("intent");
  });
}

test("unsupported or stale effort refuses; unknown configured custom defaults remain usable", async () => {
  await expect(
    admitLaunchSettings(
      { ...request, model: "native-luna", effort: "ultra" },
      codexHost,
    ),
  ).rejects.toMatchObject({
    status: 400,
    message: expect.stringContaining("no longer supported") as unknown,
  });
  native.configuredModel = "native-luna";
  const inherited = await launch({ ...request, effort: "ultra" });
  expect(inherited).toMatchObject({
    kind: "failed",
    reason: "refused",
    explanation: expect.stringContaining("launch workspace's model") as unknown,
  });
  expect(native.calls.filter((c) => c.method === "thread/start")).toEqual([]);
  native.configuredModel = "custom-model";
  native.catalogError = { code: -32000, message: "Unavailable" };
  const defaults = await launch(request);
  expect(defaults).toMatchObject({ kind: "launched" });
  expect(paramsFor("thread/start")).toEqual([{ cwd: native.cwd }]);
  expect(record()?.request).not.toHaveProperty("effort");
});

test("unset configured model delegates effort-only creation then verifies the effective pair before input", async () => {
  native.configuredModel = null;
  native.effectiveModel = "native-sol";
  const response = await launch({
    ...request,
    effort: "ultra",
    instruction: "Work",
  });
  expect(response).toMatchObject({ kind: "launched" });
  expect(paramsFor("thread/start")).toEqual([
    { cwd: native.cwd, config: { model_reasoning_effort: "ultra" } },
  ]);
  expect(native.calls.filter((c) => c.method === "turn/start")).toHaveLength(1);
});
