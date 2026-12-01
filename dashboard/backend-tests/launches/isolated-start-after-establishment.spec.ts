// An isolated session start kept after establishment
// (../../server/sessionStartStore.ts) is resumed by Continue in its workspace,
// branch and landing choice without a second installed start. The attempt run
// (../../server/launchRun.ts) answers at a start command stand-in
// (makeMe.aStartCommand), counted for its starts, and dispatches through a
// recording native collaborator; the same attempt run again is its Continue.
// That the installed admission publishes its owned draft as Taken to origin's
// trunk is proven by
// ../../../Distribution/tests/skills/dough-execute-plan/workspace-publication-admission-owned-draft.test.mjs. A start that stops before establishment:
// ./isolated-start-before-establishment.spec.ts. Execution checkout:
// ./execution-checkout-start-held.spec.ts. The page's recovery:
// ../../../e2e/launches/agent-launch-start-session-failed.spec.ts and
// ../../../e2e/launches/agent-launch-start-session-recovery.spec.ts.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeAll, expect, test, vi, type Mock } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { installedSkillPath } from "../../server/launchHosts.ts";
import { attemptRun } from "../../server/launchRun.ts";
import type { NativeDispatch } from "../../server/nativeSessionRun.ts";
import { OwnedAttempts } from "../../server/ownedAttempts.ts";
import { mountProjectConfiguration } from "../../server/projectConfiguration.ts";
import type { runStartCommand } from "../../server/startCommand.ts";
import { StartProgress } from "../../server/startProgress.ts";
import type {
  LaunchResult,
  RecordedLaunchRequest,
} from "../../src/agentLaunch.ts";
import { isolatedAdmissionFlags } from "../../test-support/support/isolatedSessionAdmissionProof.ts";
import { keptSessionStarts } from "../../test-support/support/keptSessionStart.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import { keepStartedOrigin } from "../../test-support/support/startOriginPreparation.ts";
import type { StartRepository } from "../../test-support/support/startOriginInstallation.ts";
import {
  answeredStarts,
  isolatedSession,
  worktrees,
} from "../../test-support/support/startSessionLanding.ts";

const source = makeMe.aPublishedSource.openDough.please();
const repository = queuedReadyRepository();
const formatterPath = installedSkillPath(
  "claude",
  { path: "", shown: "" },
  "dough-execute-plan",
  "scripts",
  "established-session.mjs",
);

type Dispatched = {
  readonly request: RecordedLaunchRequest;
  readonly established: unknown;
};

let origin: StartOrigin;
let unmount: () => void;
let dispatched: Dispatched[];
let refusals: number;
let command: Mock<typeof runStartCommand>;

// Records each native dispatch, refusing the first `refusals` of them.
const native: NativeDispatch = () => ({
  launch(...[, request, , , established]) {
    dispatched.push({ request, established });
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

beforeAll(async () => {
  const description = repository.please();
  const initial = await startOrigin(description);
  try {
    keepStartedOrigin("claude", description, initial);
  } finally {
    initial.cleanup();
  }
});

async function prepareRun(description: StartRepository) {
  dispatched = [];
  refusals = 0;
  command = vi.fn(makeMe.aStartCommand.please());
  origin = await startOrigin(description);
  // Kept attempts, starts and records live in this test's own machine.
  vi.stubEnv("HOME", path.join(origin.machine, "home"));
  unmount = mountProjectConfiguration("production");
}

afterEach(() => {
  unmount();
  vi.unstubAllEnvs();
  origin.cleanup();
});

const isolatedAttempt = (landing: "review" | "auto-land") =>
  makeMe.anAcceptedAttempt
    .adHocStart({ workspace: "isolated", landing }, { instruction: "Session" })
    .please();

const run = (
  attempt: ReturnType<typeof isolatedAttempt>,
): Promise<LaunchResult> => {
  return attemptRun(source, new OwnedAttempts().own(attempt.request, attempt), {
    progress: new StartProgress(),
    doneMarks: { reported: vi.fn() },
    native,
    command,
  });
};

test("a native stop keeps the established start, and Continue resumes its workspace, branch, landing and input", async () => {
  await prepareRun(repository.please());
  refusals = 1;
  const attempt = isolatedAttempt("auto-land");

  expect(await run(attempt)).toMatchObject({
    kind: "failed",
    reason: "refused",
    sessionStartKept: true,
    explanation: expect.stringContaining(
      "The established start was kept in workspace ~/git/open-dough/.worktrees/session on branch claude/session",
    ) as unknown,
  });
  const revision = origin.revision("base");
  const session = isolatedSession(
    origin.project,
    "session",
    "auto-land",
    revision,
  );
  expect(keptSessionStarts(origin)[attempt.id]?.["session"]).toEqual(session);

  expect(await run(attempt)).toMatchObject({
    kind: "launched",
    record: { establishedSession: session },
  });
  const [refused, resumed] = dispatched;
  expect(dispatched).toHaveLength(2);
  expect(resumed?.established).toMatchObject({
    handoff: { established: { establishedSession: session } },
    publication: { kind: "published", revision },
  });
  // The same story, input and policy reach the resumed effect.
  expect(resumed?.request).toEqual(refused?.request);
  expect(resumed?.request).toMatchObject({
    instruction: "Session",
    storyIdentity: expect.any(String) as unknown,
    policy: { workspace: "isolated", landing: "auto-land" },
  });
  expect(answeredStarts(command).map(({ argv }) => argv)).toEqual([
    expect.arrayContaining(isolatedAdmissionFlags(origin.project, "session")),
  ]);
  expect(worktrees(origin.project)).toEqual(["session"]);
  expect(keptSessionStarts(origin)).toEqual({});
});

test("a formatter stop keeps the established workspace, and once repaired Continue launches without a second start", async () => {
  await prepareRun(
    repository
      .withRevision("broken-formatter", {
        files: { [formatterPath]: "export {\n" },
      })
      .please(),
  );
  const attempt = isolatedAttempt("review");

  expect(await run(attempt)).toMatchObject({
    kind: "failed",
    reason: "start-refused",
    sessionStartKept: true,
    explanation: expect.stringContaining(
      "The session's place was established, but the installed skill's formatter could not be read, so no session was started. The Taken story was published.",
    ) as unknown,
  });
  const revision = origin.revision("broken-formatter");
  const session = isolatedSession(
    origin.project,
    "session",
    "review",
    revision,
  );
  expect(keptSessionStarts(origin)[attempt.id]?.["session"]).toEqual(session);
  expect(dispatched).toEqual([]);

  // Repaired in place: an isolated Continue asks nothing of execution checkout.
  const formatter = execFileSync(
    "git",
    ["show", `${origin.revision("base")}:${formatterPath}`],
    { cwd: origin.project },
  );
  writeFileSync(path.join(origin.project, formatterPath), formatter);
  expect(await run(attempt)).toMatchObject({
    kind: "launched",
    record: { establishedSession: session },
  });
  expect(dispatched).toHaveLength(1);
  expect(answeredStarts(command).map(({ argv }) => argv)).toEqual([
    expect.arrayContaining(isolatedAdmissionFlags(origin.project, "session")),
  ]);
  expect(worktrees(origin.project)).toEqual(["session"]);
  expect(keptSessionStarts(origin)).toEqual({});
});
