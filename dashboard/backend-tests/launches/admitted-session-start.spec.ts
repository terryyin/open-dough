// An admitted ad hoc Start opens its native session only after the installed
// start's admission answered the Taken story it published. The attempt run
// (../../server/launchRun.ts) answers at a start command stand-in
// (makeMe.aStartCommand) and dispatches through a recording native
// collaborator, so a held admission, an origin mismatch and a lost publication
// reply are each read against the dispatches it made. That the installed
// admission publishes its owned draft as Taken to origin's trunk, and nothing
// before it finishes, is proven by
// ../../../Distribution/tests/skills/dough-execute-plan/workspace-publication-admission-owned-draft.test.mjs.
// A claim lost to a competitor is ./admitted-session-competing-claim.spec.ts.
// Real cwd, one worktree and first input stay with
// ../../../e2e/launches/agent-launch-start-session-isolated.spec.ts.
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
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
  PublicationReceipt,
  RecordedLaunchRequest,
} from "../../src/agentLaunch.ts";
import { keptSessionStarts } from "../../test-support/support/keptSessionStart.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import { keepStartedOrigin } from "../../test-support/support/startOriginPreparation.ts";
import {
  git,
  worktree,
} from "../../test-support/support/startSessionLanding.ts";

const exec = promisify(execFile);
const source = makeMe.aPublishedSource.openDough.please();
const repository = queuedReadyRepository().please();
const workspaces = [
  {
    workspace: "isolated",
    openedIn: (project: string) => worktree(project, "held-admission"),
  },
  { workspace: "default-checkout", openedIn: (project: string) => project },
] as const;
type Workspace = (typeof workspaces)[number]["workspace"];

type Dispatched = {
  readonly request: RecordedLaunchRequest;
  readonly cwd: string | undefined;
};

// The story the stand-in's draft names, published at the project's HEAD.
const admitted = () => ({
  identity: "SEED-900#ad-hoc-work",
  revision: git(origin.project, "rev-parse", "HEAD"),
});

let origin: StartOrigin;
let unmount: () => void;
let dispatched: Dispatched[];
let runs: Promise<LaunchResult>[];

// Records each native dispatch, and opens it.
const native: NativeDispatch = () => ({
  launch(...[, request, , , established]) {
    dispatched.push({ request, cwd: established?.workspace.path });
    return Promise.resolve({
      kind: "launched",
      session: makeMe.aHostSession.claude({ sessionId: "claude-1" }).please(),
      sessionState: makeMe.aSessionState.loaded("working").please(),
    });
  },
});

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
  runs = [];
  origin = await startOrigin(repository);
  // Kept attempts, starts and records live in this test's own machine.
  vi.stubEnv("HOME", path.join(origin.machine, "home"));
  unmount = mountProjectConfiguration("production");
});

afterEach(async () => {
  await Promise.allSettled(runs);
  unmount();
  vi.unstubAllEnvs();
  origin.cleanup();
});

const attemptFor = (title: string, workspace: Workspace) =>
  makeMe.anAcceptedAttempt
    .adHocStart({ workspace, landing: "review" }, { instruction: title })
    .please();

// One start of the attempt, answered by `command`.
function run(
  attempt: ReturnType<typeof attemptFor>,
  command: AttemptRunServices["command"],
  notes: AttemptRunServices["notes"] = {},
) {
  const running = attemptRun(
    source,
    new OwnedAttempts().own(attempt.request, attempt),
    {
      command,
      progress: new StartProgress(),
      doneMarks: { reported: vi.fn() },
      native,
      notes,
    },
  );
  runs.push(running);
  return running;
}

for (const { workspace, openedIn } of workspaces) {
  test(`a ${workspace} Start dispatches nothing while its admission is held and then opens on the published Taken story`, async () => {
    let release = () => {};
    const start = makeMe.aStartCommand.holding(
      "start",
      new Promise<void>((resolve) => {
        release = resolve;
      }),
    );
    const noted = vi.fn<(receipt: PublicationReceipt) => Promise<void>>(() =>
      Promise.resolve(),
    );
    const result = run(
      attemptFor("Held admission", workspace),
      start.please(),
      {
        publication: noted,
      },
    );

    try {
      await start.arrival;
      expect(dispatched).toEqual([]);
      expect(noted).not.toHaveBeenCalled();
    } finally {
      release();
    }

    expect(await result).toMatchObject({ kind: "launched" });
    const published = admitted();
    expect(noted).toHaveBeenCalledWith({ kind: "published", ...published });
    expect(dispatched).toEqual([
      {
        request: expect.objectContaining({
          storyIdentity: published.identity,
        }) as unknown,
        cwd: openedIn(origin.project),
      },
    ]);
  });

  test(`a ${workspace} Start whose checkout publishes to another repository opens no native session`, async () => {
    await exec("git", [
      "-C",
      origin.project,
      "remote",
      "set-url",
      "origin",
      "https://github.com/another-owner/elsewhere.git",
    ]);
    const command = vi.fn(makeMe.aStartCommand.please());

    expect(
      await run(attemptFor("Mismatched admission", workspace), command),
    ).toMatchObject({
      kind: "failed",
      reason: "start-refused",
      explanation: expect.stringContaining(
        "where this story would be published. Nothing was launched.",
      ) as unknown,
    });
    expect(dispatched).toEqual([]);
    expect(command).not.toHaveBeenCalled();
  });

  test(`a ${workspace} Start whose publication reply was lost reconciles that claim on Continue`, async () => {
    const attempt = attemptFor("Retry admission", workspace);
    const command = vi.fn(makeMe.aStartCommand.please());
    const lost = await run(attempt, command, {
      publication: () =>
        Promise.reject(new Error("Cannot write the publication receipt")),
    });
    const published = admitted();

    expect(lost).toMatchObject({
      kind: "failed",
      reason: "unrecorded",
      explanation: expect.stringContaining(published.revision) as unknown,
    });
    expect(keptSessionStarts(origin)[attempt.id]).toMatchObject({
      claim: { publishedSha: published.revision },
    });
    expect(dispatched).toEqual([]);
    const admissionCalls = command.mock.calls.length;

    const noted = vi.fn<(receipt: PublicationReceipt) => Promise<void>>(() =>
      Promise.resolve(),
    );
    expect(await run(attempt, command, { publication: noted })).toMatchObject({
      kind: "launched",
    });
    expect(noted).toHaveBeenCalledWith({ kind: "published", ...published });
    // Continue reconciled the kept claim without another admission.
    expect(command).toHaveBeenCalledTimes(admissionCalls);
    expect(dispatched).toEqual([
      expect.objectContaining({
        request: expect.objectContaining({
          storyIdentity: published.identity,
        }) as unknown,
      }),
    ]);
  });
}
