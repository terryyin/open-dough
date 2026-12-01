// The automatic start of the next story a completed report names, on the
// reporting attempt the machine keeps, with a recording launch acceptance,
// a supplied base CI judgment and a supplied published backlog; an
// unreachable origin is judged by the production base judgment of a
// configured fixture project.
// The report naming it: ../sessions/agent-completion-next-story.spec.ts.
import { mkdtempSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  afterEach,
  beforeEach,
  expect,
  onTestFinished,
  test,
  vi,
} from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { sessionPolicy } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-policy.mjs";
import {
  startNextStory,
  type AutomaticStartInputs,
} from "../../server/automaticStart.ts";
import {
  readAutomaticStartSetting,
  saveAutomaticStartSetting,
} from "../../server/automaticStartSetting.ts";
import type { BaseCiJudgment } from "../../server/baseCiNearest.ts";
import { judgeLaunchBase } from "../../server/baseCiStartGate.ts";
import type { PublishedEntry } from "../../server/completionClosure.ts";
import { executionCheckout } from "../../server/executionCheckout.ts";
import { keepAttempt, keptAttempts } from "../../server/launchAttemptStore.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { knownSource } from "../../server/sessionAdmission.ts";
import type {
  Acceptance,
  AgentLaunchRequest,
  LaunchAttemptRecord,
} from "../../src/agentLaunch.ts";
import { ordinaryTrunkModeCompletedHistory } from "../../test-support/support/completedStoryHistory.ts";
import { configuredFixtureProject } from "../support/fixtureProject.ts";

const now = new Date().toISOString();
const nextStory = "SEED-366#tell-the-developer-why-an-automatic-start-was-held";
const title = "Tell the developer why an automatic start was held";
const policy = sessionPolicy({ tracking: "one-shot", landing: "auto-land" });
const source = makeMe.aPublishedSource.openDough.please();
const passing: BaseCiJudgment = {
  state: "pass",
  revision: "a0a916361ff0b6544eb7b5ab9e2dc56a51951d18",
  subject: "Name the next story on a completion report",
  laterWithoutResult: 0,
};
const queued: PublishedEntry[] = [
  { identity: nextStory, title, list: "Backlog list" },
];

let home: string;
let accepted: AgentLaunchRequest[];

const inputs: AutomaticStartInputs = {
  enabled: true,
  source,
  accept(...[, request]): Promise<Acceptance> {
    accepted.push(request);
    const attempt = makeMe.anAttemptObservation
      .of(makeMe.anAcceptedAttempt.requesting(request).acceptedAt(now).please())
      .owned(true)
      .running(true)
      .please();
    return Promise.resolve({ kind: "accepted", attempt });
  },
  baseCi: () => Promise.resolve(passing),
  backlog: () => Promise.resolve(queued),
};

// A Claude execution with its choices, reporting `completed` and naming
// `named` as its next story when given.
function reportingAttempt(named?: string): LaunchAttemptRecord {
  const report = makeMe.aCompletionReport.receivedAt(now);
  return makeMe.anAcceptedAttempt
    .requesting(
      makeMe.aLaunchRequest
        .executing({ identity: "SEED-366#continue-a-ready", title: "Continue" })
        .withInstruction("Keep going with the wrap-up.")
        .requestingModel("opus")
        .withEffort("high")
        .withOptions(["--fast"])
        .withPolicy(policy)
        .please(),
    )
    .acceptedAt(now)
    .withCompletion(
      (named === undefined ? report : report.namingNext(named)).please(),
    )
    .please();
}

const keptStart = async (id: string) =>
  (await keptAttempts())?.find((entry) => entry.id === id)?.automaticStart;

beforeEach(() => {
  home = mkdtempSync(path.join(tmpdir(), "automatic-start-"));
  vi.stubEnv("HOME", home);
  accepted = [];
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(home, { recursive: true, force: true });
});

test("a completion naming a queued story starts its execution with the reporting launch's choices", async () => {
  const attempt = reportingAttempt(nextStory);
  await keepAttempt(attempt);

  expect(await startNextStory(attempt.id, inputs)).toMatchObject({
    state: "started",
  });
  expect(accepted).toEqual([
    {
      source: "open-dough",
      identity: nextStory,
      title,
      workflow: "execution",
      host: "claude",
      model: "opus",
      effort: "high",
      options: ["--fast"],
      policy,
    },
  ]);
  expect(await keptStart(attempt.id)).toMatchObject({
    nextStory,
    outcome: { state: "started" },
  });
});

