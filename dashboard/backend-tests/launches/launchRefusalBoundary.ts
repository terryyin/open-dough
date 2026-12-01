// The production launch answer on a request stream without starting a server,
// over a private machine home whose one configured project is open-dough. A
// refusal answers before any Start or Continue dispatch; the specs state each.
import { mkdtempSync, rmSync } from "node:fs";
import {
  IncomingMessage,
  ServerResponse,
  type IncomingHttpHeaders,
} from "node:http";
import { Socket } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { acceptLaunchRequest } from "../../server/agentLaunchAdmission.ts";
import { AgentLaunches } from "../../server/agentLaunches.ts";
import { NativeDoneMarks } from "../../server/doneMarks.ts";
import { answer } from "../../server/launchBoundaryAnswer.ts";
import { machineFolder } from "../../server/localFolder.ts";
import { MachineSessionObservation } from "../../server/machineSessionObservation.ts";
import {
  appendConfiguredProject,
  mountProjectConfiguration,
} from "../../server/projectConfiguration.ts";
import { ReviewInitialSync } from "../../server/reviewInitialSync.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";

export const host = "127.0.0.1:4173";
const origin = `http://${host}`;
export const fromDashboard: IncomingHttpHeaders = { host, origin };
export const source = makeMe.aPublishedSource.openDough.please();
export const unknownAttempt = "00000000-0000-4000-8000-000000000000";

type RequestInput = {
  readonly method?: string;
  readonly headers?: IncomingHttpHeaders;
  readonly body?: string;
};

export function launchBoundary() {
  const machine = mkdtempSync(path.join(tmpdir(), "dough-launch-refusal-"));
  vi.stubEnv("HOME", machine);
  if (process.platform === "win32") vi.stubEnv("USERPROFILE", machine);
  onTestFinished(() => {
    vi.unstubAllEnvs();
    rmSync(machine, { recursive: true, force: true });
  });
  onTestFinished(mountProjectConfiguration("development"));
  appendConfiguredProject(
    makeMe.aConfiguredProject.with({ ...source, localPath: machine }).please(),
  );

  const doneMarks = new NativeDoneMarks({
    terminals: { withAttachment: vi.fn(), endAttachments: vi.fn() },
    hostFor: () => undefined,
    reportingFolder: machineFolder,
  });
  const launches = new AgentLaunches(doneMarks);
  const start = vi.spyOn(launches, "accept").mockImplementation(() => {
    throw new Error("Unexpected Start dispatch.");
  });
  const continueAttempt = vi
    .spyOn(launches, "continueAttempt")
    .mockImplementation(() => {
      throw new Error("Unexpected Continue dispatch.");
    });
  const readSessions = vi.fn(() => {
    throw new Error("Unexpected machine session read.");
  });
  const sessions = new MachineSessionObservation(
    readSessions,
    () => Promise.resolve([]),
    { waitMs: 1, reuseMs: 0 },
  );
  const initialSync = new ReviewInitialSync(new ProjectRefresh());

  async function send(
    route: string,
    { method = "GET", headers = fromDashboard, body }: RequestInput = {},
  ) {
    const socket = new Socket();
    Object.defineProperty(socket, "remoteAddress", { value: "127.0.0.1" });
    const request = new IncomingMessage(socket);
    request.method = method;
    request.url = route;
    request.headers = headers;
    if (body !== undefined) request.push(Buffer.from(body));
    request.push(null);
    try {
      return await answer(
        request,
        new URL(route, origin),
        new ServerResponse(request),
        launches,
        doneMarks,
        sessions,
        { nudge: vi.fn() },
        initialSync,
        new ProjectRefresh(),
        { nudge: vi.fn() },
      );
    } finally {
      socket.destroy();
    }
  }

  async function expectRefusal(
    route: string,
    status: number,
    request?: RequestInput,
  ) {
    const response = await send(route, request);
    expect(response.status).toBe(status);
    expect(response).toHaveProperty("body.error", expect.any(String));
    expect(start).not.toHaveBeenCalled();
    expect(continueAttempt).not.toHaveBeenCalled();
  }

  async function expectDecision(value: unknown, status: number) {
    const refusal = acceptLaunchRequest(value);
    await expect(refusal).rejects.toMatchObject({ status });
    await expect(refusal).rejects.toHaveProperty("message", expect.any(String));
    expect(start).not.toHaveBeenCalled();
    expect(continueAttempt).not.toHaveBeenCalled();
  }

  return { send, expectRefusal, expectDecision, readSessions };
}

export function jsonPost(body: unknown, headers = fromDashboard) {
  return {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  };
}

export const foreignRequests = [
  { name: "from another site", headers: { host, origin: "http://other.test" } },
  { name: "with no Origin", headers: { host } },
  {
    name: "marked cross-site",
    headers: { host, "sec-fetch-site": "cross-site" },
  },
];
