// An execution checkout session start kept after its native stop or timeout
// (../../server/sessionStartStore.ts) asks about changes made since on
// Continue (../../server/launchPreAcceptance.ts), answers that it is still
// running while its start is held, and once the checkout is clean continues
// there without a second start. The attempt run (../../server/launchRun.ts)
// answers at a start command stand-in (makeMe.aStartCommand) and dispatches
// through a recording native collaborator. That the installed admission
// publishes its claim to origin's trunk is proven by
// ../../../Distribution/tests/skills/dough-execute-plan/workspace-publication-admission.test.mjs
// ("admitting a new seed from an otherwise clean default checkout …"). Starts
// that stop: ./execution-checkout-start-stops.spec.ts. An isolated start:
// ./isolated-start-before-establishment.spec.ts and
// ./isolated-start-after-establishment.spec.ts. The page's isolated timeout
// and Continue: ../../../e2e/launches/agent-launch-start-session-recovery.spec.ts.
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { keptRecords } from "../../server/launchRecordStore.ts";
import { attemptRun, type AttemptRunServices } from "../../server/launchRun.ts";
import { preContinuationAnswer } from "../../server/launchPreAcceptance.ts";
import type { NativeDispatch } from "../../server/nativeSessionRun.ts";
import { OwnedAttempts } from "../../server/ownedAttempts.ts";
import { mountProjectConfiguration } from "../../server/projectConfiguration.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { StartProgress } from "../../server/startProgress.ts";
import type { RecordedLaunchRequest } from "../../src/agentLaunch.ts";
import {
  keptSessionStarts,
  keptWords,
} from "../../test-support/support/keptSessionStart.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import { keepStartedOrigin } from "../../test-support/support/startOriginPreparation.ts";
import {
  executionCheckoutSession,
  git,
  worktrees,
} from "../../test-support/support/startSessionLanding.ts";

const source = makeMe.aPublishedSource.openDough.please();
const repository = queuedReadyRepository().please();

let origin: StartOrigin;
let unmount: () => void;
let dispatched: { request: RecordedLaunchRequest; cwd: string }[];
let refusals: number;
let progress: StartProgress;
let refresh: ProjectRefresh;

// Records each native dispatch, refusing the first `refusals` of them.
const native: NativeDispatch = () => ({
  launch(...[, request, folder, , established]) {
    dispatched.push({ request, cwd: (established?.workspace ?? folder).path });
    if (refusals > 0) {
      refusals -= 1;
      return Promise.resolve({
        kind: "failed",
        reason: "refused",
        explanation: "The native host refused the session.",
      });
    }
    return Promise.resolve({
      kind: "launched",
      session: makeMe.aHostSession.claude({ sessionId: "claude-1" }).please(),
      sessionState: makeMe.aSessionState.loaded("working").please(),
    });
  },
});

const originMain = async () =>
  (await origin.originGit("rev-parse", "main")).trim();

beforeAll(async () => {
  const initial = await startOrigin(repository);
  try {
    keepStartedOrigin("claude", repository, initial);
  } finally {
    initial.cleanup();
  }
});

beforeEach(async () => {
  dispatched = [];
  refusals = 0;
  progress = new StartProgress();
  refresh = new ProjectRefresh();
  origin = await startOrigin(repository);
  // Kept attempts, starts and records live in this test's own machine.
  vi.stubEnv("HOME", path.join(origin.machine, "home"));
  unmount = mountProjectConfiguration("production");
});

afterEach(async () => {
  unmount();
  vi.unstubAllEnvs();
  origin.cleanup();
  await refresh.close();
});

const attempt = () =>
  makeMe.anAcceptedAttempt
    .adHocStart({ workspace: "default-checkout", landing: "auto-land" })
    .please();

