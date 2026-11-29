// An execution checkout session start that stops before establishment, or
// answers nothing readable, keeps nothing and publishes nothing. The attempt
// run (../../server/launchRun.ts) dispatches through a recording native
// collaborator. A stop before establishment answers at a start command
// stand-in (makeMe.aStartCommand); that the installed start refuses a default
// checkout on another branch without changing anything is proven by
// ../../../Distribution/tests/skills/dough-execute-plan/default-checkout-session-refusal.test.mjs.
// An unreadable answer runs the installed start against a real bare origin,
// since only its own script is made unreadable. A kept start
// and its Continue: ./execution-checkout-start-held.spec.ts. An isolated
// start: ./isolated-start-before-establishment.spec.ts and
// ./isolated-start-after-establishment.spec.ts.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { installedSkillPath } from "../../server/launchHosts.ts";
import { attemptRun, type AttemptRunServices } from "../../server/launchRun.ts";
import type { NativeDispatch } from "../../server/nativeSessionRun.ts";
import { OwnedAttempts } from "../../server/ownedAttempts.ts";
import { mountProjectConfiguration } from "../../server/projectConfiguration.ts";
import { StartProgress } from "../../server/startProgress.ts";
import type { RecordedLaunchRequest } from "../../src/agentLaunch.ts";
import { keptSessionStarts } from "../../test-support/support/keptSessionStart.ts";
import {
  startOrigin,
  type StartOrigin,
} from "../../test-support/support/startOrigin.ts";
import { keepStartedOrigin } from "../../test-support/support/startOriginPreparation.ts";
import { git } from "../../test-support/support/startSessionLanding.ts";

const source = makeMe.aPublishedSource.openDough.please();
const repository = queuedReadyRepository().please();

let origin: StartOrigin;
let unmount: () => void;
let dispatched: { request: RecordedLaunchRequest; cwd: string }[];

// Records each native dispatch, and opens it.
const native: NativeDispatch = () => ({
  launch(...[, request, folder, , established]) {
    dispatched.push({ request, cwd: (established?.workspace ?? folder).path });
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

const attempt = () =>
  makeMe.anAcceptedAttempt
    .adHocStart({ workspace: "default-checkout", landing: "auto-land" })
    .please();

const run = (
  kept: ReturnType<typeof attempt>,
  command?: AttemptRunServices["command"],
) =>
  attemptRun(source, new OwnedAttempts().own(kept.request, kept), {
    progress: new StartProgress(),
    doneMarks: { reported: vi.fn() },
    native,
    command,
  });

test("a start that stops before establishment keeps nothing and says so in the session's words", async () => {
  const command = makeMe.aStartCommand
    .stopping(
      "start",
      "setup-failed",
      "the default checkout is on branch topic, not the target branch main; switch it to main yourself, or work in an isolated workspace",
    )
    .please();

  expect(await run(attempt(), command)).toMatchObject({
    kind: "failed",
    reason: "start-refused",
    explanation: expect.stringMatching(
      /^The workspace could not be set up: .*on branch topic, not the target branch main.* Nothing was launched\.$/,
    ) as unknown,
  });
  expect(keptSessionStarts(origin)).toEqual({});
  expect(dispatched).toEqual([]);
});

test("a start that answers nothing readable launches nothing and publishes nothing", async () => {
  // Published, so the execution checkout stays clean and level with origin.
  writeFileSync(
    installedSkillPath(
      "claude",
      { path: origin.project, shown: origin.project },
      "dough-execute-plan",
      "scripts",
      "execution-start.mjs",
    ),
    "\n",
  );
  git(origin.project, "commit", "-qam", "install an unreadable start");
  git(origin.project, "push", "-q", "origin", "main");
  const before = await originMain();

  expect(await run(attempt())).toMatchObject({
    kind: "failed",
    reason: "start-refused",
    explanation:
      "The start command gave no result this dashboard could read. A session's start publishes nothing. Nothing was launched.",
  });
  expect(keptSessionStarts(origin)).toEqual({});
  expect(dispatched).toEqual([]);
  expect(await originMain()).toBe(before);
});
