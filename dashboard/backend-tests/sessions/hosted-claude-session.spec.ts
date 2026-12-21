// A Claude session hosted on claude.ai is left out of everything this machine
// does to local ones: no listing is asked about it, and no terminal, stop,
// done mark or recheck reaches Claude Code for it. Its done mark is kept here
// alone; a Codex Cloud thread's is still refused. How a story shows it is in
// ../../../e2e/launches/agent-launch-cloud-claude.spec.ts.
import { mkdtempSync, rmSync } from "node:fs";
import { Readable } from "node:stream";
import type { IncomingMessage } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  beforeEach,
  expect,
  onTestFinished,
  test,
  vi,
  type Mock,
} from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { AgentLaunches } from "../../server/agentLaunches.ts";
import { NativeDoneMarks } from "../../server/doneMarks.ts";
import { launchHost } from "../../server/launchHosts.ts";
import { bindRecord } from "../../server/launchRecordBinding.ts";
import { keptRecords } from "../../server/launchRecordStore.ts";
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
let terminals: { readonly withAttachment: Mock; readonly endAttachments: Mock };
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
  terminals = { withAttachment: vi.fn(), endAttachments: vi.fn() };
  marks = new NativeDoneMarks({
    terminals,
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
])("%s for it is refused before Claude Code runs", async (...[, ask]) => {
  await expect(ask()).rejects.toMatchObject({ status: 400 });
  expect(claude.claudeCalls()).toEqual([]);
});

test("a done mark for it is kept here alone, with nothing native run", async () => {
  const { record, folder } = await admittedDone(named, launches);
  const marked = await marks.markDone(source, record, folder, launches);

  const { doneAt, dispositionChangedAt, ...unchanged } = marked;
  expect(unchanged).toEqual(hosted);
  expect([typeof doneAt, typeof dispositionChangedAt]).toEqual([
    "string",
    "string",
  ]);
  expect(await keptRecords(source.id)).toEqual([marked]);
  expect(claude.claudeCalls()).toEqual([]);
  expect(terminals.withAttachment).not.toHaveBeenCalled();
  expect(terminals.endAttachments).not.toHaveBeenCalled();
});

test("a done mark for a Codex Cloud thread is still refused, leaving it unmarked", async () => {
  const thread = makeMe.aLaunchRecord
    .refining({ ...story, source: source.id })
    .inCodexSession({ cloud: "codex-cloud-thread" })
    .please();
  await bindRecord(source.id, thread);

  await expect(
    admittedDone(
      { source: source.id, host: "codex", session: "codex-cloud-thread" },
      launches,
    ),
  ).rejects.toMatchObject({
    status: 400,
    message: "This dashboard cannot stop a hosted session.",
  });
  expect(await keptRecords(source.id)).toEqual([hosted, thread]);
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
