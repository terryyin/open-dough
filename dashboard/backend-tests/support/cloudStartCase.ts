// A machine taking cloud launch requests through the real acceptance and fresh
// published reads, with a run that submits nothing.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, vi } from "vitest";
import { storyA } from "../../../Distribution/tests/support/queued-repository.mjs";
import { acceptLaunchRequest } from "../../server/agentLaunchAccept.ts";
import { admittedLaunchRequest } from "../../server/agentLaunchAdmission.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import {
  endFakeGh,
  fakeGhEnv,
  installFakeGh,
} from "../../test-support/support/fakeGh.ts";
import { startFakeGitHub } from "../../test-support/support/fakeGitHub.ts";
import { serveOriginBaseCi } from "../../test-support/support/serveOriginBaseCi.ts";
import { originState } from "../../test-support/support/startOrigin.ts";
import { cloudSubmissionCase, source } from "./cloudSubmissionCase.ts";

type Workflow = "execution" | "refinement";
export type CloudHost = "claude" | "codex" | "cursor";

export const cloudRequest = (
  workflow: Workflow,
  host: CloudHost = "codex",
) => ({
  source: source.id,
  identity: storyA.identity,
  title: storyA.title,
  workflow,
  host,
  location: "cloud",
});

export async function cloudStart(
  repository?: Parameters<typeof cloudSubmissionCase>[0],
  host: CloudHost = "codex",
) {
  // Before the machine's deep temporary directory, too long for its socket.
  const ghRoot = mkdtempSync(path.join(tmpdir(), "dough-cloud-gh-"));
  const gh = installFakeGh(ghRoot);
  const machine = await cloudSubmissionCase(
    repository,
    host === "claude" ? "claude" : "codex",
  );
  const owner = new LaunchAttemptOwner();
  const refresh = new ProjectRefresh();
  onTestFinished(async () => {
    owner.close();
    await owner.drain();
    await refresh.close();
  });
  const github = await startFakeGitHub();
  serveOriginBaseCi(github, machine.origin);
  onTestFinished(async () => {
    await endFakeGh(gh);
    await github.close();
    rmSync(ghRoot, { recursive: true, force: true });
  });
  for (const [name, value] of Object.entries(fakeGhEnv(gh, github.url)))
    vi.stubEnv(name, value);
  const run = vi.fn<AttemptRun>(() =>
    Promise.resolve({
      kind: "failed",
      reason: "refused",
      explanation: "This case submits nothing.",
    }),
  );
  const start = (workflow: Workflow = "execution", extra: object = {}) =>
    acceptLaunchRequest(
      owner,
      source,
      admittedLaunchRequest({ ...cloudRequest(workflow, host), ...extra }),
      run,
      () => Promise.reject(new Error("Nothing is retained here.")),
      refresh,
    );
  return { ...machine, owner, run, start };
}

type CloudStart = Awaited<ReturnType<typeof cloudStart>>;

export async function expectAdmission(
  { pin, run, start }: CloudStart,
  ...request: Parameters<CloudStart["start"]>
) {
  expect(await start(...request)).toMatchObject({ kind: "accepted" });
  expect(run).toHaveBeenCalledOnce();
  expect(run.mock.calls[0]?.[0].request).toMatchObject({
    identity: storyA.identity,
    location: "cloud",
    cloudRevision: pin,
  });
}

export async function expectRefusal(
  { origin, run, start }: CloudStart,
  reason: string,
  ...request: Parameters<CloudStart["start"]>
) {
  const before = await originState(origin);
  expect(await start(...request)).toMatchObject({
    kind: "failed",
    reason: "start-refused",
    explanation: expect.stringContaining(reason) as string,
  });
  expect(run).not.toHaveBeenCalled();
  expect(await originState(origin)).toEqual(before);
}
