// A Claude session hosted on claude.ai is left out of everything this machine
// does to local ones: no listing is asked about it, and no terminal, stop,
// done mark or recheck reaches Claude Code for it. How a story shows it is in
// ../../../e2e/launches/agent-launch-cloud-claude.spec.ts.
import { mkdtempSync, rmSync } from "node:fs";
import { Readable } from "node:stream";
import type { IncomingMessage } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { AgentLaunches } from "../../server/agentLaunches.ts";
import { NativeDoneMarks } from "../../server/doneMarks.ts";
import { launchHost } from "../../server/launchHosts.ts";
import { bindRecord } from "../../server/launchRecordBinding.ts";
import { withStates } from "../../server/launchStates.ts";
import { verifyLaunch } from "../../server/launchVerification.ts";
import { machineFolder } from "../../server/localFolder.ts";
import { mountProjectConfiguration } from "../../server/projectConfiguration.ts";
import { admittedDone, stopRequest } from "../../server/sessionAdmission.ts";
import { attachableSession } from "../../server/terminalAdmission.ts";
import { agentTerminalEndpoint } from "../../src/agentTerminal.ts";
import {
  installFakeClaude,
  type FakeClaudeControls,
} from "../../test-support/support/fakeClaude.ts";

const source = makeMe.aPublishedSource.openDough.please();
const story = { identity: "SEED-001#story", title: "A story" };
const sessionId = "session_01WcuQCCCP82EvFCJZHhyfVK";
const named = {
  source: source.id,
  host: "claude",
  session: sessionId,
} as const;
const hosted = makeMe.aLaunchRecord
  .refining({ ...story, source: source.id })
  .inClaudeSession({ cloud: sessionId })
  .please();

let launches: AgentLaunches;
let marks: NativeDoneMarks;
let claude: FakeClaudeControls;
beforeEach(async () => {
  const machine = mkdtempSync(path.join(tmpdir(), "dough-hosted-claude-"));
  const fixture = installFakeClaude(
    machine,
    { binDir: machine, path: process.env.PATH ?? "" },
    {},
  );
  for (const [key, value] of Object.entries(fixture.env))
    vi.stubEnv(key, value);
  const unmount = mountProjectConfiguration("production");
  claude = fixture.controls;
  marks = new NativeDoneMarks({
    terminals: { withAttachment: vi.fn(), endAttachments: vi.fn() },
    hostFor: launchHost,
    reportingFolder: machineFolder,
  });
  launches = new AgentLaunches(marks);
  onTestFinished(async () => {
    launches.close();
    await marks.close();
    await launches.drain();
    unmount();
    vi.unstubAllEnvs();
    rmSync(machine, { recursive: true, force: true });
  });
  await bindRecord(source.id, hosted);
});

test("its state is unknown without asking Claude Code", async () => {
  expect(await withStates(machineFolder(), [hosted])).toMatchObject([
    { sessionState: { kind: "unknown" }, workspaceState: undefined },
  ]);
  expect(claude.claudeCalls()).toEqual([]);
});

const posted = (body: object) =>
  Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), {
    headers: { "content-type": "application/json" },
  }) as unknown as IncomingMessage;

test.each<[string, () => Promise<unknown>]>([
  [
    "a terminal",
    () => {
      const url = new URL(agentTerminalEndpoint, "http://127.0.0.1:4173");
      url.search = new URLSearchParams(named).toString();
      return attachableSession(url, launches);
    },
  ],
  ["a stop", () => stopRequest(posted(named), launches)],
  ["a done mark", () => admittedDone(named, launches)],
])("%s for it is refused before Claude Code runs", async (...[, ask]) => {
  await expect(ask()).rejects.toMatchObject({ status: 400 });
  expect(claude.claudeCalls()).toEqual([]);
});

test("rechecking an uncertain cloud start never takes the local listing for an answer", async () => {
  const attempt = makeMe.anAcceptedAttempt
    .requesting(
      makeMe.aLaunchRequest
        .refining({
          identity: "SEED-002#other",
          title: "Other",
          host: "claude",
        })
        .inTheCloudAt("a".repeat(40))
        .please(),
    )
    .please();
  const { request } = attempt;
  if (request.workflow === "ad-hoc") throw new Error("Expected a story");

  expect(
    await verifyLaunch(
      source,
      { ...attempt, request },
      AbortSignal.timeout(5_000),
      marks,
    ),
  ).toMatchObject({ kind: "unresolved" });
  expect(claude.claudeCalls()).toEqual([]);
});
