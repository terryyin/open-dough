// An isolated session start that stops before establishment launches
// nothing. A definite stop keeps nothing, so a later Start chooses its
// workspace afresh; a start whose result is unreadable after it began keeps
// its workspace, branch and original claim (../../server/sessionStartStore.ts),
// and Continue runs the start again there. The attempt run
// (../../server/launchRun.ts) dispatches through a recording native
// collaborator, and the same attempt run again is its Continue. A definite
// stop answers at a start command stand-in (makeMe.aStartCommand); that a
// failed fetch creates no workspace or claim is proven by
// ../../../Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-source-cases.mjs.
// An interrupted start runs the installed start against a real bare origin,
// since its worker is killed. A start kept after establishment:
// ./isolated-start-after-establishment.spec.ts. Execution checkout:
// ./execution-checkout-start-stops.spec.ts. The page's recovery:
// ../../../e2e/launches/agent-launch-start-session-recovery.spec.ts.
import path from "node:path";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { attemptRun, type AttemptRunServices } from "../../server/launchRun.ts";
import type { NativeDispatch } from "../../server/nativeSessionRun.ts";
import { OwnedAttempts } from "../../server/ownedAttempts.ts";
import { mountProjectConfiguration } from "../../server/projectConfiguration.ts";
import { StartProgress } from "../../server/startProgress.ts";
import type {
  LaunchResult,
  RecordedLaunchRequest,
} from "../../src/agentLaunch.ts";
import { isolatedAdmissionFlags } from "../../test-support/support/isolatedSessionAdmissionProof.ts";
import {
  dirty,
  status,
} from "../../test-support/support/executionCheckoutChanges.ts";
import {
  holdStarts,
  keptSessionStarts,
} from "../../test-support/support/keptSessionStart.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import { keepStartedOrigin } from "../../test-support/support/startOriginPreparation.ts";
import {
  answeredStarts,
  git,
  isolatedSession,
  recordStarts,
  worktree,
  worktrees,
} from "../../test-support/support/startSessionLanding.ts";

const source = makeMe.aPublishedSource.openDough.please();
const repository = queuedReadyRepository().please();

let origin: StartOrigin;
let unmount: () => void;
let dispatched: RecordedLaunchRequest[];

// Records each native dispatch and opens it.
const native: NativeDispatch = () => ({
  launch(...[, request]) {
    dispatched.push(request);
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
  origin = await startOrigin(repository);
  // Kept attempts, starts and records live in this test's own machine.
  vi.stubEnv("HOME", path.join(origin.machine, "home"));
  unmount = mountProjectConfiguration("production");
});

afterEach(() => {
  unmount();
  vi.unstubAllEnvs();
  origin.cleanup();
});

const attemptFor = (landing: "review" | "auto-land") =>
  makeMe.anAcceptedAttempt
    .adHocStart({ workspace: "isolated", landing }, { instruction: "Session" })
    .please();

const run = (
  attempt: ReturnType<typeof attemptFor>,
  services: Pick<AttemptRunServices, "notes" | "command"> = {},
): Promise<LaunchResult> => {
  return attemptRun(source, new OwnedAttempts().own(attempt.request, attempt), {
    progress: new StartProgress(),
    doneMarks: { reported: vi.fn() },
    native,
    ...services,
  });
};

test("a start that stops before any workspace existed keeps nothing, and a later Start chooses its workspace afresh", async () => {
  const command = vi.fn(
    makeMe.aStartCommand
      .stopping("draft", "source-refused", "git fetch origin failed")
      .please(),
  );

  expect(await run(attemptFor("review"), { command })).toMatchObject({
    kind: "failed",
    reason: "start-refused",
    explanation: expect.stringMatching(/Nothing was launched\.$/) as unknown,
  });
  expect(worktrees(origin.project)).toEqual([]);
  expect(keptSessionStarts(origin)).toEqual({});
  expect(dispatched).toEqual([]);
  expect(answeredStarts(command)).toEqual([]);

  // Another host's branch has taken the slug since.
  git(origin.project, "branch", "codex/session");
  const later = await run(attemptFor("review"), { command });
  const session = isolatedSession(
    origin.project,
    "session-2",
    "review",
    git(origin.project, "rev-parse", "HEAD"),
  );
  expect(later).toMatchObject({
    kind: "launched",
    record: { establishedSession: session },
  });
  expect(answeredStarts(command).map(({ argv }) => argv)).toEqual([
    expect.arrayContaining(isolatedAdmissionFlags(origin.project, "session-2")),
  ]);
  expect(worktrees(origin.project)).toEqual(["session-2"]);
  expect(keptSessionStarts(origin)).toEqual({});
});

const interruptions = [
  { when: "before", heldWorktrees: [], retryFlags: () => [] },
  {
    when: "after",
    heldWorktrees: ["session"],
    retryFlags: (revision: string) => ["--candidate-sha", revision],
  },
] as const;

for (const { when, heldWorktrees, retryFlags } of interruptions) {
  test(`a start stopped ${when} it made its worktree is resumed by Continue in the kept workspace and branch`, async () => {
    const starts = recordStarts(origin);
    const hold = holdStarts(origin, when);
    const attempt = attemptFor("review");
    let workerPid: number | undefined;
    const stopping = run(attempt, {
      notes: {
        worker: ({ pid }) => {
          workerPid = pid;
          return Promise.resolve();
        },
      },
    });
    try {
      await vi.waitFor(
        () => {
          expect(hold.reached()).toBe(true);
        },
        { timeout: 3_000 },
      );
      expect(worktrees(origin.project)).toEqual(heldWorktrees);
      if (workerPid === undefined)
        throw new Error("The held start has no recorded worker.");
      // The held start worker dies before it answers.
      process.kill(workerPid, "SIGKILL");
    } finally {
      hold.release();
      await stopping;
    }
    expect(await stopping).toMatchObject({
      kind: "failed",
      reason: "start-refused",
      sessionStartKept: true,
      explanation: expect.stringMatching(
        /^The start command gave no result this dashboard could read, so the story may or may not be Taken\. .*Nothing was launched\./,
      ) as unknown,
    });
    // The original claim guards the retry: its draft identity is kept.
    const kept = keptSessionStarts(origin)[attempt.id];
    expect(kept).toMatchObject({
      workspace: worktree(origin.project, "session"),
      branch: "claude/session",
      claim: { draft: { identity: expect.any(String) as unknown } },
    });
    expect(kept).not.toHaveProperty("session");
    const claim = kept?.["claim"] as { draft: { identity: string } };
    expect(dispatched).toEqual([]);
    // An isolated recovery leaves execution checkout's changes unasked.
    dirty(origin.project);
    const changes = status(origin.project);

    const launched = await run(attempt);
    const revision = await originMain();
    const session = isolatedSession(
      origin.project,
      "session",
      "review",
      revision,
    );
    expect(launched).toMatchObject({
      kind: "launched",
      record: { establishedSession: session },
    });
    const startsForWorkspace = isolatedAdmissionFlags(
      origin.project,
      "session",
    );
    expect(starts().map(({ argv }) => argv)).toEqual([
      expect.arrayContaining(startsForWorkspace),
      expect.arrayContaining([...startsForWorkspace, ...retryFlags(revision)]),
    ]);
    expect(worktrees(origin.project)).toEqual(["session"]);
    expect(dispatched).toEqual([
      expect.objectContaining({ storyIdentity: claim.draft.identity }),
    ]);
    expect(keptSessionStarts(origin)).toEqual({});
    expect(status(origin.project)).toBe(changes);
  });
}