test("a retried delivery or a later report from the same launch starts nothing more", async () => {
  const attempt = reportingAttempt(nextStory);
  await keepAttempt(attempt);
  await startNextStory(attempt.id, inputs);

  expect(await startNextStory(attempt.id, inputs)).toBeUndefined();
  await keepAttempt({
    ...attempt,
    completion: makeMe.aCompletionReport
      .withReceipt("22222222-2222-4222-8222-222222222222")
      .namingNext(nextStory)
      .receivedAt(new Date().toISOString())
      .please(),
  });
  expect(await startNextStory(attempt.id, inputs)).toBeUndefined();
  expect(accepted).toHaveLength(1);
});

// The machine's setting as the production reader takes it from this HOME.
const withSetting = () => ({
  ...inputs,
  enabled: readAutomaticStartSetting().enabled,
});

test("with automatic starts turned off, a named queued story waits for a manual start", async () => {
  saveAutomaticStartSetting({ enabled: false });
  const attempt = reportingAttempt(nextStory);
  await keepAttempt(attempt);
  expect(await startNextStory(attempt.id, withSetting())).toEqual({
    state: "off",
  });
  expect(accepted).toEqual([]);
  expect((await keptStart(attempt.id))?.outcome).toEqual({ state: "off" });
});

test("with no automatic start setting saved, a named queued story starts", async () => {
  const attempt = reportingAttempt(nextStory);
  await keepAttempt(attempt);
  expect(await startNextStory(attempt.id, withSetting())).toMatchObject({
    state: "started",
  });
  expect(accepted).toHaveLength(1);
});

test("a completion naming no next story starts nothing", async () => {
  const attempt = reportingAttempt();
  await keepAttempt(attempt);

  expect(await startNextStory(attempt.id, inputs)).toBeUndefined();
  expect(accepted).toEqual([]);
  expect(await keptStart(attempt.id)).toBeUndefined();
});

const runUrl = "https://github.com/terryyin/open-dough/actions/runs/7";
const ancestor = {
  revision: "1488c47cd0000000000000000000000000000000",
  subject: "Start the named next story after a completion receipt",
};
const failing = { ...passing, state: "failed" as const, runUrl };
const running = { ...passing, state: "running" as const };

async function startOn(judgment: BaseCiJudgment) {
  const attempt = reportingAttempt(nextStory);
  await keepAttempt(attempt);
  return startNextStory(attempt.id, {
    ...inputs,
    baseCi: () => Promise.resolve(judgment),
  });
}

test.each([
  { name: "a failed trunk build", judgment: failing, held: failing },
  {
    name: "a running build after a failed one",
    judgment: {
      ...running,
      completedAncestor: { ...ancestor, state: "failed" as const, runUrl },
    },
    held: { ...ancestor, runUrl },
  },
])("$name holds the start on that build", async ({ judgment, held }) => {
  expect(await startOn(judgment)).toEqual({
    state: "held",
    reason: "trunk build failed",
    detail: `${held.revision} ${held.runUrl}`,
  });
  expect(accepted).toEqual([]);
});

test.each<{ name: string; judgment: BaseCiJudgment }>([
  {
    name: "a running build after a passing one",
    judgment: {
      ...running,
      completedAncestor: { ...ancestor, state: "pass" },
    },
  },
  { name: "a running build with no finished one", judgment: running },
  {
    name: "a CI read that could not be judged at a verified head",
    judgment: { ...passing, state: "unread", reason: "no checks" },
  },
])("$name starts, confirming that judgment", async ({ judgment }) => {
  expect(await startOn(judgment)).toMatchObject({ state: "started" });
  expect(accepted).toMatchObject([
    { baseCi: { revision: judgment.revision, state: judgment.state } },
  ]);
});

test("an origin that cannot verify the published head holds the start and accepts nothing", async () => {
  const { project, repository } = await configuredFixtureProject(
    ordinaryTrunkModeCompletedHistory(),
  );
  renameSync(repository.origin, `${repository.origin}-away`);
  const refresh = new ProjectRefresh();
  onTestFinished(() => refresh.close());
  const configured = knownSource(project.id);
  const attempt = reportingAttempt(nextStory);
  await keepAttempt(attempt);
  const held = {
    state: "held",
    reason: "published head unverified",
    detail: "The published head of main could not be verified",
  };

  expect(
    await startNextStory(attempt.id, {
      ...inputs,
      source: configured,
      baseCi: () =>
        judgeLaunchBase(configured, executionCheckout(configured), refresh),
    }),
  ).toEqual(held);
  expect((await keptStart(attempt.id))?.outcome).toEqual(held);
  expect(accepted).toEqual([]);
});
