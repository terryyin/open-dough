import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { storyA } from "../../../Distribution/tests/support/queued-repository.mjs";
import type { CloudSubmission } from "../../server/cloudSubmission.ts";
import { codexHost } from "../../server/codexHost.ts";
import { launchCloud } from "../../server/hosts/codex/cloud.ts";
import type { LaunchRecording } from "../../server/launchRecording.ts";
import { admitLaunchSettings } from "../../server/launchSettingsAdmission.ts";

const source = makeMe.aPublishedSource.openDough.please();
const thread = "aaaa1111-2222-4777-8666-000000112233";
const handoff = "Work from the published revision.";
const prefix = ["exec", "--cloud", "--json"];
let folder: string;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "dough-cloud-submit-"));
  vi.stubEnv("PATH", `${folder}:${process.env["PATH"] ?? ""}`);
  return () => {
    vi.unstubAllEnvs();
    rmSync(folder, { recursive: true, force: true });
  };
});

function useCodex(body: string) {
  writeFileSync(
    path.join(folder, "codex"),
    `#!/usr/bin/env node
const fs = require("node:fs");
fs.appendFileSync("calls", JSON.stringify(process.argv.slice(2)) + "\\n");
const emit = (event) => console.log(JSON.stringify(event));
${body}
`,
    { mode: 0o755 },
  );
}

const submission = (): CloudSubmission => ({
  instruction: handoff,
  checkout: {
    path: folder,
    heldUntil: () => {},
    keep: () => {},
    release: () => Promise.resolve(),
  },
});

function submissions(): unknown[] {
  return readFileSync(path.join(folder, "calls"), "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as unknown);
}

const reportThread = `emit({ type: "thread.started", thread_id: ${JSON.stringify(thread)} });`;
const acknowledge = `emit({ type: "turn.started" });`;

function requestWithSettings(model?: string, effort?: string) {
  const builder = makeMe.aLaunchRequest.refining({ ...storyA, host: "codex" });
  if (model !== undefined) builder.requestingModel(model);
  if (effort !== undefined) builder.withEffort(effort);
  const request = builder.please();
  if (request.workflow === "ad-hoc") throw new Error("Expected refinement");
  return { ...request, location: "cloud" as const };
}

function submit(model?: string, effort?: string) {
  const recording = {
    session: vi.fn<LaunchRecording["session"]>().mockResolvedValue(undefined),
    openingTurnFailed: vi
      .fn<LaunchRecording["openingTurnFailed"]>()
      .mockResolvedValue(undefined),
    creating: vi.fn<LaunchRecording["creating"]>(),
    refused: vi.fn<LaunchRecording["refused"]>(),
  };
  const outcome = launchCloud(
    source,
    requestWithSettings(model, effort),
    submission(),
    new AbortController().signal,
    recording,
  );
  return { outcome, recording };
}

test.each([
  ["defaults", undefined, undefined, []],
  ["model only", "gpt-6.2-astra", undefined, ["--model", "gpt-6.2-astra"]],
  ["effort only", undefined, "medium", ["--effort", "medium"]],
  [
    "both choices",
    "gpt-6.2-astra",
    "medium",
    ["--model", "gpt-6.2-astra", "--effort", "medium"],
  ],
] as const)(
  "submits %s as one cloud command",
  async (variant, model, effort, flags) => {
    useCodex(
      `${reportThread}\n${acknowledge}\nemit({ type: "turn.completed" });`,
    );
    const { outcome, recording } = submit(model, effort);

    expect(await outcome).toMatchObject({
      kind: "launched",
      session: { sessionId: thread },
    });
    const input = recording.session.mock.calls[0]?.[1].instruction;
    expect(input).toContain(`$dough-story-refinement ${storyA.identity}`);
    expect(input).toContain(handoff);
    expect(submissions(), variant).toEqual([[...prefix, ...flags, input]]);
  },
);

test("lets Cloud validate the explicit pair without re-reading the local catalog", async () => {
  const options = vi
    .fn()
    .mockRejectedValue(new Error("The local catalog is offline"));
  await admitLaunchSettings(requestWithSettings("gpt-6.2-astra", "medium"), {
    ...codexHost,
    options,
  });
  expect(options).not.toHaveBeenCalled();
});

test("reports an unsupported option as a CLI refusal before recording a thread", async () => {
  useCodex(
    `console.error("error: unexpected argument '--effort' found"); process.exitCode = 2;`,
  );
  const { outcome, recording } = submit(undefined, "medium");

  const result = await outcome;
  if (result.kind !== "failed")
    throw new Error(`Expected refusal, got ${result.kind}`);
  expect(result.reason).toBe("refused");
  expect(result.explanation).toContain("unexpected argument '--effort'");
  expect(recording.session).not.toHaveBeenCalled();
  expect(submissions()).toHaveLength(1);
});

test("preserves the original thread recovery cue when acknowledgment is lost", async () => {
  useCodex(`${reportThread}\nprocess.exitCode = 1;`);
  const { outcome, recording } = submit("gpt-6.2-astra");

  const result = await outcome;
  if (result.kind !== "uncertain")
    throw new Error(`Expected uncertainty, got ${result.kind}`);
  expect(result.reason).toBe("unconfirmed");
  expect(result.explanation).toContain(`Check ${thread} before retrying.`);
  expect(recording.session).not.toHaveBeenCalled();
  expect(submissions()).toHaveLength(1);
});
