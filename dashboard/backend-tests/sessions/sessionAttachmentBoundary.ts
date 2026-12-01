// The launch boundary's own answer and response on a loopback listener, over
// a private machine home with fake Claude Code and Codex installations, where
// the project's kept sessions receive pasted images.
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { onTestFinished, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { respondToLaunch } from "../../server/agentLaunchResponse.ts";
import { AgentLaunches } from "../../server/agentLaunches.ts";
import { NativeDoneMarks } from "../../server/doneMarks.ts";
import { executionCheckout } from "../../server/executionCheckout.ts";
import { answer } from "../../server/launchBoundaryAnswer.ts";
import { launchHost } from "../../server/launchHosts.ts";
import { bindRecord } from "../../server/launchRecordStore.ts";
import { machineFolder } from "../../server/localFolder.ts";
import { machineDashboardPath } from "../../server/machineHome.ts";
import { MachineSessionObservation } from "../../server/machineSessionObservation.ts";
import { mountProjectConfiguration } from "../../server/projectConfiguration.ts";
import { ReviewInitialSync } from "../../server/reviewInitialSync.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import type { LaunchRecord, SessionState } from "../../src/launchRecord.ts";
import { sessionAttachmentEndpoint } from "../../src/agentTerminal.ts";
import type { SessionReference } from "../../src/sessionReference.ts";
import { installFakeClaude } from "../../test-support/support/fakeClaude.ts";
import { installFakeCodex } from "../../test-support/support/fakeCodex.ts";

const source = makeMe.aPublishedSource.openDough.please();

export type SessionAttachmentBoundary = Awaited<
  ReturnType<typeof startSessionAttachmentBoundary>
>;

export async function startSessionAttachmentBoundary() {
  const machine = realpathSync(
    mkdtempSync(path.join(tmpdir(), "dough-attachments-")),
  );
  const fixture = installFakeClaude(
    machine,
    { binDir: machine, path: process.env.PATH ?? "" },
    {},
  );
  // A Codex that serves nothing, so no installed runtime is reached.
  const codex = await installFakeCodex(
    machine,
    fixture.env["PATH"] ?? "",
    false,
  );
  for (const [key, value] of Object.entries({ ...fixture.env, ...codex.env }))
    vi.stubEnv(key, value);
  const unmount = mountProjectConfiguration("production");
  const claude = fixture.controls;
  const doneMarks = new NativeDoneMarks({
    terminals: { withAttachment: vi.fn(), endAttachments: vi.fn() },
    hostFor: launchHost,
    reportingFolder: machineFolder,
  });
  const launches = new AgentLaunches(doneMarks);
  // What the host's observation answers for each kept session.
  let observed: SessionState = {
    kind: "available",
    availability: "loaded",
    activity: "awaiting-instruction",
  };
  vi.spyOn(launches, "stateOf").mockImplementation((...[, record]) =>
    Promise.resolve({ ...record, sessionState: observed }),
  );
  const sessions = new MachineSessionObservation(
    () => Promise.reject(new Error("Unexpected machine session read.")),
    () => Promise.resolve([]),
    { waitMs: 1, reuseMs: 0 },
  );
  // The launch boundary's own answer and response on a loopback listener.
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? "", "http://placeholder");
    void answer(
      req,
      url,
      res,
      launches,
      doneMarks,
      sessions,
      { nudge: vi.fn() },
      new ReviewInitialSync(new ProjectRefresh()),
      new ProjectRefresh(),
      { nudge: vi.fn() },
    ).then((outcome) => respondToLaunch(req, res, outcome));
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const dashboard = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  mkdirSync(executionCheckout(source).path, { recursive: true });
  onTestFinished(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    launches.close();
    await doneMarks.close();
    await launches.drain();
    unmount();
    await codex.close();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    rmSync(machine, { recursive: true, force: true });
  });

  function attachmentUrl(
    session: string,
    host: SessionReference["host"] = "claude",
  ): string {
    const url = new URL(sessionAttachmentEndpoint, dashboard);
    url.search = new URLSearchParams({
      source: "open-dough",
      host,
      session,
    }).toString();
    return url.href;
  }

  return {
    dashboard,
    claude,
    attachmentUrl,
    observe: (state: SessionState) => {
      observed = state;
    },
  };
}

let serial = 0;

// A kept Claude Code session this dashboard recorded for the project.
export async function keptClaudeSession(): Promise<string> {
  const sessionId = `588c4c19-0000-4000-8000-${String(++serial).padStart(12, "0")}`;
  await bindRecord(
    source.id,
    makeMe.aLaunchRecord
      .executing({
        identity: `SEED-874#image-${String(serial)}`,
        title: "Paste",
      })
      .inClaudeSession({ sessionId })
      .please(),
  );
  return sessionId;
}

// A kept Codex conversation under its native thread ID.
export async function keptCodexSession(
  sessionId: string,
): Promise<LaunchRecord> {
  const record = makeMe.aLaunchRecord
    .executing({ identity: "SEED-874#codex-image", title: "Paste" })
    .inCodexSession({ sessionId })
    .please();
  await bindRecord(source.id, record);
  return record;
}

export const attachmentsRoot = () =>
  machineDashboardPath("session-attachments");