// One start of the attempt, answered by `command`.
const run = (
  kept: ReturnType<typeof attempt>,
  command: AttemptRunServices["command"],
) =>
  attemptRun(source, new OwnedAttempts().own(kept.request, kept), {
    command,
    progress,
    doneMarks: { reported: vi.fn() },
    native,
  });

// Continue's answer before acceptance for the kept attempt.
const continuation = (kept: ReturnType<typeof attempt>) =>
  preContinuationAnswer(source, kept.id, kept.request, progress, refresh);

test("a kept execution checkout start asks about changes made since, then continues there without a second start", async () => {
  const command = vi.fn(makeMe.aStartCommand.please());
  const before = await originMain();
  refusals = 1;
  const kept = attempt();
  expect(await run(kept, command)).toMatchObject({
    kind: "failed",
    sessionStartKept: true,
  });
  const session = executionCheckoutSession(origin.project, "auto-land", before);
  expect(keptSessionStarts(origin)[kept.id]).toMatchObject({
    workspace: origin.project,
    branch: "main",
    session,
  });

  const firstStarts = command.mock.calls.length;
  const note = path.join(origin.project, "note.txt");
  writeFileSync(note, "later\n");
  expect(await continuation(kept)).toMatchObject({ kind: "existing-changes" });
  rmSync(note);
  expect(await continuation(kept)).toBeUndefined();

  expect(await run(kept, command)).toMatchObject({
    kind: "launched",
    record: { establishedSession: session },
  });
  expect(dispatched).toHaveLength(2);
  expect(dispatched[1]?.request).not.toHaveProperty("instruction");
  // Continue ran no installed start of its own.
  expect(command).toHaveBeenCalledTimes(firstStarts);
  expect(worktrees(origin.project)).toEqual([]);
  expect(keptSessionStarts(origin)).toEqual({});
});

test("a timed-out execution checkout start keeps its published claim and continues there with landing authority", async () => {
  vi.stubEnv("DOUGH_START_TIMEOUT_MS", "500");
  const before = await originMain();
  const kept = makeMe.anAcceptedAttempt
    .adHocStart({ workspace: "default-checkout", landing: "auto-land" })
    .reportingTo("http://127.0.0.1:9")
    .please();
  let release = () => {};
  const start = makeMe.aStartCommand.holding(
    "start",
    new Promise<void>((resolve) => {
      release = resolve;
    }),
  );
  const command = vi.fn(start.please());
  try {
    expect(await run(kept, command)).toMatchObject({
      kind: "uncertain",
      reason: "timed-out",
      explanation: keptWords("~/git/open-dough", "main"),
    });
    expect(keptSessionStarts(origin)[kept.id]).toMatchObject({
      workspace: origin.project,
      branch: "main",
    });
    expect(dispatched).toEqual([]);
    await start.arrival;
    expect(await continuation(kept)).toMatchObject({
      kind: "uncertain",
      reason: "unconfirmed",
      explanation: expect.stringContaining("still running") as unknown,
    });
  } finally {
    release();
  }
  await vi.waitFor(
    async () => {
      expect(await continuation(kept)).toBeUndefined();
    },
    { timeout: 3000 },
  );
  const revision = git(origin.project, "rev-parse", "HEAD");
  const session = executionCheckoutSession(origin.project, "auto-land", before);
  expect(keptSessionStarts(origin)[kept.id]).toMatchObject({
    session,
    claim: { publishedSha: revision },
  });

  const firstStarts = command.mock.calls.length;
  expect(await run(kept, command)).toMatchObject({
    kind: "launched",
    record: { establishedSession: session },
  });
  expect(dispatched).toHaveLength(1);
  expect(dispatched[0]?.cwd).toBe(origin.project);
  expect(dispatched[0]?.request).not.toHaveProperty("instruction");
  const [record] = await keptRecords(source.id);
  expect(record?.landingReporting?.authority).toMatchObject({
    workspace: origin.project,
    branch: "main",
  });
  expect(command).toHaveBeenCalledTimes(firstStarts);
});
